const express = require('express');
const router = express.Router();
const { Store } = require('../models/store');
const { protect } = require('../middleware/authMiddleware');
const { calculateDirections } = require('../config/mapbox');

// Helper: verify group exists and requester is an authorized member
function assertGroupMember(groupId, user) {
  const group = Store.getGroupById(groupId);
  if (!group) {
    const err = new Error('Group not found');
    err.status = 404;
    throw err;
  }
  if (!Store.isUserInGroup(group, user)) {
    const err = new Error('Forbidden: Only authorized group members can access group journeys.');
    err.status = 403;
    throw err;
  }
  return group;
}

// Retrieve all journeys for a group (authorized group members only)
router.get('/group/:groupId', protect, async (req, res) => {
  try {
    assertGroupMember(req.params.groupId, req.user);
    const journeys = await Store.getGroupJourneys(req.params.groupId);
    res.json({ success: true, count: journeys.length, journeys });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Failed to load journeys' });
  }
});

// Retrieve the authenticated user's own journey in a group
router.get('/group/:groupId/me', protect, async (req, res) => {
  try {
    assertGroupMember(req.params.groupId, req.user);
    const userId = String(req.user._id || req.user.id);
    const journey = await Store.getRiderJourney(req.params.groupId, userId);
    res.json({ success: true, journey });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Failed to load your journey' });
  }
});

// Retrieve a specific rider's journey in a group (authorized group members only)
router.get('/group/:groupId/rider/:riderId', protect, async (req, res) => {
  try {
    assertGroupMember(req.params.groupId, req.user);
    const journey = await Store.getRiderJourney(req.params.groupId, req.params.riderId);
    if (!journey) {
      return res.status(404).json({ message: 'Journey not found for this rider.' });
    }
    res.json({ success: true, journey });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Failed to load rider journey' });
  }
});

// Save or update the authenticated rider's full journey (never trusts body.riderId)
router.put('/group/:groupId', protect, async (req, res) => {
  try {
    assertGroupMember(req.params.groupId, req.user);

    const { startingLocation, destination, selectedRouteIndex = 0 } = req.body;
    const normalizedStart = Store.normalizeLocationPoint(startingLocation, 'Starting location');
    const normalizedDest = Store.normalizeLocationPoint(destination, 'Destination');

    // Calculate real route(s) via Mapbox Directions API on the backend
    const routeResult = await calculateDirections({
      origin: normalizedStart,
      destination: normalizedDest,
      alternatives: true,
    });

    const journey = await Store.saveRiderJourney({
      groupId: req.params.groupId,
      user: req.user,
      startingLocation: normalizedStart,
      destination: normalizedDest,
      routeResult,
      selectedRouteIndex: Number(selectedRouteIndex) || 0,
    });

    const updatedGroup = Store.getGroupById(req.params.groupId);
    res.json({
      success: true,
      message: `Journey saved: ${normalizedStart.placeName} → ${normalizedDest.placeName} (${journey.routeDistance} km)`,
      journey,
      group: updatedGroup,
    });
  } catch (error) {
    res.status(error.status || 400).json({
      message: error.message || 'Failed to save journey',
    });
  }
});

// Update only the authenticated rider's starting location
router.patch('/group/:groupId/starting-location', protect, async (req, res) => {
  try {
    const group = assertGroupMember(req.params.groupId, req.user);
    const userId = String(req.user._id || req.user.id);
    const existing = await Store.getRiderJourney(req.params.groupId, userId);

    const normalizedStart = Store.normalizeLocationPoint(
      req.body.startingLocation || req.body,
      'Starting location'
    );
    const dest = existing?.destination || group.destinationLocation;
    if (!dest) {
      return res.status(400).json({ message: 'Destination is required before calculating route.' });
    }

    const routeResult = await calculateDirections({
      origin: normalizedStart,
      destination: dest,
      alternatives: true,
    });

    const journey = await Store.saveRiderJourney({
      groupId: req.params.groupId,
      user: req.user,
      startingLocation: normalizedStart,
      destination: dest,
      routeResult,
      selectedRouteIndex: 0,
    });

    res.json({
      success: true,
      message: `Starting location updated to ${normalizedStart.placeName}`,
      journey,
      group: Store.getGroupById(req.params.groupId),
    });
  } catch (error) {
    res.status(error.status || 400).json({
      message: error.message || 'Failed to update starting location',
    });
  }
});

// Update only the authenticated rider's destination
router.patch('/group/:groupId/destination', protect, async (req, res) => {
  try {
    assertGroupMember(req.params.groupId, req.user);
    const userId = String(req.user._id || req.user.id);
    const existing = await Store.getRiderJourney(req.params.groupId, userId);

    if (!existing?.startingLocation) {
      return res
        .status(400)
        .json({ message: 'Please configure your starting location before updating destination.' });
    }

    const normalizedDest = Store.normalizeLocationPoint(
      req.body.destination || req.body,
      'Destination'
    );

    const routeResult = await calculateDirections({
      origin: existing.startingLocation,
      destination: normalizedDest,
      alternatives: true,
    });

    const journey = await Store.saveRiderJourney({
      groupId: req.params.groupId,
      user: req.user,
      startingLocation: existing.startingLocation,
      destination: normalizedDest,
      routeResult,
      selectedRouteIndex: 0,
    });

    res.json({
      success: true,
      message: `Destination updated to ${normalizedDest.placeName}`,
      journey,
      group: Store.getGroupById(req.params.groupId),
    });
  } catch (error) {
    res.status(error.status || 400).json({
      message: error.message || 'Failed to update destination',
    });
  }
});

module.exports = router;
