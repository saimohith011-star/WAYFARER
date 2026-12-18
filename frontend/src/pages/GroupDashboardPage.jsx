import React, { useState, useEffect, useRef } from 'react';
import { useConvoy } from '../context/ConvoyContext';
import { useAuth } from '../context/AuthContext';
import { ConvoyMap } from '../components/ConvoyMap';
import { LocationSearchInput } from '../components/LocationSearchInput';
import { formatDuration } from '../services/mapbox';

export const GroupDashboardPage = () => {
  const {
    activeGroup,
    activeTab,
    setActiveTab,
    exitToGroupSelect,
    isGroupCreator,
    setRiderToKick,
    setIsAddBillOpen,
    setIsQROpen,
    deleteExpense,
    exportCSV,
    uploadPhoto,
    deletePhoto,
    setSelectedPhoto,
    toggleLikePhoto,
    triggerSOS,
    showNotification,
    shareInviteLink,
    broadcastLocation,
    saveMyJourney,
    updateGroupDestination,
  } = useConvoy();

  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [photoCaption, setPhotoCaption] = useState('');
  const fileInputRef = useRef(null);

  // Multi-rider map view & focus controls
  const [focusedRiderId, setFocusedRiderId] = useState(null); // null = View All
  const [hiddenRiderIds, setHiddenRiderIds] = useState([]);

  // Independent rider journey editor state
  const [isEditingJourney, setIsEditingJourney] = useState(false);
  const [startLocInput, setStartLocInput] = useState(null);
  const [destLocInput, setDestLocInput] = useState(null);
  const [isSavingJourney, setIsSavingJourney] = useState(false);
  const [journeyError, setJourneyError] = useState('');

  // Creator shared group destination editor state
  const [showGroupDestEditor, setShowGroupDestEditor] = useState(false);
  const [groupDestInput, setGroupDestInput] = useState(null);
  const [isUpdatingGroupDest, setIsUpdatingGroupDest] = useState(false);

  // Separate real Live GPS state
  const [isBroadcastingGPS, setIsBroadcastingGPS] = useState(false);
  const watchIdRef = useRef(null);
  const poorAccuracyWarnedRef = useRef(false);

  const riders = activeGroup?.riders || [];
  const journeys = activeGroup?.journeys || [];
  const expenses = activeGroup?.expenses || [];
  const photos = activeGroup?.photos || [];

  const currentUserId = String(user?.id || user?._id || '');
  const currentUserEmail = (user?.email || '').toLowerCase();

  const myRider = riders.find(
    (r) => r.userId === currentUserId || r.email?.toLowerCase() === currentUserEmail
  );
  const myJourney = journeys.find(
    (j) => j.riderId === currentUserId || j.riderEmail?.toLowerCase() === currentUserEmail
  );

  // Sync editor inputs when switching groups or opening journey editor
  useEffect(() => {
    if (!activeGroup) return;
    if (myJourney) {
      setStartLocInput(myJourney.startingLocation || null);
      setDestLocInput(myJourney.destination || null);
      setIsEditingJourney(false);
    } else {
      setStartLocInput(null);
      setDestLocInput(activeGroup.destinationLocation || null);
      setIsEditingJourney(true);
    }
    setGroupDestInput(activeGroup.destinationLocation || null);
    setFocusedRiderId(null);
    setHiddenRiderIds([]);
    setJourneyError('');
  }, [activeGroup?.id]);

  // Keep synced when myJourney updates externally
  useEffect(() => {
    if (myJourney && !isEditingJourney) {
      setStartLocInput(myJourney.startingLocation || null);
      setDestLocInput(myJourney.destination || null);
    }
  }, [myJourney, isEditingJourney]);

  // Clean up geolocation watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  if (!activeGroup) return null;

  const copyCode = () => {
    navigator.clipboard.writeText(activeGroup.code).then(() => {
      setCopied(true);
      showNotification(`Group Code ${activeGroup.code} copied!`, 'success');
      setTimeout(() => setCopied(false), 2200);
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
    if (!file.type || (!file.type.startsWith('image/') && !allowedTypes.includes(file.type))) {
      showNotification('Invalid file format. Please select a valid image (JPG, PNG, WEBP).', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
    if (file.size > MAX_FILE_BYTES) {
      showNotification('File size exceeds the 10 MB upload limit. Please choose a smaller photo.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('caption', photoCaption || activeGroup.destination);
      formData.append('location', activeGroup.destination);

      await uploadPhoto(formData);
      setPhotoCaption('');
    } catch (err) {
      // handled
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Real Browser Live GPS Broadcast Toggle (strictly separated from planned journey)
  const toggleGPSBroadcast = async () => {
    if (isBroadcastingGPS) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      poorAccuracyWarnedRef.current = false;
      setIsBroadcastingGPS(false);
      await broadcastLocation({ isSharing: false });
      showNotification('Live location sharing stopped. Map continues showing your planned route.', 'info');
    } else {
      if (!navigator.geolocation) {
        showNotification('Geolocation is not supported by your browser.', 'error');
        return;
      }
      poorAccuracyWarnedRef.current = false;
      setIsBroadcastingGPS(true);
      showNotification('Requesting location permission for Share My Live Location...', 'info');

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const acc =
            pos.coords.accuracy !== undefined && pos.coords.accuracy !== null
              ? Math.round(pos.coords.accuracy)
              : null;
          if (acc !== null && acc > 500 && !poorAccuracyWarnedRef.current) {
            poorAccuracyWarnedRef.current = true;
            showNotification(
              `Low GPS accuracy detected (±${acc}m). Live pin may be approximate indoors.`,
              'warning'
            );
          }
          broadcastLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: acc,
            timestamp: new Date(pos.timestamp || Date.now()).toISOString(),
            speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0,
            heading: Math.round(pos.coords.heading || 0),
            isSharing: true,
          });
        },
        (err) => {
          setIsBroadcastingGPS(false);
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
          }
          const msg =
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied. Enable GPS permission to share live location.'
              : err.code === err.POSITION_UNAVAILABLE
              ? 'GPS position unavailable on this device.'
              : 'GPS signal request timed out. Please try again.';
          showNotification(msg, 'error');
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
      );
    }
  };

  // Confirm & Save Individual Rider Journey (calls Mapbox Directions API via backend)
  const handleConfirmJourney = async (e) => {
    e.preventDefault();
    setJourneyError('');

    if (!startLocInput) {
      const msg = 'Please search and select a valid Starting Location from suggestions.';
      setJourneyError(msg);
      showNotification(msg, 'warning');
      return;
    }
    if (!destLocInput) {
      const msg = 'Please search and select a valid Destination from suggestions.';
      setJourneyError(msg);
      showNotification(msg, 'warning');
      return;
    }

    setIsSavingJourney(true);
    try {
      await saveMyJourney({
        startingLocation: startLocInput,
        destination: destLocInput,
        selectedRouteIndex: 0,
      });
      setIsEditingJourney(false);
    } catch (err) {
      setJourneyError(err.message || 'Could not calculate route and save journey.');
    } finally {
      setIsSavingJourney(false);
    }
  };

  const handleSelectAlternativeRoute = async (routeIndex) => {
    if (!myJourney) return;
    setIsSavingJourney(true);
    try {
      await saveMyJourney({
        startingLocation: myJourney.startingLocation,
        destination: myJourney.destination,
        selectedRouteIndex: routeIndex,
      });
    } catch (err) {
      // handled
    } finally {
      setIsSavingJourney(false);
    }
  };

  const handleUpdateGroupDest = async (e) => {
    e.preventDefault();
    if (!groupDestInput) return;
    setIsUpdatingGroupDest(true);
    try {
      await updateGroupDestination(groupDestInput);
      setShowGroupDestEditor(false);
    } catch (err) {
      // handled
    } finally {
      setIsUpdatingGroupDest(false);
    }
  };

  const toggleRiderRouteVisibility = (riderUserId) => {
    setHiddenRiderIds((prev) =>
      prev.includes(riderUserId)
        ? prev.filter((id) => id !== riderUserId)
        : [...prev, riderUserId]
    );
  };

  const totalSpentINR = expenses.reduce((acc, curr) => acc + (curr.amountINR || 0), 0);
  const yourShareINR = riders.length > 0 ? totalSpentINR / riders.length : 0;

  return (
    <div class="flex flex-col w-full max-w-[1440px] mx-auto px-4 md:px-gutter-lg py-space-md space-y-space-md pb-24">
      {/* Hidden File Input for Cloudinary Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        class="hidden"
      />

      {/* Top Group Banner */}
      <div class="bg-surface-container-lowest rounded-2xl p-6 md:p-8 shadow-sm border border-outline-variant/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="px-3 py-1 rounded-full bg-primary/10 text-primary font-mono-data text-[12px] font-bold">
              EXPEDITION ACTIVE
            </span>
            <span class="px-3 py-1 rounded-full bg-surface-container font-mono-data text-[12px] text-on-surface-variant">
              {riders.length} {riders.length === 1 ? 'Rider' : 'Riders'} Joined
            </span>
            <span class="px-3 py-1 rounded-full bg-surface-container font-mono-data text-[12px] text-on-surface-variant">
              {journeys.length} {journeys.length === 1 ? 'Journey' : 'Journeys'} Planned
            </span>
            {isGroupCreator && (
              <span class="px-3 py-1 rounded-full bg-secondary-container/30 text-on-secondary-container font-mono-data text-[12px] font-bold">
                👑 GROUP CREATOR
              </span>
            )}
          </div>

          <h1 class="font-display-lg text-headline-xl md:text-display-lg font-bold text-on-surface">
            {activeGroup.title}
          </h1>
          <p class="font-body-md text-on-surface-variant mt-1">
            🏁 Group Goal:{' '}
            <strong>
              {activeGroup.destinationLocation?.placeName || activeGroup.destination}
            </strong>{' '}
            • {activeGroup.daysTotal} Days
          </p>
        </div>

        {/* Group Invite Link & Share Button */}
        <div class="flex flex-col gap-2 p-4 bg-surface-container-low rounded-2xl border border-outline-variant/30 max-w-md w-full">
          <div class="flex items-center justify-between">
            <span class="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
              Invite Friends to Convoy
            </span>
            <span class="font-mono-data text-[12px] font-bold text-primary">
              Code: {activeGroup.code}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 mt-1">
            <button
              onClick={() => shareInviteLink(activeGroup)}
              class="py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-sm font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
            >
              <span class="material-symbols-outlined text-[18px]">share</span>
              <span>Share Invite Link</span>
            </button>

            <button
              onClick={copyCode}
              class="py-2.5 px-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span class="material-symbols-outlined text-[18px]">content_copy</span>
              <span>{copied ? 'Code Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          <div class="flex items-center justify-between text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant/20 mt-1">
            <span>Anyone with the link can join after login!</span>
            <button
              onClick={exitToGroupSelect}
              class="text-primary hover:underline font-bold"
            >
              Switch Group
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Sector Tabs */}
      <div class="flex items-center gap-2 overflow-x-auto pb-1 border-b border-outline-variant/30 no-scrollbar">
        <button
          onClick={() => setActiveTab('route')}
          class={`px-5 py-2.5 rounded-xl font-headline-sm text-label-md font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'route'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <span class="material-symbols-outlined text-[18px]">alt_route</span>
          <span>Mapbox Journeys &amp; SOS</span>
        </button>

        <button
          onClick={() => setActiveTab('roster')}
          class={`px-5 py-2.5 rounded-xl font-headline-sm text-label-md font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'roster'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <span class="material-symbols-outlined text-[18px]">group</span>
          <span>Riders Roster ({riders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('ledger')}
          class={`px-5 py-2.5 rounded-xl font-headline-sm text-label-md font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'ledger'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <span class="material-symbols-outlined text-[18px]">payments</span>
          <span>Split Ledger (₹ INR)</span>
        </button>

        <button
          onClick={() => setActiveTab('photos')}
          class={`px-5 py-2.5 rounded-xl font-headline-sm text-label-md font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'photos'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <span class="material-symbols-outlined text-[18px]">photo_library</span>
          <span>Photo Vault ({photos.length})</span>
        </button>
      </div>

      {/* TAB 1: MAPBOX JOURNEYS, MULTI-RIDER ROUTES & LIVE GPS */}
      {activeTab === 'route' && (
        <div class="space-y-6">
          {/* Header, View Controls & SOS */}
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/30 shadow-xs">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-primary animate-ping"></span>
                <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
                  Group Mapbox Coordination Hub
                </h2>
              </div>
              <p class="font-body-sm text-on-surface-variant text-[12px] mt-0.5">
                Every rider plots their own starting location &amp; destination. Planned journeys and live GPS locations are tracked separately.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              {/* View All vs Focus Rider */}
              <button
                type="button"
                onClick={() => setFocusedRiderId(null)}
                class={`px-3.5 py-2 rounded-xl font-headline-sm text-[12px] font-bold flex items-center gap-1.5 transition-all ${
                  focusedRiderId === null
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
              >
                <span class="material-symbols-outlined text-[16px]">hub</span>
                <span>View All Journeys ({journeys.length})</span>
              </button>

              {/* Separate Real Live GPS Broadcast */}
              <button
                type="button"
                onClick={toggleGPSBroadcast}
                class={`px-3.5 py-2 rounded-xl font-headline-sm text-[12px] font-bold flex items-center gap-1.5 transition-all shadow-xs ${
                  isBroadcastingGPS
                    ? 'bg-error text-white animate-pulse'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
                title="Share your real-time device GPS position separately from your planned start point"
              >
                <span class="material-symbols-outlined text-[16px]">
                  {isBroadcastingGPS ? 'sensors' : 'my_location'}
                </span>
                <span>{isBroadcastingGPS ? 'Stop Live Location' : 'Share My Live Location'}</span>
              </button>

              <button
                type="button"
                onClick={triggerSOS}
                class="px-4 py-2 rounded-xl bg-error text-on-error font-headline-sm text-label-sm font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
              >
                <span class="material-symbols-outlined text-[18px]">e911_emergency</span>
                <span>SOS Alert</span>
              </button>
            </div>
          </div>

          {/* Interactive Mapbox GL JS Map */}
          <div class="rounded-2xl overflow-hidden border border-outline-variant/30 shadow-md bg-surface-container">
            <ConvoyMap
              activeGroup={activeGroup}
              focusedRiderId={focusedRiderId}
              hiddenRiderIds={hiddenRiderIds}
              onSelectRider={(riderId) => setFocusedRiderId(riderId)}
            />

            {/* Live GPS Status Strip (clearly separated from Planned Journey) */}
            <div class="bg-surface-container-lowest border-t border-outline-variant/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px] text-primary">
                  {myRider?.liveLocation?.isSharing ? 'satellite_alt' : 'location_off'}
                </span>
                <div>
                  <span class="font-bold text-on-surface">Your Live GPS Status: </span>
                  {myRider?.liveLocation?.isSharing &&
                  (myRider?.liveLocation?.latitude ?? myRider?.liveLocation?.lat) != null ? (
                    <span class="font-mono-data text-primary font-semibold">
                      Sharing @{' '}
                      {Number(
                        myRider.liveLocation.latitude ?? myRider.liveLocation.lat
                      ).toFixed(4)}
                      ,{' '}
                      {Number(
                        myRider.liveLocation.longitude ?? myRider.liveLocation.lng
                      ).toFixed(4)}
                      {myRider.liveLocation.accuracy != null
                        ? ` (±${Math.round(myRider.liveLocation.accuracy)}m)`
                        : ''}
                      {myRider.liveLocation.timestamp || myRider.liveLocation.updatedAt
                        ? ` • ${new Date(
                            myRider.liveLocation.timestamp || myRider.liveLocation.updatedAt
                          ).toLocaleTimeString()}`
                        : ''}
                    </span>
                  ) : (
                    <span class="text-on-surface-variant">
                      Offline — only your planned journey is shown (browser GPS requires foreground tab)
                    </span>
                  )}
                </div>
              </div>

              {focusedRiderId && (
                <button
                  type="button"
                  onClick={() => setFocusedRiderId(null)}
                  class="text-primary font-bold hover:underline flex items-center gap-1"
                >
                  <span class="material-symbols-outlined text-[15px]">zoom_out_map</span>
                  <span>Show All Group Journeys</span>
                </button>
              )}
            </div>
          </div>

          {/* MY JOURNEY CONFIGURATION & ROUTE SUMMARY */}
          <div class="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-xs space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
              <div>
                <h3 class="font-headline-md text-headline-md font-bold text-on-surface flex items-center gap-2">
                  <span class="material-symbols-outlined text-primary text-[22px]">route</span>
                  <span>My Journey Plan (Independent Route)</span>
                </h3>
                <p class="font-body-sm text-[12px] text-on-surface-variant">
                  Configure or edit your own starting location and destination. Updating your journey never overwrites other riders.
                </p>
              </div>

              {myJourney && !isEditingJourney && (
                <button
                  type="button"
                  onClick={() => {
                    setStartLocInput(myJourney.startingLocation);
                    setDestLocInput(myJourney.destination);
                    setJourneyError('');
                    setIsEditingJourney(true);
                  }}
                  class="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-headline-sm text-[12px] font-bold flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <span class="material-symbols-outlined text-[16px] text-primary">edit_location_alt</span>
                  <span>Edit Journey</span>
                </button>
              )}
            </div>

            {/* Group Destination Change Notification (never overwrites rider's independent starting location) */}
            {myJourney &&
              activeGroup.destinationLocation &&
              activeGroup.destinationUpdatedAt &&
              new Date(activeGroup.destinationUpdatedAt) > new Date(myJourney.lastUpdated) &&
              (Math.abs(
                (myJourney.destination?.latitude || 0) - activeGroup.destinationLocation.latitude
              ) > 0.002 ||
                Math.abs(
                  (myJourney.destination?.longitude || 0) -
                    activeGroup.destinationLocation.longitude
                ) > 0.002) && (
                <div class="p-3.5 rounded-xl bg-secondary-container/25 border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="text-[12px] text-on-surface">
                    <strong class="text-secondary">Group destination updated:</strong>{' '}
                    {activeGroup.destinationLocation.placeName}. Your independent starting location (
                    <strong>{myJourney.startingLocation?.placeName}</strong>) is preserved.
                  </div>
                  <button
                    type="button"
                    disabled={isSavingJourney}
                    onClick={() =>
                      saveMyJourney({
                        startingLocation: myJourney.startingLocation,
                        destination: activeGroup.destinationLocation,
                        selectedRouteIndex: 0,
                      })
                    }
                    class="px-3.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-[11px] font-bold flex-shrink-0 hover:opacity-90"
                  >
                    Update My Destination to Group Goal
                  </button>
                </div>
              )}

            {isEditingJourney ? (
              <form onSubmit={handleConfirmJourney} class="space-y-4">
                {journeyError && (
                  <div class="p-3 rounded-xl bg-error-container text-on-error-container text-[12px] font-semibold flex items-center gap-2">
                    <span class="material-symbols-outlined text-[18px]">error</span>
                    <span>{journeyError}</span>
                  </div>
                )}

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <LocationSearchInput
                    label="Your Starting Location"
                    required
                    enableCurrentLocation
                    value={startLocInput}
                    onChange={setStartLocInput}
                    placeholder="Search city, Indian PIN code, address, or landmark..."
                  />

                  <div>
                    <LocationSearchInput
                      label="Your Destination"
                      required
                      value={destLocInput}
                      onChange={setDestLocInput}
                      placeholder="Search destination city, PIN code, or landmark..."
                    />
                    {activeGroup.destinationLocation && (
                      <button
                        type="button"
                        onClick={() => setDestLocInput(activeGroup.destinationLocation)}
                        class="mt-1.5 text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                      >
                        <span class="material-symbols-outlined text-[14px]">flag</span>
                        <span>
                          Use Group Goal: {activeGroup.destinationLocation.placeName}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
                  {myJourney && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingJourney(false);
                        setJourneyError('');
                      }}
                      class="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-[12px] font-semibold"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingJourney}
                    class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-[13px] font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-60"
                  >
                    {isSavingJourney ? (
                      <>
                        <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        <span>Calculating Mapbox Route...</span>
                      </>
                    ) : (
                      <>
                        <span class="material-symbols-outlined text-[18px]">check_circle</span>
                        <span>Confirm Journey</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : myJourney ? (
              <div class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
                    <span class="text-[10px] font-bold uppercase text-primary font-mono-data block">
                      Starting Location
                    </span>
                    <span class="font-headline-sm text-label-md font-bold text-on-surface block truncate mt-0.5">
                      {myJourney.startingLocation?.placeName}
                    </span>
                    <span class="text-[11px] text-on-surface-variant block truncate">
                      {myJourney.startingLocation?.fullAddress}
                    </span>
                  </div>

                  <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
                    <span class="text-[10px] font-bold uppercase text-secondary font-mono-data block">
                      Destination
                    </span>
                    <span class="font-headline-sm text-label-md font-bold text-on-surface block truncate mt-0.5">
                      {myJourney.destination?.placeName}
                    </span>
                    <span class="text-[11px] text-on-surface-variant block truncate">
                      {myJourney.destination?.fullAddress}
                    </span>
                  </div>

                  <div class="p-3.5 rounded-xl bg-primary/10 border border-primary/25">
                    <span class="text-[10px] font-bold uppercase text-primary font-mono-data block">
                      Route Distance
                    </span>
                    <span class="font-mono-data text-[22px] font-bold text-primary block mt-0.5">
                      {myJourney.routeDistance} km
                    </span>
                    <span class="text-[11px] text-on-surface-variant truncate block">
                      {myJourney.routeSummary || 'Mapbox Driving Route'}
                    </span>
                  </div>

                  <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
                    <span class="text-[10px] font-bold uppercase text-on-surface-variant font-mono-data block">
                      Est. Travel Time
                    </span>
                    <span class="font-mono-data text-[22px] font-bold text-on-surface block mt-0.5">
                      {formatDuration(myJourney.estimatedTravelTime)}
                    </span>
                    <span class="text-[11px] text-on-surface-variant">
                      Mapbox Directions ETA
                    </span>
                  </div>
                </div>

                {/* Alternative Routes Selector (when Mapbox Directions returns alternatives) */}
                {Array.isArray(myJourney.alternativeRoutes) &&
                  myJourney.alternativeRoutes.length > 1 && (
                    <div class="pt-2">
                      <span class="text-[11px] font-bold uppercase text-on-surface-variant tracking-wider block mb-2">
                        Alternative Routes Available ({myJourney.alternativeRoutes.length}):
                      </span>
                      <div class="flex flex-wrap gap-2">
                        {myJourney.alternativeRoutes.map((alt, idx) => {
                          const isSelected = idx === (myJourney.selectedRouteIndex || 0);
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={isSavingJourney}
                              onClick={() => handleSelectAlternativeRoute(idx)}
                              class={`px-3 py-2 rounded-xl border text-left text-[12px] transition-all ${
                                isSelected
                                  ? 'bg-primary text-on-primary border-primary shadow-xs'
                                  : 'bg-surface-container-low hover:bg-surface-container text-on-surface border-outline-variant/30'
                              }`}
                            >
                              <div class="font-bold">
                                Route {idx + 1} • {alt.distanceKm} km •{' '}
                                {formatDuration(alt.estimatedTravelTimeMinutes)}
                              </div>
                              {alt.summary && (
                                <div class="text-[10px] opacity-85 truncate max-w-[220px]">
                                  via {alt.summary}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>
            ) : null}
          </div>

          {/* ALL GROUP RIDERS' JOURNEYS & MAP CONTROLS */}
          <div class="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-xs space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline-variant/20">
              <div>
                <h3 class="font-headline-md text-headline-md font-bold text-on-surface">
                  All Group Journeys &amp; Rider Tracking ({riders.length})
                </h3>
                <p class="font-body-sm text-[12px] text-on-surface-variant">
                  Focus on an individual rider or toggle route visibility on the Mapbox map.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              {riders.map((r) => {
                const riderJourney = journeys.find(
                  (j) => j.riderId === r.userId || j.riderEmail === r.email
                );
                const isHidden = hiddenRiderIds.includes(r.userId);
                const isFocused = focusedRiderId === r.userId;
                const isYou = r.email?.toLowerCase() === currentUserEmail;
                const liveLat = r.liveLocation?.latitude ?? r.liveLocation?.lat;
                const liveLng = r.liveLocation?.longitude ?? r.liveLocation?.lng;
                const gpsActive = Boolean(
                  r.liveLocation?.isSharing && liveLat != null && liveLng != null
                );

                return (
                  <div
                    key={r.id || r.userId}
                    class={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      isFocused
                        ? 'bg-primary/5 border-primary shadow-sm'
                        : 'bg-surface-container-low border-outline-variant/30'
                    }`}
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <div
                          class="w-9 h-9 rounded-full text-white font-bold text-[13px] flex items-center justify-center flex-shrink-0 shadow-xs"
                          style={{ backgroundColor: r.routeColor || '#006948' }}
                        >
                          {r.markerCode || 'R'}
                        </div>
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
                              {r.name}
                            </span>
                            {isYou && (
                              <span class="text-[9px] px-1.5 py-0.5 rounded bg-primary/15 text-primary font-bold">
                                YOU
                              </span>
                            )}
                          </div>
                          <span class="text-[11px] font-mono-data text-on-surface-variant block">
                            {gpsActive
                              ? `📡 GPS Live (${Number(liveLat).toFixed(3)}, ${Number(
                                  liveLng
                                ).toFixed(3)})${
                                  r.liveLocation?.accuracy != null
                                    ? ` ±${Math.round(r.liveLocation.accuracy)}m`
                                    : ''
                                }`
                              : 'GPS Offline'}
                          </span>
                        </div>
                      </div>

                      {riderJourney && (
                        <div class="text-right flex-shrink-0">
                          <span class="font-mono-data text-[13px] font-bold text-primary block">
                            {riderJourney.routeDistance} km
                          </span>
                          <span class="font-mono-data text-[11px] text-on-surface-variant">
                            {formatDuration(riderJourney.estimatedTravelTime)}
                          </span>
                        </div>
                      )}
                    </div>

                    {riderJourney ? (
                      <div class="text-[12px] text-on-surface bg-surface-container-lowest p-2.5 rounded-lg border border-outline-variant/20">
                        <div class="truncate">
                          <strong>From:</strong> {riderJourney.startingLocation?.placeName}
                        </div>
                        <div class="truncate mt-0.5">
                          <strong>To:</strong> {riderJourney.destination?.placeName}
                        </div>
                      </div>
                    ) : (
                      <div class="text-[12px] text-on-surface-variant italic bg-surface-container-lowest p-2.5 rounded-lg border border-outline-variant/20">
                        No planned journey configured yet.
                      </div>
                    )}

                    <div class="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRiderRouteVisibility(r.userId)}
                        class="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-[11px] font-semibold flex items-center gap-1"
                      >
                        <span class="material-symbols-outlined text-[14px]">
                          {isHidden ? 'visibility_off' : 'visibility'}
                        </span>
                        <span>{isHidden ? 'Show Route' : 'Hide Route'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFocusedRiderId(isFocused ? null : r.userId)}
                        class={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                          isFocused
                            ? 'bg-primary text-on-primary'
                            : 'bg-primary/10 hover:bg-primary/20 text-primary'
                        }`}
                      >
                        <span class="material-symbols-outlined text-[14px]">center_focus_strong</span>
                        <span>{isFocused ? 'Focused' : 'Focus Rider'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CREATOR ONLY: UPDATE SHARED GROUP DESTINATION */}
          {isGroupCreator && (
            <div class="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/30 shadow-xs">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <h3 class="font-headline-sm text-headline-sm font-bold text-on-surface flex items-center gap-2">
                    <span class="material-symbols-outlined text-primary text-[20px]">flag</span>
                    <span>Group Destination Settings (Creator)</span>
                  </h3>
                  <p class="text-[12px] text-on-surface-variant">
                    Update the shared group goal without affecting riders&apos; individual journeys.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGroupDestEditor(!showGroupDestEditor)}
                  class="px-3.5 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-[12px] font-bold"
                >
                  {showGroupDestEditor ? 'Close' : 'Change Group Goal'}
                </button>
              </div>

              {showGroupDestEditor && (
                <form onSubmit={handleUpdateGroupDest} class="mt-4 space-y-3 pt-3 border-t border-outline-variant/20">
                  <LocationSearchInput
                    label="New Group Destination"
                    required
                    value={groupDestInput}
                    onChange={setGroupDestInput}
                    placeholder="Search new group destination via Mapbox..."
                  />
                  <div class="flex justify-end">
                    <button
                      type="submit"
                      disabled={isUpdatingGroupDest || !groupDestInput}
                      class="px-5 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-[12px] font-bold disabled:opacity-50"
                    >
                      {isUpdatingGroupDest ? 'Updating...' : 'Save Group Destination'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RIDERS ROSTER & KICK OUT RIDER */}
      {activeTab === 'roster' && (
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
                Convoy Members Roster ({riders.length})
              </h2>
              <p class="font-body-sm text-on-surface-variant text-[12px]">
                {isGroupCreator
                  ? 'As group creator, you have the extra option to kick out a rider if not required in the convoy.'
                  : 'Riders connected to this travel group.'}
              </p>
            </div>

            <button
              onClick={() => setIsQROpen(true)}
              class="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-sm font-bold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span class="material-symbols-outlined text-[18px]">share</span>
              <span>Invite More Riders</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            {riders.map((r) => {
              const isLead =
                r.role === 'captain' ||
                r.email?.toLowerCase() === activeGroup.creatorEmail?.toLowerCase();
              return (
                <div
                  key={r.id}
                  class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between shadow-xs hover:border-primary/40 transition-colors"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <img
                      src={
                        r.avatar ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                          r.name
                        )}`
                      }
                      alt={r.name}
                      class="w-12 h-12 rounded-full object-cover ring-2 ring-primary/20 flex-shrink-0"
                    />
                    <div class="flex flex-col min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
                          {r.name}
                        </span>
                        {isLead && (
                          <span class="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono-data text-[10px] font-bold">
                            CREATOR
                          </span>
                        )}
                      </div>
                      <span class="font-mono-data text-[12px] text-on-surface-variant truncate">
                        📞 {r.phone}
                      </span>
                      <span class="font-body-sm text-[11px] text-on-surface-variant truncate">
                        {r.email}
                      </span>
                    </div>
                  </div>

                  <div>
                    {isGroupCreator && r.canBeKicked && (
                      <button
                        onClick={() => setRiderToKick(r)}
                        class="px-3 py-1.5 rounded-lg bg-error-container/40 hover:bg-error-container text-error font-label-md text-label-sm font-bold flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                        title="Kick out this rider from group"
                      >
                        <span class="material-symbols-outlined text-[16px]">person_remove</span>
                        <span>Kick Out</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: EXPEDITION SPLIT LEDGER IN INR (₹) */}
      {activeTab === 'ledger' && (
        <div class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs">
              <span class="font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold text-[11px]">
                Total Group Spent
              </span>
              <span class="font-display-lg text-[32px] font-bold text-on-surface mt-1 block">
                ₹{totalSpentINR.toFixed(2)}
              </span>
              <span class="font-body-sm text-[12px] text-on-surface-variant">
                Across {expenses.length} recorded bills
              </span>
            </div>

            <div class="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs">
              <span class="font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold text-[11px]">
                Average Per Rider Share
              </span>
              <span class="font-display-lg text-[32px] font-bold text-primary mt-1 block">
                ₹{yourShareINR.toFixed(2)}
              </span>
              <span class="font-body-sm text-[12px] text-primary font-medium">
                Equalized across active group
              </span>
            </div>

            <div class="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs flex flex-col justify-between">
              <div>
                <span class="font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold text-[11px]">
                  Expedition Actions
                </span>
                <span class="text-body-sm text-[12px] text-on-surface-variant mt-1 block">
                  Add bills with custom rider deselection
                </span>
              </div>
              <div class="flex items-center gap-2 mt-3">
                <button
                  onClick={() => setIsAddBillOpen(true)}
                  class="flex-1 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-sm font-bold flex items-center justify-center gap-1 transition-all shadow-xs"
                >
                  <span class="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>Add Bill (₹)</span>
                </button>
                <button
                  onClick={exportCSV}
                  disabled={expenses.length === 0}
                  class="px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-label-sm font-semibold flex items-center gap-1 transition-colors"
                  title="Export CSV in INR"
                >
                  <span class="material-symbols-outlined text-[16px]">download</span>
                  <span>CSV</span>
                </button>
              </div>
            </div>
          </div>

          <div class="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/30 shadow-xs">
            <h3 class="font-headline-sm text-headline-sm font-bold text-on-surface mb-3 flex items-center gap-2">
              <span class="material-symbols-outlined text-primary text-[20px]">receipt_long</span>
              <span>Recorded Expenses in INR (₹)</span>
            </h3>

            {expenses.length === 0 ? (
              <div class="py-12 text-center text-on-surface-variant flex flex-col items-center">
                <div class="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mb-2">
                  <span class="material-symbols-outlined text-[24px]">receipt</span>
                </div>
                <p class="font-label-md font-bold text-on-surface">No expenses recorded yet</p>
                <p class="text-[12px] max-w-sm mt-0.5">
                  Click &apos;Add Bill&apos; to record expenses in ₹ INR. You can also deselect riders who were not involved!
                </p>
                <button
                  onClick={() => setIsAddBillOpen(true)}
                  class="mt-4 px-4 py-2 rounded-xl bg-primary text-on-primary text-label-sm font-bold"
                >
                  Add First Bill (₹)
                </button>
              </div>
            ) : (
              <div class="space-y-3">
                {expenses.map((exp) => (
                  <div
                    key={exp.id}
                    class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                  >
                    <div class="flex items-start gap-3">
                      <div class="w-10 h-10 rounded-xl bg-surface-container text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span class="material-symbols-outlined text-[22px]">payments</span>
                      </div>
                      <div class="flex flex-col">
                        <h4 class="font-headline-sm text-label-md font-bold text-on-surface">
                          {exp.title}
                        </h4>

                        <div class="flex flex-wrap items-center gap-1.5 text-[12px] text-on-surface-variant mt-0.5">
                          <span>
                            Paid by <strong>{exp.paidBy}</strong>
                          </span>
                          <span>•</span>
                          <span>Split {exp.splitCount} ways</span>
                          <span>•</span>
                          <span>{exp.date}</span>
                        </div>

                        <div class="flex flex-wrap items-center gap-1 mt-1.5">
                          {exp.selectedRiderNames && (
                            <span class="text-[11px] font-mono-data text-primary bg-primary/10 px-2 py-0.5 rounded">
                              Included: {exp.selectedRiderNames.join(', ')}
                            </span>
                          )}
                          {exp.excludedRiderNames && exp.excludedRiderNames.length > 0 && (
                            <span class="text-[11px] font-mono-data text-error bg-error-container/40 px-2 py-0.5 rounded">
                              Excluded: {exp.excludedRiderNames.join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div class="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-0 border-outline-variant/20">
                      <div class="text-left sm:text-right">
                        <span class="font-headline-sm text-headline-sm font-bold text-on-surface font-mono-data block">
                          ₹{exp.amountINR.toFixed(2)}
                        </span>
                        <span class="font-mono-data text-[11px] text-primary font-bold">
                          ₹{exp.sharePerPersonINR.toFixed(2)} / included rider
                        </span>
                      </div>

                      {(isGroupCreator || exp.paidByEmail === currentUserEmail) && (
                        <button
                          onClick={() => deleteExpense(exp.id)}
                          class="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors"
                          title="Delete expense"
                        >
                          <span class="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SHARED PHOTO VAULT (CLOUDINARY) */}
      {activeTab === 'photos' && (
        <div class="space-y-4">
          <div class="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/30 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
                Shared Roadside Photo Vault
              </h2>
              <p class="font-body-sm text-on-surface-variant text-[12px] mt-0.5">
                Upload real photos from your trip to Cloudinary. All riders can view, like, and download them.
              </p>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 flex-shrink-0"
            >
              <span class="material-symbols-outlined text-[20px]">upload_file</span>
              <span>{isUploading ? 'Uploading to Cloudinary...' : 'Upload Photo'}</span>
            </button>
          </div>

          {photos.length === 0 ? (
            <div class="py-16 text-center text-on-surface-variant flex flex-col items-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30">
              <div class="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mb-3">
                <span class="material-symbols-outlined text-[32px]">add_a_photo</span>
              </div>
              <p class="font-label-md font-bold text-on-surface text-[16px]">
                No photos uploaded yet
              </p>
              <p class="text-[12px] max-w-sm mt-1">
                Drop real memories from your ride. Photos are processed and hosted directly on Cloudinary!
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                class="mt-4 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-label-sm font-bold flex items-center gap-1.5"
              >
                <span class="material-symbols-outlined text-[18px]">upload</span>
                <span>Upload First Photo</span>
              </button>
            </div>
          ) : (
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  class="relative rounded-2xl overflow-hidden bg-surface-container-lowest shadow-sm flex flex-col group border border-outline-variant/30 hover:border-primary/40 transition-all hover:shadow-md"
                >
                  <div class="relative w-full aspect-[4/3] bg-surface-container overflow-hidden">
                    <img
                      src={photo.url}
                      alt={photo.caption || photo.location}
                      onClick={() => setSelectedPhoto(photo)}
                      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                    />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none"></div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikePhoto(photo.id);
                      }}
                      class="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white active:scale-125 transition-transform"
                    >
                      <span class="material-symbols-outlined text-[18px]">favorite</span>
                    </button>

                    <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                      <div class="flex flex-col min-w-0">
                        <span class="font-headline-sm text-label-md font-bold truncate">
                          {photo.author}
                        </span>
                        <span class="text-[11px] text-white/80 truncate">
                          {photo.caption || photo.location} • {photo.time}
                        </span>
                      </div>

                      {(isGroupCreator || photo.authorEmail === currentUserEmail) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePhoto(photo.id);
                          }}
                          class="p-1.5 rounded-lg bg-black/50 text-white hover:bg-error hover:text-white transition-colors"
                          title="Delete photo"
                        >
                          <span class="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
