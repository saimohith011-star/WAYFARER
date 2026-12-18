import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';
import { useAuth } from '../context/AuthContext';
import { LocationSearchInput } from '../components/LocationSearchInput';

export const GroupSelectPage = () => {
  const { createGroup, joinGroup, myGroups, selectGroup, showNotification } = useConvoy();
  const { user } = useAuth();

  const [activeMode, setActiveMode] = useState('create'); // 'create' | 'join'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Create group state (dynamic Mapbox selections)
  const [title, setTitle] = useState('');
  const [destinationLocation, setDestinationLocation] = useState(null);
  const [creatorStartingLocation, setCreatorStartingLocation] = useState(null);
  const [daysTotal, setDaysTotal] = useState('4');

  // Join group state (independent rider journey selections)
  const [joinCode, setJoinCode] = useState('');
  const [joinStartingLocation, setJoinStartingLocation] = useState(null);
  const [joinDestinationLocation, setJoinDestinationLocation] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      const msg = 'Please enter a Group / Ride Title.';
      setFormError(msg);
      showNotification(msg, 'warning');
      return;
    }

    if (!destinationLocation) {
      const msg = 'Please search and select a valid Group Destination from suggestions.';
      setFormError(msg);
      showNotification(msg, 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      await createGroup({
        title: title.trim(),
        destinationLocation,
        startingLocation: creatorStartingLocation || undefined,
        daysTotal: parseInt(daysTotal, 10) || 3,
      });
    } catch (err) {
      setFormError(err.message || 'Failed to create group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!joinCode.trim()) {
      const msg = 'Please enter the group invite code.';
      setFormError(msg);
      showNotification(msg, 'warning');
      return;
    }

    if (joinDestinationLocation && !joinStartingLocation) {
      const msg = 'Please select your starting location if setting a destination on join.';
      setFormError(msg);
      showNotification(msg, 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      await joinGroup(joinCode.trim(), {
        startingLocation: joinStartingLocation || undefined,
        destinationLocation: joinDestinationLocation || undefined,
      });
    } catch (err) {
      setFormError(err.message || 'Failed to join group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="max-w-4xl w-full mx-auto px-4 py-8 md:py-12 flex flex-col gap-8">
      {/* Welcome Banner */}
      <div class="text-center max-w-xl mx-auto">
        <div class="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mx-auto mb-3 shadow-sm">
          <span class="material-symbols-outlined text-[32px]">two_wheeler</span>
        </div>
        <h1 class="font-display-lg text-[32px] md:text-[36px] font-bold text-on-surface">
          Welcome, {user?.name}!
        </h1>
        <p class="font-body-md text-on-surface-variant mt-1">
          Create a group or join with a code. Every rider configures their own starting location and destination powered by Mapbox.
        </p>

        {/* 3-Day Free Trial Notice */}
        <div class="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-fixed/40 text-on-primary-fixed text-label-sm font-semibold border border-primary/20">
          <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span>Free Trial Active: Day {Math.min(3, (user?.trialDaysUsed || 0) + 1)} of 3</span>
          <span class="text-[11px] font-mono-data opacity-80">
            ({user?.trialDaysLeft || 3} days left)
          </span>
        </div>
      </div>

      {/* Mode Switcher Buttons */}
      <div class="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveMode('create');
            setFormError('');
          }}
          class={`px-6 py-2.5 rounded-xl font-headline-sm text-label-md font-bold transition-all flex items-center gap-2 ${
            activeMode === 'create'
              ? 'bg-primary text-on-primary shadow-md scale-105'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
          }`}
        >
          <span class="material-symbols-outlined text-[20px]">add_circle</span>
          <span>Create a Group</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveMode('join');
            setFormError('');
          }}
          class={`px-6 py-2.5 rounded-xl font-headline-sm text-label-md font-bold transition-all flex items-center gap-2 ${
            activeMode === 'join'
              ? 'bg-primary text-on-primary shadow-md scale-105'
              : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
          }`}
        >
          <span class="material-symbols-outlined text-[20px]">group_add</span>
          <span>Join with Code</span>
        </button>
      </div>

      {/* Form Card */}
      <div class="max-w-xl w-full mx-auto bg-surface-container-lowest rounded-2xl p-6 md:p-8 shadow-xl border border-outline-variant/30">
        {formError && (
          <div class="mb-4 p-3 rounded-xl bg-error-container text-on-error-container text-[12px] font-semibold flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px]">error</span>
            <span>{formError}</span>
          </div>
        )}

        {activeMode === 'create' ? (
          <form onSubmit={handleCreate} class="space-y-4">
            <div class="border-b border-outline-variant/20 pb-3">
              <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
                Create New Expedition Group
              </h2>
              <p class="font-body-sm text-on-surface-variant text-[12px] mt-0.5">
                Set the group&apos;s destination and optionally your own starting point. Other riders will choose their own start &amp; destination when they join.
              </p>
            </div>

            <div>
              <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
                Group / Ride Title <span class="text-error">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Mysore Weekend Convoy"
                class="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <LocationSearchInput
              label="Group Destination"
              required
              value={destinationLocation}
              onChange={setDestinationLocation}
              placeholder="Search any city, PIN code (e.g. 570001), address, or landmark..."
              helperText="Search and select a verified destination from Mapbox."
            />

            <LocationSearchInput
              label="Your Starting Location (Optional)"
              enableCurrentLocation
              value={creatorStartingLocation}
              onChange={setCreatorStartingLocation}
              placeholder="Search your starting point or use current GPS location..."
              helperText="If provided now, Mapbox will calculate your initial route immediately."
            />

            <div>
              <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
                Trip Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                value={daysTotal}
                onChange={(e) => setDaysTotal(e.target.value)}
                class="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-mono-data outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              class="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-md font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 mt-4 disabled:opacity-60"
            >
              {isSubmitting ? (
                <span class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span>Create Group &amp; Generate Join Code</span>
                  <span class="material-symbols-outlined text-[20px]">arrow_forward</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} class="space-y-4">
            <div class="border-b border-outline-variant/20 pb-3">
              <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
                Join an Existing Group
              </h2>
              <p class="font-body-sm text-on-surface-variant text-[12px] mt-0.5">
                Enter the group code and optionally set your own starting location &amp; destination now (you can also configure or edit them anytime in the dashboard).
              </p>
            </div>

            <div>
              <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
                Group Invite Code <span class="text-error">*</span>
              </label>
              <div class="relative flex items-center">
                <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[22px]">
                  key
                </span>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WAY-8492"
                  class="w-full pl-11 pr-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-mono-data text-[18px] uppercase tracking-wider outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <LocationSearchInput
              label="Your Starting Location (Optional on Join)"
              enableCurrentLocation
              value={joinStartingLocation}
              onChange={setJoinStartingLocation}
              placeholder="Search your own starting city, PIN code, or landmark..."
              helperText="You are never forced to use the group creator's starting point."
            />

            <LocationSearchInput
              label="Your Destination (Optional — defaults to group destination)"
              value={joinDestinationLocation}
              onChange={setJoinDestinationLocation}
              placeholder="Leave empty to use group destination, or search your own..."
            />

            <button
              type="submit"
              disabled={isSubmitting}
              class="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-md font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 mt-4 disabled:opacity-60"
            >
              {isSubmitting ? (
                <span class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span>Join Convoy Group</span>
                  <span class="material-symbols-outlined text-[20px]">login</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Existing Groups List */}
      {myGroups.length > 0 && (
        <div class="max-w-xl w-full mx-auto">
          <h3 class="font-headline-sm text-headline-sm font-bold text-on-surface mb-3 flex items-center gap-2">
            <span class="material-symbols-outlined text-primary text-[20px]">folder_shared</span>
            <span>Your Active Expeditions ({myGroups.length})</span>
          </h3>

          <div class="space-y-2.5">
            {myGroups.map((grp) => {
              const isCreator = grp.creatorEmail?.toLowerCase() === user?.email?.toLowerCase();
              return (
                <div
                  key={grp.id}
                  onClick={() => selectGroup(grp)}
                  class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 hover:border-primary/50 shadow-xs hover:shadow-md cursor-pointer transition-all flex items-center justify-between group"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-label-md group-hover:bg-primary group-hover:text-white transition-colors">
                      <span class="material-symbols-outlined text-[20px]">two_wheeler</span>
                    </div>
                    <div class="flex flex-col min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
                          {grp.title}
                        </span>
                        {isCreator && (
                          <span class="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-mono-data font-bold">
                            CREATOR
                          </span>
                        )}
                      </div>
                      <span class="font-body-sm text-[12px] text-on-surface-variant truncate">
                        {grp.destinationLocation?.placeName || grp.destination} • {grp.riders?.length || 1} riders • Code: {grp.code}
                      </span>
                    </div>
                  </div>

                  <span class="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px]">
                    arrow_forward_ios
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
