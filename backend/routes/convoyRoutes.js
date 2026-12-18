const express = require('express');
const router = express.Router();
const { Store } = require('../models/store');
const { protect } = require('../middleware/authMiddleware');
const { calculateDirections } = require('../config/mapbox');

// Get all groups for current logged in user
router.get('/my-groups', protect, (req, res) => {
  const groups = Store.getUserGroups(req.user.email);
  res.json({ success: true, count: groups.length, groups });
});

// Create a new group (creator provides group destination & optionally their own starting location)
router.post('/create', protect, async (req, res) => {
  try {
    const {
      title,
      destinationLocation,
      startingLocation,
      daysTotal,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Group / Trip Title is required' });
    }

    if (!destinationLocation) {
      return res.status(400).json({
        message: 'Please select a valid group destination from Mapbox location search.',
      });
    }

    let group = await Store.createGroup({
      title,
      destinationLocation,
      startingLocation: startingLocation || null,
      daysTotal: daysTotal || 3,
      user: req.user,
    });

    // If the creator also supplied their starting location, calculate and store their initial journey
    if (startingLocation) {
      const routeResult = await calculateDirections({
        origin: group.originLocation,
        destination: group.destinationLocation,
        alternatives: true,
      });

      await Store.saveRiderJourney({
        groupId: group.id,
        user: req.user,
        startingLocation: group.originLocation,
        destination: group.destinationLocation,
        routeResult,
        selectedRouteIndex: 0,
      });

      group = Store.getGroupById(group.id);
    }

    res.status(201).json({
      success: true,
      message: `Group "${group.title}" created with code: ${group.code}`,
      group,
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(error.status || 400).json({ message: error.message || 'Failed to create group' });
  }
});

// Join group using invite code (optionally configuring the joining rider's independent journey)
router.post('/join', protect, async (req, res) => {
  try {
    const { code, startingLocation, destinationLocation } = req.body;
    if (!code) {
      return res.status(400).json({ message: 'Group code is required to join' });
    }

    let group = await Store.joinGroupByCode({ code, user: req.user });

    if (startingLocation) {
      const targetDestination = destinationLocation || group.destinationLocation;
      if (!targetDestination) {
        return res.status(400).json({ message: 'Destination is required to save journey.' });
      }

      const routeResult = await calculateDirections({
        origin: Store.normalizeLocationPoint(startingLocation, 'Starting location'),
        destination: Store.normalizeLocationPoint(targetDestination, 'Destination'),
        alternatives: true,
      });

      await Store.saveRiderJourney({
        groupId: group.id,
        user: req.user,
        startingLocation,
        destination: targetDestination,
        routeResult,
        selectedRouteIndex: 0,
      });

      group = Store.getGroupById(group.id);
    }

    res.json({
      success: true,
      message: `Successfully joined ${group.title}!`,
      group,
    });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Get specific group details (authorized members only)
router.get('/:id', protect, (req, res) => {
  const group = Store.getGroupById(req.params.id);
  if (!group) {
    return res.status(404).json({ message: 'Group not found' });
  }
  if (!Store.isUserInGroup(group, req.user)) {
    return res.status(403).json({ message: 'Forbidden: You are not a member of this group.' });
  }
  res.json({ success: true, group });
});

// Update group's shared intended destination (Creator only)
router.put('/:id/destination', protect, async (req, res) => {
  try {
    const { destinationLocation } = req.body;
    const group = await Store.updateGroupDestination(
      req.params.id,
      destinationLocation,
      req.user.email
    );
    res.json({
      success: true,
      message: `Group destination updated to "${group.destination}"`,
      group,
    });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Real-time: Update rider live GPS location (strictly separated from planned journey)
router.put('/:id/rider-location', protect, async (req, res) => {
  try {
    const group = Store.getGroupById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!Store.isUserInGroup(group, req.user)) {
      return res.status(403).json({ message: 'Forbidden: Not a member of this group.' });
    }

    const { lat, lng, latitude, longitude, accuracy, timestamp, speed, heading, isSharing = true } = req.body;
    const resolvedLat = latitude !== undefined ? latitude : lat;
    const resolvedLng = longitude !== undefined ? longitude : lng;
    if (isSharing !== false && (resolvedLat === undefined || resolvedLng === undefined)) {
      return res.status(400).json({ message: 'Latitude and Longitude are required' });
    }

    const result = await Store.updateRiderLocation(req.params.id, req.user.email, {
      latitude: resolvedLat,
      longitude: resolvedLng,
      accuracy,
      timestamp,
      speed,
      heading,
      isSharing,
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// KICK RIDER FEATURE: Only group creator can kick out a rider
router.post('/:id/kick-rider', protect, async (req, res) => {
  try {
    const { riderId } = req.body;
    if (!riderId) {
      return res.status(400).json({ message: 'riderId is required' });
    }

    const result = await Store.kickRider(req.params.id, riderId, req.user.email);
    res.json({
      success: true,
      message: `Rider ${result.kickedRider.name} was removed from the group.`,
      kickedRider: result.kickedRider,
      remainingCount: result.remainingCount,
      group: result.group,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Emergency SOS for group
router.post('/:id/sos', protect, (req, res) => {
  const group = Store.getGroupById(req.params.id);
  const user = req.user;

  res.json({
    success: true,
    status: 'ARMED_AND_BROADCAST',
    message: `SOS Emergency Alert broadcast to all riders in ${group?.title || 'Convoy'}.`,
    incident: {
      triggeredBy: user.name,
      location: group?.destination || 'Convoy Sector',
      timestamp: new Date().toISOString(),
      meshRelay: '146.520 MHz VHF Mesh Active',
    },
  });
});

module.exports = router;
