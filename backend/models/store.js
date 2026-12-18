const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { isValidCoordinate } = require('../config/mapbox');

// Distinct colors for overlapping rider routes on Mapbox GL JS
const RIDER_COLORS = [
  '#006948', // Emerald (Leader / Primary)
  '#1B6EF3', // Cobalt Blue
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#E11D48', // Rose
  '#0D9488', // Teal
  '#EA580C', // Burnt Orange
  '#4F46E5', // Indigo
];

// 1. Mongoose Schemas (Used when MongoDB is reachable)
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  trialStartDate: { type: Date, default: Date.now },
  trialDaysTotal: { type: Number, default: 3 },
  isProMember: { type: Boolean, default: false },
  subscriptionPlan: { type: String, enum: ['49_inr', '69_inr', null], default: null },
  subscriptionPaidAt: { type: Date, default: null },
});

const locationPointSchema = new mongoose.Schema(
  {
    placeName: { type: String, required: true },
    fullAddress: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    placeId: { type: String, default: '' },
    pincode: { type: String, default: null },
    city: { type: String, default: null },
    state: { type: String, default: null },
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

const journeySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  riderId: { type: String, required: true, index: true },
  riderEmail: { type: String, required: true, index: true },
  riderName: { type: String, default: '' },
  markerCode: { type: String, default: '' },
  routeColor: { type: String, default: '#006948' },
  groupId: { type: String, required: true, index: true },
  startingLocation: { type: locationPointSchema, required: true },
  destination: { type: locationPointSchema, required: true },
  routeGeometry: { type: mongoose.Schema.Types.Mixed, default: null },
  alternativeRoutes: { type: Array, default: [] },
  selectedRouteIndex: { type: Number, default: 0 },
  routeDistance: { type: Number, default: 0 }, // kilometers
  estimatedTravelTime: { type: Number, default: 0 }, // minutes
  routeSummary: { type: String, default: '' },
  lastUpdated: { type: Date, default: Date.now },
});

journeySchema.index({ groupId: 1, riderId: 1 }, { unique: true });

const groupSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  destination: { type: String, default: '' },
  destinationLocation: { type: locationPointSchema, default: null },
  destinationUpdatedAt: { type: Date, default: null },
  destinationUpdatedBy: { type: String, default: '' },
  origin: { type: String, default: '' },
  originLocation: { type: locationPointSchema, default: null },
  daysTotal: { type: Number, default: 3 },
  dayCurrent: { type: Number, default: 1 },
  distanceTarget: { type: Number, default: 0 },
  distanceDone: { type: Number, default: 0 },
  creatorId: { type: String, required: true },
  creatorEmail: { type: String, required: true },
  creatorName: { type: String, default: '' },
  creatorPhone: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  riders: { type: Array, default: [] },
  expenses: { type: Array, default: [] },
  photos: { type: Array, default: [] },
});

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const JourneyModel = mongoose.models.Journey || mongoose.model('Journey', journeySchema);
const GroupModel = mongoose.models.Group || mongoose.model('Group', groupSchema);

// In-Memory dynamic data stores (Zero hardcoded locations, zero dummy data)
let users = [];
let groups = [];
let journeys = [];

function generateGroupCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `WAY-${num}`;
}

