import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { toast } from '../utils/toast';

const ConvoyContext = createContext();

export const ConvoyProvider = ({ children }) => {
  const { user } = useAuth();

  // Navigation tab within the selected group
  const [activeTab, setActiveTab] = useState('route'); // 'route' | 'roster' | 'ledger' | 'photos'

  // Active selected group
  const [activeGroupId, setActiveGroupId] = useState(() => {
    return localStorage.getItem('wayfarer_active_group_id') || null;
  });
  const [activeGroup, setActiveGroup] = useState(null);
  const [myGroups, setMyGroups] = useState([]);
  const [loadingGroup, setLoadingGroup] = useState(false);

  // Modals & popups
  const [isAddBillOpen, setIsAddBillOpen] = useState(false);
  const [isQROpen, setIsQROpen] = useState(false);
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [riderToKick, setRiderToKick] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const showNotification = useCallback((message, type = 'success') => {
    toast.show(message, type);
  }, []);

  // Helper: Generate shareable invite link
  const generateInviteLink = (groupCode) => {
    const code = groupCode || activeGroup?.code;
    return `${window.location.origin}/?joinCode=${code}`;
  };

  // Helper: Share link via Web Share API or Clipboard Copy
  const shareInviteLink = async (group) => {
    const grp = group || activeGroup;
    if (!grp) return;

    const link = generateInviteLink(grp.code);
    const shareData = {
      title: `Join our expedition on Wayfarer: ${grp.title}`,
      text: `Hey! Join our convoy "${grp.title}" (Destination: ${grp.destination}). Click the link to join:`,
      url: link,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        showNotification('Invite link shared!', 'success');
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Share error:', err);
        }
      }
    }

    navigator.clipboard.writeText(link).then(() => {
      showNotification(`Invite link copied to clipboard: ${link}`, 'success');
    });
  };

  // Fetch all groups the user created or joined
  const fetchMyGroups = async () => {
    if (!user) {
      setMyGroups([]);
      setActiveGroup(null);
      return;
    }
    try {
      const res = await api.get('/convoy/my-groups');
      if (res.success) {
        setMyGroups(res.groups || []);

        const pendingCode = localStorage.getItem('wayfarer_pending_join_code');
        if (pendingCode) {
          localStorage.removeItem('wayfarer_pending_join_code');
          try {
            await joinGroup(pendingCode);
            return;
          } catch (e) {
            // failed to join pending
          }
        }

        if (res.groups.length > 0) {
          const matched = res.groups.find((g) => g.id === activeGroupId) || res.groups[0];
          setActiveGroup(matched);
          setActiveGroupId(matched.id);
          localStorage.setItem('wayfarer_active_group_id', matched.id);
        } else {
          setActiveGroup(null);
          setActiveGroupId(null);
          localStorage.removeItem('wayfarer_active_group_id');
        }
      }
    } catch (e) {
      console.warn('Fetch my groups notice:', e.message);
    }
  };

  // Check URL query parameters on initial load for ?joinCode=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('joinCode');
    if (joinCode) {
      if (user) {
        joinGroup(joinCode);
      } else {
        localStorage.setItem('wayfarer_pending_join_code', joinCode);
      }
    }
  }, [user]);

  // Fetch full details of the active group
  const fetchActiveGroup = async (groupId) => {
    const idToFetch = groupId || activeGroupId;
    if (!idToFetch || !user) return;

    try {
      setLoadingGroup(true);
      const res = await api.get(`/convoy/${idToFetch}`);
      if (res.success && res.group) {
        setActiveGroup(res.group);
        setActiveGroupId(res.group.id);
        localStorage.setItem('wayfarer_active_group_id', res.group.id);
      }
    } catch (e) {
      console.warn('Fetch active group notice:', e.message);
    } finally {
      setLoadingGroup(false);
    }
  };

  useEffect(() => {
    fetchMyGroups();
  }, [user]);

  // Silent periodic sync on the Route & Map view so members see live GPS & journey updates
  useEffect(() => {
    if (!user || !activeGroup?.id || activeTab !== 'route') return;
    const intervalId = setInterval(async () => {
      try {
        const res = await api.get(`/convoy/${activeGroup.id}`);
        if (res.success && res.group) {
          setActiveGroup(res.group);
        }
      } catch {
        // Silent background poll; avoid disrupting UI on transient network hiccup
      }
    }, 5000);
    return () => clearInterval(intervalId);
  }, [user, activeGroup?.id, activeTab]);

  // Create a new group
  const createGroup = async (groupData) => {
    try {
      const res = await api.post('/convoy/create', groupData);
      if (res.success && res.group) {
        showNotification(`Group "${res.group.title}" created! Code: ${res.group.code}`, 'success');
        await fetchMyGroups();
        setActiveGroup(res.group);
        setActiveGroupId(res.group.id);
        localStorage.setItem('wayfarer_active_group_id', res.group.id);
        return res.group;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to create group', 'error');
      throw e;
    }
  };

  // Join group by code (optionally with joining rider's own journey)
  const joinGroup = async (code, journeyOptions = {}) => {
    try {
      const res = await api.post('/convoy/join', {
        code,
        ...journeyOptions,
      });
      if (res.success && res.group) {
        showNotification(`Successfully joined ${res.group.title}!`, 'success');
        await fetchMyGroups();
        setActiveGroup(res.group);
        setActiveGroupId(res.group.id);
        localStorage.setItem('wayfarer_active_group_id', res.group.id);
        return res.group;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to join group', 'error');
      throw e;
    }
  };

  // Creator-only: Update group's shared intended destination
  const updateGroupDestination = async (destinationLocation) => {
    if (!activeGroup) return;
    try {
      const res = await api.put(`/convoy/${activeGroup.id}/destination`, {
        destinationLocation,
      });
      if (res.success && res.group) {
        showNotification(res.message, 'success');
        setActiveGroup(res.group);
        fetchMyGroups();
        return res.group;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to update group destination', 'error');
      throw e;
    }
  };

  // Independent Rider Journey: Save or update authenticated rider's own journey
  const saveMyJourney = async ({ startingLocation, destination, selectedRouteIndex = 0 }) => {
    if (!activeGroup) return;
    try {
      const res = await api.put(`/journeys/group/${activeGroup.id}`, {
        startingLocation,
        destination,
        selectedRouteIndex,
      });
      if (res.success && res.group) {
        showNotification(res.message, 'success');
        setActiveGroup(res.group);
        fetchMyGroups();
        return res.journey;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to save journey', 'error');
      throw e;
    }
  };

  const updateMyStartingLocation = async (startingLocation) => {
    if (!activeGroup) return;
    try {
      const res = await api.patch(`/journeys/group/${activeGroup.id}/starting-location`, {
        startingLocation,
      });
      if (res.success && res.group) {
        showNotification(res.message, 'success');
        setActiveGroup(res.group);
        return res.journey;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to update starting location', 'error');
      throw e;
    }
  };

  const updateMyDestination = async (destination) => {
    if (!activeGroup) return;
    try {
      const res = await api.patch(`/journeys/group/${activeGroup.id}/destination`, {
        destination,
      });
      if (res.success && res.group) {
        showNotification(res.message, 'success');
        setActiveGroup(res.group);
        return res.journey;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to update destination', 'error');
      throw e;
    }
  };

  const fetchGroupJourneys = async (groupId) => {
    const id = groupId || activeGroup?.id;
    if (!id) return [];
    const res = await api.get(`/journeys/group/${id}`);
    return res.journeys || [];
  };

  // Real-time: Broadcast rider live GPS location (strictly separate from planned journey)
  const broadcastLocation = async ({
    lat,
    lng,
    latitude,
    longitude,
    accuracy,
    timestamp,
    speed,
    heading,
    isSharing = true,
  }) => {
    if (!activeGroup) return;
    try {
      const res = await api.put(`/convoy/${activeGroup.id}/rider-location`, {
        latitude: latitude !== undefined ? latitude : lat,
        longitude: longitude !== undefined ? longitude : lng,
        accuracy,
        timestamp,
        speed,
        heading,
        isSharing,
      });
      if (res.success && res.group) {
        setActiveGroup(res.group);
      }
    } catch (e) {
      console.warn('Broadcast location notice:', e.message);
      if (isSharing) {
        toast.warning(e.message || 'Unable to sync live GPS coordinates.');
      }
    }
  };

  // Switch to another group
  const selectGroup = (group) => {
    setActiveGroup(group);
    setActiveGroupId(group.id);
    localStorage.setItem('wayfarer_active_group_id', group.id);
  };

  // Exit group view to create/join screen
  const exitToGroupSelect = () => {
    setActiveGroup(null);
    setActiveGroupId(null);
    localStorage.removeItem('wayfarer_active_group_id');
  };

  // Kick out rider - Only Group Creator can do this!
  const kickRider = async (riderId) => {
    if (!activeGroup) return false;
    try {
      const res = await api.post(`/convoy/${activeGroup.id}/kick-rider`, { riderId });
      if (res.success) {
        showNotification(res.message, 'success');
        setActiveGroup(res.group);
        setRiderToKick(null);
        fetchMyGroups();
        return true;
      }
    } catch (e) {
      showNotification(e.message || 'Failed to kick rider', 'error');
      return false;
    }
  };

  // Add Bill in INR (₹) with Rider Deselection
  const addExpense = async (billData) => {
    if (!activeGroup) return;
    try {
      const res = await api.post(`/ledger/${activeGroup.id}/bills`, billData);
      if (res.success) {
        showNotification(res.message, 'success');
        setIsAddBillOpen(false);
        fetchActiveGroup();
      }
    } catch (e) {
      showNotification(e.message || 'Failed to add bill', 'error');
    }
  };

  // Delete Bill
  const deleteExpense = async (billId) => {
    if (!activeGroup) return;
    try {
      await api.del(`/ledger/${activeGroup.id}/bills/${billId}`);
      showNotification('Expense deleted successfully', 'info');
      fetchActiveGroup();
    } catch (e) {
      showNotification(e.message || 'Could not delete bill', 'error');
    }
  };

  // Export CSV in INR with JWT Authorization
  const exportCSV = async () => {
    if (!activeGroup) return;
    try {
      const res = await fetch(`/api/ledger/${activeGroup.id}/export-csv`, {
        headers: api.getHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'CSV export failed' }));
        throw new Error(err.message || 'CSV export failed');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeGroup.title.replace(/\s+/g, '_')}_ledger_inr.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showNotification('Exporting group expenses CSV in INR...', 'info');
    } catch (e) {
      showNotification(e.message || 'CSV export failed', 'error');
    }
  };

  // Upload Photo to Cloudinary
  const uploadPhoto = async (formData) => {
    if (!activeGroup) return;
    try {
      const data = await api.uploadPhoto(formData, activeGroup.id);
      showNotification('Photo uploaded to Cloudinary successfully!', 'success');
      fetchActiveGroup();
      return data;
    } catch (e) {
      showNotification(e.message || 'Photo upload failed', 'error');
      throw e;
    }
  };

  // Delete Photo
  const deletePhoto = async (photoId) => {
    if (!activeGroup) return;
    try {
      await api.del(`/photos/${activeGroup.id}/${photoId}`);
      showNotification('Photo deleted', 'info');
      fetchActiveGroup();
    } catch (e) {
      showNotification(e.message || 'Could not delete photo', 'error');
    }
  };

  // Like photo
  const toggleLikePhoto = async (photoId) => {
    if (!activeGroup) return;
    try {
      const res = await api.post(`/photos/${activeGroup.id}/${photoId}/like`, {});
      if (res.success && res.photo) {
        setActiveGroup((prev) => ({
          ...prev,
          photos: prev.photos.map((p) => (p.id === photoId ? res.photo : p)),
        }));
      }
    } catch (e) {
      console.warn('Like photo notice:', e.message);
      toast.error(e.message || 'Could not update photo like.');
    }
  };

  // Trigger SOS for group
  const triggerSOS = async () => {
    if (!activeGroup) return;
    try {
      const res = await api.post(`/convoy/${activeGroup.id}/sos`, {});
      if (res.success) {
        showNotification('SOS DISTRESS ALERT TRANSMITTED TO GROUP RIDERS', 'error');
        setIsSOSOpen(true);
      }
    } catch (e) {
      showNotification(e.message, 'error');
    }
  };

  // Check if current user created this group
  const isGroupCreator = Boolean(
    activeGroup && user && activeGroup.creatorEmail?.toLowerCase() === user.email?.toLowerCase()
  );

  return (
    <ConvoyContext.Provider
      value={{
        activeGroup,
        myGroups,
        loadingGroup,
        activeTab,
        setActiveTab,
        createGroup,
        joinGroup,
        selectGroup,
        exitToGroupSelect,
        updateGroupDestination,
        saveMyJourney,
        updateMyStartingLocation,
        updateMyDestination,
        fetchGroupJourneys,
        generateInviteLink,
        shareInviteLink,
        kickRider,
        addExpense,
        deleteExpense,
        exportCSV,
        uploadPhoto,
        deletePhoto,
        toggleLikePhoto,
        triggerSOS,
        isGroupCreator,
        isAddBillOpen,
        setIsAddBillOpen,
        isQROpen,
        setIsQROpen,
        isSOSOpen,
        setIsSOSOpen,
        riderToKick,
        setRiderToKick,
        selectedPhoto,
        setSelectedPhoto,
        showNotification,
        fetchActiveGroup,
        fetchMyGroups,
        broadcastLocation,
      }}
    >
      {children}
    </ConvoyContext.Provider>
  );
};

export const useConvoy = () => useContext(ConvoyContext);
