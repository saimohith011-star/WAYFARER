import React, { useState, useEffect, useRef } from 'react';
import {
  createSearchSessionToken,
  autocompleteIndianLocations,
  fetchPlaceDetails,
  lookupIndianPincode,
  reverseGeocodeIndianCoords,
} from '../services/mapbox';
import { toast } from '../utils/toast';

function toStoredLocationShape(loc) {
  if (!loc) return null;
  return {
    name: loc.name || loc.placeName,
    placeName: loc.name || loc.placeName,
    formattedAddress: loc.formattedAddress || loc.fullAddress || loc.name || loc.placeName,
    fullAddress: loc.formattedAddress || loc.fullAddress || loc.name || loc.placeName,
    latitude: Number(loc.latitude),
    longitude: Number(loc.longitude),
    placeId: loc.placeId || '',
    pincode: loc.pincode || null,
    city: loc.city || null,
    state: loc.state || null,
    country: loc.country || 'India',
  };
}

export const LocationSearchInput = ({
  label,
  placeholder = 'Search Indian city, 6-digit PIN code, locality, or landmark...',
  value, // { name/placeName, formattedAddress/fullAddress, latitude, longitude, placeId, pincode, city, state } | null
  onChange,
  required = false,
  enableCurrentLocation = false,
  helperText = '',
}) => {
  const [query, setQuery] = useState(value?.placeName || value?.name || '');
  const [suggestions, setSuggestions] = useState([]);
  const [pincodeResult, setPincodeResult] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isRetrieving, setIsRetrieving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const sessionTokenRef = useRef(createSearchSessionToken());
  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Sync display text when external value changes
  useEffect(() => {
    const labelText = value?.placeName || value?.name || '';
    if (labelText) {
      setQuery(labelText);
      setErrorMsg('');
    } else if (value === null) {
      setQuery('');
    }
  }, [value]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const nextText = e.target.value;
    setQuery(nextText);
    setErrorMsg('');
    setPincodeResult(null);

    // Arbitrary text is never accepted as confirmed coordinates
    if (value) {
      onChange(null);
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = nextText.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setHasSearched(false);
      setIsOpen(false);
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      setHasSearched(true);
      setIsOpen(true);

      try {
        const isSixDigits = /^[0-9]{6}$/.test(trimmed);
        if (isSixDigits) {
          // Six-digit Indian PIN code lookup (must start with 1-9)
          if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
            setSuggestions([]);
            setPincodeResult(null);
            const msg = `"${trimmed}" is not a valid Indian PIN code (must start with 1–9).`;
            setErrorMsg(msg);
            toast.warning(msg);
            return;
          }

          try {
            const pinLocation = await lookupIndianPincode(trimmed);
            setPincodeResult(pinLocation);
            setSuggestions([]);
          } catch (pinErr) {
            setPincodeResult(null);
            setSuggestions([]);
            const msg = pinErr.message || `PIN code ${trimmed} could not be resolved.`;
            setErrorMsg(msg);
            toast.error(msg);
          }
          return;
        }

        const results = await autocompleteIndianLocations(trimmed, sessionTokenRef.current);
        setSuggestions(results);
        setPincodeResult(null);
      } catch (err) {
        setSuggestions([]);
        setPincodeResult(null);
        const msg = err.message || 'Location search failed. Please try again.';
        setErrorMsg(msg);
        toast.error(msg);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  };

  const handleSelectPrediction = async (prediction) => {
    setIsRetrieving(true);
    setErrorMsg('');
    try {
      const details = await fetchPlaceDetails(prediction.placeId, sessionTokenRef.current);
      // Rotate session token after Place Details completes the session
      sessionTokenRef.current = createSearchSessionToken();

      const normalized = toStoredLocationShape(details);
      setQuery(normalized.placeName);
      setSuggestions([]);
      setPincodeResult(null);
      setIsOpen(false);
      setHasSearched(false);
      onChange(normalized);
    } catch (err) {
      const msg = err.message || 'Could not fetch coordinates for the selected place.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsRetrieving(false);
    }
  };

  const handleSelectPincodeResult = (pinLocation) => {
    const normalized = toStoredLocationShape(pinLocation);
    setQuery(normalized.placeName);
    setPincodeResult(null);
    setSuggestions([]);
    setIsOpen(false);
    setHasSearched(false);
    setErrorMsg('');
    onChange(normalized);
  };

  const handleClear = () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    sessionTokenRef.current = createSearchSessionToken();
    setQuery('');
    setSuggestions([]);
    setPincodeResult(null);
    setIsOpen(false);
    setHasSearched(false);
    setErrorMsg('');
    onChange(null);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      const msg = 'Browser geolocation is not supported on this device.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setIsLocating(true);
    setErrorMsg('');
    setIsOpen(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const location = await reverseGeocodeIndianCoords(
            pos.coords.latitude,
            pos.coords.longitude
          );
          const normalized = toStoredLocationShape(location);
          setQuery(normalized.placeName);
          setSuggestions([]);
          setPincodeResult(null);
          setHasSearched(false);
          onChange(normalized);
        } catch (err) {
          const msg = err.message || 'Unable to resolve address for your current coordinates.';
          setErrorMsg(msg);
          toast.error(msg);
        } finally {
          setIsLocating(false);
        }
      },
      (geoErr) => {
        setIsLocating(false);
        let msg;
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          msg = 'Location permission was denied. Allow location access or search manually.';
        } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
          msg = 'Current position is unavailable. Search your starting location manually.';
        } else {
          msg = 'Location request timed out. Please try again or search manually.';
        }
        setErrorMsg(msg);
        toast.error(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
    );
  };

  const isConfirmed = Boolean(
    value &&
      Number.isFinite(Number(value.latitude)) &&
      Number.isFinite(Number(value.longitude))
  );

  return (
    <div ref={containerRef} class="relative w-full">
      {/* Label & Optional GPS Action */}
      <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
        <label class="font-label-sm text-label-sm font-semibold text-on-surface flex items-center gap-1">
          <span>{label}</span>
          {required && <span class="text-error font-bold">*</span>}
        </label>

        {enableCurrentLocation && (
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isLocating || isRetrieving}
            class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold transition-colors disabled:opacity-50"
          >
            <span class="material-symbols-outlined text-[14px]">
              {isLocating ? 'progress_activity' : 'my_location'}
            </span>
            <span>{isLocating ? 'Locating...' : 'Use My Current Location'}</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div class="relative flex items-center">
        <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[19px]">
          {isConfirmed ? 'check_circle' : 'search'}
        </span>

        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (suggestions.length > 0 || pincodeResult) setIsOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          class={`w-full pl-9 pr-16 py-2.5 rounded-xl bg-surface-container-low border text-on-surface font-body-md text-[14px] outline-none transition-all ${
            isConfirmed
              ? 'border-primary/60 ring-1 ring-primary/25'
              : 'border-outline-variant/40 focus:ring-2 focus:ring-primary'
          }`}
        />

        <div class="absolute right-2.5 flex items-center gap-1">
          {(isSearching || isRetrieving || isLocating) && (
            <span class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></span>
          )}
          {(query || isConfirmed) && (
            <button
              type="button"
              onClick={handleClear}
              class="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              title="Clear & change location"
            >
              <span class="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmed Location Pill */}
      {isConfirmed ? (
        <div class="mt-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-between gap-2 text-[11px]">
          <div class="min-w-0">
            <span class="font-semibold text-primary block truncate">
              ✓ {value.formattedAddress || value.fullAddress || value.placeName}
            </span>
            <span class="font-mono-data text-on-surface-variant">
              {Number(value.latitude).toFixed(4)}, {Number(value.longitude).toFixed(4)}
              {value.pincode ? ` • PIN ${value.pincode}` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClear}
            class="text-primary font-bold hover:underline flex-shrink-0"
          >
            Change
          </button>
        </div>
      ) : query.trim().length > 0 && !isSearching && !isOpen ? (
        <p class="mt-1 text-[11px] text-secondary font-medium">
          Select a verified suggestion from the list to confirm coordinates.
        </p>
      ) : helperText ? (
        <p class="mt-1 text-[11px] text-on-surface-variant">{helperText}</p>
      ) : null}

      {/* Error Message */}
      {errorMsg && (
        <div class="mt-1.5 px-3 py-1.5 rounded-lg bg-error-container text-on-error-container text-[11px] font-semibold flex items-center gap-1.5">
          <span class="material-symbols-outlined text-[15px]">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Autocomplete & PIN Code Suggestions Dropdown */}
      {isOpen && (
        <div class="absolute left-0 right-0 mt-1 z-40 bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-2xl max-h-64 overflow-y-auto">
          {isSearching ? (
            <div class="p-3 text-[12px] text-on-surface-variant flex items-center gap-2">
              <span class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></span>
              <span>Searching Indian locations...</span>
            </div>
          ) : pincodeResult ? (
            <button
              type="button"
              onClick={() => handleSelectPincodeResult(pincodeResult)}
              class="w-full text-left px-3.5 py-2.5 hover:bg-surface-container transition-colors flex items-start justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="font-headline-sm text-[13px] font-bold text-on-surface truncate">
                  {pincodeResult.name}
                </div>
                <div class="text-[11px] text-on-surface-variant truncate">
                  {pincodeResult.formattedAddress}
                </div>
                <div class="text-[10px] font-mono-data text-primary mt-0.5">
                  {[pincodeResult.city, pincodeResult.state, pincodeResult.pincode]
                    .filter(Boolean)
                    .join(' • ')}
                </div>
              </div>
              <span class="px-1.5 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-mono-data font-bold uppercase flex-shrink-0">
                PIN CODE
              </span>
            </button>
          ) : suggestions.length === 0 && hasSearched ? (
            <div class="p-3 text-[12px] text-on-surface-variant">
              {errorMsg || `No Indian locations found for "${query.trim()}". Try a city, locality, landmark, or 6-digit PIN code.`}
            </div>
          ) : (
            suggestions.map((item) => (
              <button
                key={item.placeId}
                type="button"
                onClick={() => handleSelectPrediction(item)}
                class="w-full text-left px-3.5 py-2.5 hover:bg-surface-container transition-colors border-b last:border-b-0 border-outline-variant/20 flex items-start justify-between gap-2"
              >
                <div class="min-w-0">
                  <div class="font-headline-sm text-[13px] font-bold text-on-surface truncate">
                    {item.mainText || item.description}
                  </div>
                  <div class="text-[11px] text-on-surface-variant truncate">
                    {item.secondaryText || item.description}
                  </div>
                </div>
                <span class="px-1.5 py-0.5 rounded bg-surface-container text-[10px] font-mono-data text-on-surface-variant uppercase flex-shrink-0">
                  {(item.types?.[0] || 'place').replace(/_/g, ' ')}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