function normalizeLocationPoint(loc, label = 'Location') {
  if (!loc || typeof loc !== 'object') {
    const err = new Error(`${label} must be selected from valid location search results.`);
    err.status = 400;
    throw err;
  }

  const placeName = String(loc.placeName || loc.name || '').trim();
  const fullAddress = String(loc.fullAddress || loc.formattedAddress || placeName).trim();
  const latitude = Number(loc.latitude);
  const longitude = Number(loc.longitude);
  const placeId = String(loc.placeId || loc.mapboxId || '').trim();

  if (!placeName) {
    const err = new Error(`${label} name is required.`);
    err.status = 400;
    throw err;
  }

  if (!isValidCoordinate(latitude, longitude)) {
    const err = new Error(`${label} must include valid latitude and longitude coordinates.`);
    err.status = 400;
    throw err;
  }

  return {
    placeName,
    fullAddress,
    latitude,
    longitude,
    placeId,
    pincode: loc.pincode ? String(loc.pincode).trim() : null,
    city: loc.city ? String(loc.city).trim() : null,
    state: loc.state ? String(loc.state).trim() : null,
    country: loc.country ? String(loc.country).trim() : 'India',
  };
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

async function persistGroupToMongo(group) {
  if (!isMongoReady() || !group) return;
  try {
    const { journeys: _omit, ...groupDoc } = group;
    await GroupModel.findOneAndUpdate({ id: group.id }, groupDoc, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  } catch (err) {
    console.warn('[Database] Group sync warning:', err.message);
  }
}

async function persistJourneyToMongo(journey) {
  if (!isMongoReady() || !journey) return;
  try {
    await JourneyModel.findOneAndUpdate(
      { groupId: journey.groupId, riderId: journey.riderId },
      journey,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    console.warn('[Database] Journey sync warning:', err.message);
  }
}

function attachGroupJourneys(group) {
  if (!group) return null;
  const groupJourneys = journeys.filter((j) => j.groupId === group.id);
  return {
    ...group,
    journeys: groupJourneys,
  };
}

function getRiderColor(index) {
  return RIDER_COLORS[index % RIDER_COLORS.length];
}

function isUserInGroup(group, user) {
  if (!group || !user) return false;
  const userId = String(user._id || user.id || '');
  const emailLower = String(user.email || '').toLowerCase();
  if (group.creatorEmail?.toLowerCase() === emailLower) return true;
  return (group.riders || []).some(
    (r) =>
      r.email?.toLowerCase() === emailLower ||
      (userId && String(r.userId || '') === userId)
  );
}

const Store = {
  RIDER_COLORS,
  normalizeLocationPoint,
  isUserInGroup,

  hydrateFromMongo: async () => {
    if (!isMongoReady()) return;
    try {
      const [dbGroups, dbJourneys] = await Promise.all([
        GroupModel.find({}).lean(),
        JourneyModel.find({}).lean(),
      ]);
      if (Array.isArray(dbGroups) && dbGroups.length > 0) {
        groups = dbGroups;
      }
      if (Array.isArray(dbJourneys) && dbJourneys.length > 0) {
        journeys = dbJourneys;
      }
      console.log(
        `[Database] Hydrated ${groups.length} groups and ${journeys.length} rider journeys from MongoDB.`
      );
    } catch (err) {
      console.warn('[Database] Hydration notice:', err.message);
    }
  },

  // Users
  findUserByEmail: async (email) => {
    if (!email) return null;
    try {
      if (isMongoReady()) {
        const user = await UserModel.findOne({ email: email.toLowerCase() });
        if (user) return user;
      }
    } catch (e) {
      // fallback
    }
    return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  },

  findUserById: async (id) => {
    if (!id) return null;
    try {
      if (isMongoReady() && mongoose.Types.ObjectId.isValid(id)) {
        const user = await UserModel.findById(id);
        if (user) return user;
      }
    } catch (e) {
      // fallback
    }
    return users.find((u) => u._id === id || u.id === id);
  },

  createUser: async (userData) => {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const newUser = {
      _id: `user-${Date.now()}`,
      name: userData.name,
      email: userData.email.toLowerCase(),
      phone: userData.phone,
      password: hashedPassword,
      avatar:
        userData.avatar ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name)}`,
      trialStartDate: new Date(),
      trialDaysTotal: 3,
      isProMember: false,
      subscriptionPlan: null,
      createdAt: new Date(),
    };

    try {
      if (isMongoReady()) {
        const created = await UserModel.create({
          ...newUser,
          _id: new mongoose.Types.ObjectId(),
        });
        return created;
      }
    } catch (e) {
      console.warn('Mongoose create fallback:', e.message);
    }

    users.push(newUser);
    return newUser;
  },

  updateUserSubscription: async (email, plan) => {
    const user = await Store.findUserByEmail(email);
    if (!user) return null;
    user.isProMember = true;
    user.subscriptionPlan = plan;
    user.subscriptionPaidAt = new Date();

    if (isMongoReady() && user.save) {
      await user.save();
    }
    return user;
  },

  expireUserTrial: async (email) => {
    const user = await Store.findUserByEmail(email);
    if (!user) return null;
    user.trialStartDate = new Date(Date.now() - 4 * 86400000);
    user.isProMember = false;
    user.subscriptionPlan = null;
    return user;
  },

  resetUserTrial: async (email) => {
    const user = await Store.findUserByEmail(email);
    if (!user) return null;
    user.trialStartDate = new Date();
    user.isProMember = false;
    user.subscriptionPlan = null;
    return user;
  },

  // Groups / Convoys
  createGroup: async ({
    title,
    destinationLocation,
    startingLocation,
    daysTotal = 3,
    user,
  }) => {
    const normalizedDest = normalizeLocationPoint(destinationLocation, 'Group destination');
    const normalizedStart = startingLocation
      ? normalizeLocationPoint(startingLocation, 'Starting location')
      : null;

    const code = generateGroupCode();
    const userId = String(user._id || user.id);

    const newGroup = {
      id: `grp-${Date.now()}`,
      code,
      title: String(title || '').trim(),
      destination: normalizedDest.placeName,
      destinationLocation: normalizedDest,
      origin: normalizedStart ? normalizedStart.placeName : '',
      originLocation: normalizedStart,
      daysTotal: parseInt(daysTotal, 10) || 3,
      dayCurrent: 1,
      distanceTarget: 0,
      distanceDone: 0,
      creatorId: userId,
      creatorEmail: user.email.toLowerCase(),
      creatorName: user.name,
      creatorPhone: user.phone,
      createdAt: new Date(),
      riders: [
        {
          id: `rider-${Date.now()}`,
          userId,
          name: user.name,
          email: user.email.toLowerCase(),
          phone: user.phone,
          role: 'captain',
          markerCode: 'L',
          markerLabel: 'Leader',
          routeColor: getRiderColor(0),
          avatar: user.avatar,
          joinedAt: new Date(),
          status: 'Group Creator',
          canBeKicked: false,
          // Live GPS is strictly separated from planned startingLocation
          liveLocation: {
            latitude: null,
            longitude: null,
            lat: null,
            lng: null,
            accuracy: null,
            timestamp: null,
            speed: null,
            heading: 0,
            isSharing: false,
            updatedAt: null,
          },
        },
      ],
      expenses: [],
      photos: [],
    };

    groups.unshift(newGroup);
    await persistGroupToMongo(newGroup);
    return attachGroupJourneys(newGroup);
  },

  joinGroupByCode: async ({ code, user }) => {
    const cleanCode = (code || '').trim().toUpperCase();
    const group = groups.find((g) => g.code.toUpperCase() === cleanCode);
    if (!group) {
      throw new Error(
        `Group with code "${cleanCode}" not found. Please verify the code with your group creator.`
      );
    }

    const userId = String(user._id || user.id);
    const alreadyJoined = group.riders.some(
      (r) => r.email.toLowerCase() === user.email.toLowerCase() || String(r.userId) === userId
    );
    if (alreadyJoined) {
      return attachGroupJourneys(group);
    }

    const nextIndex = group.riders.length;
    const markerLetter = String.fromCharCode(64 + nextIndex); // 1 => 'A', 2 => 'B'...

    const newRider = {
      id: `rider-${Date.now()}`,
      userId,
      name: user.name,
      email: user.email.toLowerCase(),
      phone: user.phone,
      role: 'rider',
      markerCode: markerLetter,
      markerLabel: `Rider ${markerLetter}`,
      routeColor: getRiderColor(nextIndex),
      avatar: user.avatar,
      joinedAt: new Date(),
      status: 'Active Rider',
      canBeKicked: true,
      // Never initialize live GPS from creator's or rider's planned start location
      liveLocation: {
        latitude: null,
        longitude: null,
        lat: null,
        lng: null,
        accuracy: null,
        timestamp: null,
        speed: null,
        heading: 0,
        isSharing: false,
        updatedAt: null,
      },
    };

    group.riders.push(newRider);
    await persistGroupToMongo(group);
    return attachGroupJourneys(group);
  },

  getUserGroups: (userEmail) => {
    if (!userEmail) return [];
    const emailLower = userEmail.toLowerCase();
    return groups
      .filter(
        (g) =>
          g.creatorEmail === emailLower ||
          g.riders.some((r) => r.email.toLowerCase() === emailLower)
      )
      .map(attachGroupJourneys);
  },

  getGroupById: (groupId) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return null;
    if (group.riders) {
      group.riders.forEach((r, idx) => {
        if (!r.markerCode) {
          r.markerCode = idx === 0 || r.role === 'captain' ? 'L' : String.fromCharCode(64 + idx);
        }
        if (!r.routeColor) {
          r.routeColor = getRiderColor(idx);
        }
      });
    }
    return attachGroupJourneys(group);
  },

  updateGroupDestination: async (groupId, destinationLocation, requesterEmail) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    if (requesterEmail.toLowerCase() !== group.creatorEmail.toLowerCase()) {
      throw new Error('Only the group creator can update the group destination.');
    }

    const normalizedDest = normalizeLocationPoint(destinationLocation, 'Group destination');
    group.destination = normalizedDest.placeName;
    group.destinationLocation = normalizedDest;
    group.destinationUpdatedAt = new Date().toISOString();
    group.destinationUpdatedBy = requesterEmail.toLowerCase();

    await persistGroupToMongo(group);
    return attachGroupJourneys(group);
  },

  // Independent Rider Journey Management (MongoDB + In-Memory)
  saveRiderJourney: async ({
    groupId,
    user,
    startingLocation,
    destination,
    routeResult,
    selectedRouteIndex = 0,
  }) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) {
      const err = new Error('Group not found');
      err.status = 404;
      throw err;
    }

    if (!isUserInGroup(group, user)) {
      const err = new Error('Forbidden: You are not an authorized member of this group.');
      err.status = 403;
      throw err;
    }

    const normalizedStart = normalizeLocationPoint(startingLocation, 'Starting location');
    const normalizedDest = normalizeLocationPoint(destination, 'Destination');

    const userId = String(user._id || user.id);
    const emailLower = user.email.toLowerCase();
    const riderIdx = group.riders.findIndex(
      (r) => r.email.toLowerCase() === emailLower || String(r.userId) === userId
    );
    const rider = riderIdx >= 0 ? group.riders[riderIdx] : null;

    const routes = routeResult?.routes || [];
    const safeIdx =
      selectedRouteIndex >= 0 && selectedRouteIndex < routes.length ? selectedRouteIndex : 0;
    const chosenRoute = routes[safeIdx] || routeResult?.primaryRoute || null;

    const journeyRecord = {
      id: `jrn-${groupId}-${userId}`,
      riderId: userId,
      riderEmail: emailLower,
      riderName: user.name,
      markerCode: rider?.markerCode || (riderIdx === 0 ? 'L' : String.fromCharCode(64 + Math.max(1, riderIdx))),
      routeColor: rider?.routeColor || getRiderColor(Math.max(0, riderIdx)),
      groupId,
      startingLocation: normalizedStart,
      destination: normalizedDest,
      routeGeometry: chosenRoute?.geometry || null,
      alternativeRoutes: routes,
      selectedRouteIndex: safeIdx,
      routeDistance: chosenRoute?.distanceKm || 0,
      estimatedTravelTime: chosenRoute?.estimatedTravelTimeMinutes || 0,
      routeSummary: chosenRoute?.summary || '',
      lastUpdated: new Date().toISOString(),
    };

    const existingIdx = journeys.findIndex(
      (j) => j.groupId === groupId && (j.riderId === userId || j.riderEmail === emailLower)
    );
    if (existingIdx >= 0) {
      journeys[existingIdx] = journeyRecord;
    } else {
      journeys.push(journeyRecord);
    }

    // If the group creator updated their journey, keep group summary distance aligned if unset
    if (group.creatorEmail.toLowerCase() === emailLower && chosenRoute?.distanceKm) {
      group.origin = normalizedStart.placeName;
      group.originLocation = normalizedStart;
      group.distanceTarget = Math.round(chosenRoute.distanceKm);
      await persistGroupToMongo(group);
    }

    await persistJourneyToMongo(journeyRecord);
    return journeyRecord;
  },

  getRiderJourney: async (groupId, riderId) => {
    if (isMongoReady()) {
      const dbJourney = await JourneyModel.findOne({ groupId, riderId }).lean();
      if (dbJourney) return dbJourney;
    }
    return (
      journeys.find(
        (j) => j.groupId === groupId && (j.riderId === String(riderId) || j.riderEmail === String(riderId).toLowerCase())
      ) || null
    );
  },

  getGroupJourneys: async (groupId) => {
    if (isMongoReady()) {
      const dbJourneys = await JourneyModel.find({ groupId }).lean();
      if (dbJourneys.length > 0) {
        // Sync into memory cache
        journeys = journeys.filter((j) => j.groupId !== groupId).concat(dbJourneys);
        return dbJourneys;
      }
    }
    return journeys.filter((j) => j.groupId === groupId);
  },

  // Update rider live GPS location (strictly separate from planned journey)
  updateRiderLocation: async (
    groupId,
    riderEmail,
    { lat, lng, latitude, longitude, accuracy, timestamp, speed, heading, isSharing = true }
  ) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const rider = group.riders.find((r) => r.email.toLowerCase() === riderEmail.toLowerCase());
    if (!rider) throw new Error('Rider not found in group');

    if (isSharing === false) {
      rider.liveLocation = {
        latitude: null,
        longitude: null,
        lat: null,
        lng: null,
        accuracy: null,
        timestamp: timestamp || new Date().toISOString(),
        speed: null,
        heading: 0,
        isSharing: false,
        updatedAt: new Date().toISOString(),
      };
    } else {
      const resolvedLat = latitude !== undefined ? latitude : lat;
      const resolvedLng = longitude !== undefined ? longitude : lng;
      if (!isValidCoordinate(resolvedLat, resolvedLng)) {
        throw new Error('Valid latitude and longitude coordinates are required.');
      }
      const numLat = Number(resolvedLat);
      const numLng = Number(resolvedLng);
      const nowIso = timestamp || new Date().toISOString();
      rider.liveLocation = {
        latitude: numLat,
        longitude: numLng,
        lat: numLat,
        lng: numLng,
        accuracy:
          accuracy !== undefined && accuracy !== null && Number.isFinite(Number(accuracy))
            ? Number(accuracy)
            : null,
        timestamp: nowIso,
        speed: speed !== undefined && speed !== null ? `${speed} km/h` : rider.liveLocation?.speed || null,
        heading: Number(heading) || 0,
        isSharing: true,
        updatedAt: new Date().toISOString(),
      };
    }

    await persistGroupToMongo(group);
    return { success: true, rider, group: attachGroupJourneys(group) };
  },

  // Kick rider - Only group creator can do this
  kickRider: async (groupId, riderId, requesterEmail) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const isCreator = requesterEmail.toLowerCase() === group.creatorEmail.toLowerCase();
    if (!isCreator) {
      throw new Error('Unauthorized: Only the creator of this group can kick out a rider.');
    }

    const index = group.riders.findIndex((r) => r.id === riderId || r.userId === riderId);
    if (index === -1) throw new Error('Rider not found in group.');

    const kicked = group.riders[index];
    if (kicked.role === 'captain' || !kicked.canBeKicked) {
      throw new Error('Cannot kick the group creator.');
    }

    group.riders.splice(index, 1);

    // Also remove kicked rider's journey from group
    journeys = journeys.filter(
      (j) => !(j.groupId === groupId && (j.riderId === kicked.userId || j.riderEmail === kicked.email))
    );
    if (isMongoReady()) {
      await JourneyModel.deleteMany({ groupId, riderId: kicked.userId }).catch(() => {});
    }
    await persistGroupToMongo(group);

    return {
      success: true,
      kickedRider: kicked,
      remainingCount: group.riders.length,
      group: attachGroupJourneys(group),
    };
  },

  // Expenses in INR with Rider Deselection support!
  addExpense: (groupId, expenseData, user) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const amountINR = parseFloat(expenseData.amount);
    if (isNaN(amountINR) || amountINR <= 0) {
      throw new Error('Please enter a valid amount in INR (₹)');
    }

    let selectedRiders = group.riders;
    if (Array.isArray(expenseData.selectedRiderIds) && expenseData.selectedRiderIds.length > 0) {
      selectedRiders = group.riders.filter((r) =>
        expenseData.selectedRiderIds.includes(r.id || r.userId)
      );
      if (selectedRiders.length === 0) {
        selectedRiders = group.riders;
      }
    }

    const splitCount = selectedRiders.length;
    const sharePerPersonINR = parseFloat((amountINR / splitCount).toFixed(2));
    const excludedRiders = group.riders.filter(
      (r) => !selectedRiders.some((sr) => (sr.id || sr.userId) === (r.id || r.userId))
    );

    const newExp = {
      id: `exp-${Date.now()}`,
      title: expenseData.title,
      amountINR,
      paidBy: expenseData.paidBy || user.name,
      paidByEmail: user.email.toLowerCase(),
      splitCount,
      sharePerPersonINR,
      selectedRiderNames: selectedRiders.map((r) => r.name),
      selectedRiderIds: selectedRiders.map((r) => r.id || r.userId),
      excludedRiderNames: excludedRiders.map((r) => r.name),
      category: expenseData.category || 'General',
      date: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAt: new Date(),
    };

    group.expenses.unshift(newExp);
    persistGroupToMongo(group);
    return newExp;
  },

  deleteExpense: (groupId, expenseId, requesterEmail) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const index = group.expenses.findIndex((e) => e.id === expenseId);
    if (index === -1) throw new Error('Expense not found');

    const exp = group.expenses[index];
    const isCreator = group.creatorEmail.toLowerCase() === requesterEmail.toLowerCase();
    const isPayer = exp.paidByEmail?.toLowerCase() === requesterEmail.toLowerCase();

    if (!isCreator && !isPayer) {
      throw new Error('Only the expense creator or group creator can delete this expense.');
    }

    group.expenses.splice(index, 1);
    persistGroupToMongo(group);
    return { success: true, message: 'Expense deleted' };
  },

  // Photos (Cloudinary)
  addPhoto: (groupId, photoData) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const newPhoto = {
      id: `photo-${Date.now()}`,
      url: photoData.url,
      publicId: photoData.publicId || '',
      caption: photoData.caption || '',
      author: photoData.author || 'Group Rider',
      authorEmail: (photoData.authorEmail || '').toLowerCase(),
      location: photoData.location || group.destination,
      altitude: photoData.altitude || '',
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      likesCount: 0,
      likedBy: [],
      createdAt: new Date(),
    };

    group.photos.unshift(newPhoto);
    persistGroupToMongo(group);
    return newPhoto;
  },

  deletePhoto: (groupId, photoId, requesterEmail) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const index = group.photos.findIndex((p) => p.id === photoId);
    if (index === -1) throw new Error('Photo not found');

    const photo = group.photos[index];
    const isCreator = group.creatorEmail.toLowerCase() === requesterEmail.toLowerCase();
    const isAuthor = photo.authorEmail?.toLowerCase() === requesterEmail.toLowerCase();

    if (!isCreator && !isAuthor) {
      throw new Error('Only the uploader or group creator can delete this photo.');
    }

    group.photos.splice(index, 1);
    persistGroupToMongo(group);
    return { success: true, message: 'Photo deleted' };
  },

  toggleLikePhoto: (groupId, photoId, userEmail) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return null;

    const photo = group.photos.find((p) => p.id === photoId);
    if (!photo) return null;

    const email = userEmail.toLowerCase();
    if (photo.likedBy.includes(email)) {
      photo.likedBy = photo.likedBy.filter((e) => e !== email);
      photo.likesCount = Math.max(0, photo.likesCount - 1);
    } else {
      photo.likedBy.push(email);
      photo.likesCount += 1;
    }
    persistGroupToMongo(group);
    return photo;
  },
};

module.exports = {
  UserModel,
  GroupModel,
  JourneyModel,
  Store,
};
