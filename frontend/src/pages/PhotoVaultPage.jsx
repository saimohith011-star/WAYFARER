import React, { useState, useRef } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const PhotoVaultPage = () => {
  const { photos, uploadPhoto, setSelectedPhoto, toggleLikePhoto, showNotification } = useConvoy();
  const [filter, setFilter] = useState('All');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', files[0]);
      formData.append('location', 'Mammoth Lakes Roadside');
      formData.append('altitude', '2,480m MSL');
      formData.append('speed', '61 km/h');
      formData.append('tags', 'Tioga Summit');

      await uploadPhoto(formData);
    } catch (err) {
      // error handled in context
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSimulateCameraSnap = async () => {
    setIsUploading(true);
    try {
      // Create quick roadside capture snapshot
      await uploadPhoto({
        imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&q=80',
        location: 'Yosemite Alpine Vista Roadside',
        altitude: '2,920m',
        speed: '59 km/h',
        tags: ['Tioga Summit', 'Roadside Snapshot'],
      });
    } catch (e) {
      // handled
    } finally {
      setIsUploading(false);
    }
  };

  const filteredPhotos =
    filter === 'All'
      ? photos
      : photos.filter((p) => p.tags && p.tags.some((t) => t.toLowerCase().includes(filter.toLowerCase())));

  return (
    <div class="flex flex-col w-full max-w-[1440px] mx-auto px-4 md:px-gutter-lg py-space-md space-y-space-md pb-24">
      
      {/* Hidden File Input for Cloudinary Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        class="hidden"
      />

      {/* Status Bar */}
      <div class="flex items-center justify-between bg-surface-container-low px-space-md py-3 rounded-2xl shadow-sm border border-outline-variant/30">
        <div class="flex items-center gap-space-xs min-w-0">
          <span class="w-2.5 h-2.5 rounded-full bg-primary animate-pulse flex-shrink-0"></span>
          <span class="font-label-md text-label-md text-on-surface font-semibold truncate">
            Day 3 Tagged • {photos.length} photos uploaded
          </span>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0 text-on-surface-variant font-label-sm text-label-sm">
          <span class="material-symbols-outlined text-[18px] text-tertiary">group</span>
          <span>8 riders sync</span>
        </div>
      </div>

      <div class="flex items-center justify-between px-space-sm py-2 bg-surface-container-lowest rounded-xl shadow-xs border border-outline-variant/20">
        <div class="flex items-center gap-1.5 text-primary">
          <span class="material-symbols-outlined text-[18px]">satellite_alt</span>
          <span class="font-label-sm text-label-sm font-semibold">
            Synced via Starlink uplink &amp; Cloudinary CDN
          </span>
        </div>
        <span class="font-mono-data text-mono-data text-on-surface-variant bg-surface-container px-2.5 py-0.5 rounded-full text-[12px]">
          48.2 MB/s
        </span>
      </div>

      {/* Roadside Upload Banner */}
      <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-tertiary text-on-primary p-6 md:p-space-lg shadow-lg">
        <div class="absolute -right-8 -bottom-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

        <div class="flex items-center justify-between">
          <div class="flex items-center gap-space-xs bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-on-primary text-label-sm font-semibold">
            <span class="material-symbols-outlined text-[16px]">location_on</span>
            <span>Mammoth Lakes (2,300m MSL)</span>
          </div>
          <span class="material-symbols-outlined text-primary-fixed text-[24px]">add_a_photo</span>
        </div>

        <div class="mt-space-md flex flex-col gap-1">
          <h2 class="font-headline-xl text-headline-xl font-bold tracking-tight text-white">
            Drop Media · Roadside
          </h2>
          <span class="font-body-sm text-body-sm text-primary-fixed-dim">
            Auto-stamped with altitude, GPS, and convoy telemetry via Cloudinary
          </span>
        </div>

        <div class="mt-space-lg grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
          <button
            onClick={handleSimulateCameraSnap}
            disabled={isUploading}
            class="h-12 bg-white text-on-surface rounded-xl font-label-md text-label-md font-bold flex items-center justify-center gap-2 shadow-sm hover:bg-surface-container transition-all active:scale-95"
          >
            <span class="material-symbols-outlined text-primary text-[22px]">photo_camera</span>
            <span>{isUploading ? 'Uploading...' : 'Quick Roadside Capture'}</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            class="h-12 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white rounded-xl font-label-md text-label-md font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <span class="material-symbols-outlined text-[22px]">upload_file</span>
            <span>From Gallery (Cloudinary)</span>
          </button>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div class="flex gap-space-xs overflow-x-auto pb-1 no-scrollbar">
        {[
          { label: 'All Photos', tag: 'All', icon: 'photo_library' },
          { label: 'Tioga Summit', tag: 'Tioga Summit', icon: 'terrain' },
          { label: 'Donohue Pass', tag: 'Donohue Pass', icon: 'landscape' },
          { label: 'Camp Base', tag: 'Camp Base', icon: 'cabin' },
          { label: 'Rider Marcus', tag: 'Rider Marcus', icon: 'sports_motorsports' },
        ].map((item) => (
          <button
            key={item.tag}
            onClick={() => setFilter(item.tag)}
            class={`flex-shrink-0 px-4 py-2 rounded-full font-label-md text-label-md font-semibold flex items-center gap-1.5 transition-colors shadow-xs ${
              filter === item.tag
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span class="material-symbols-outlined text-[16px]">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Photo Grid */}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-md">
        {filteredPhotos.map((photo) => (
          <div
            key={photo.id}
            class="relative rounded-2xl overflow-hidden bg-surface-container-lowest shadow-sm flex flex-col group border border-outline-variant/30 hover:border-primary/40 transition-all hover:shadow-md"
          >
            <div class="relative w-full aspect-[4/3] bg-surface-container overflow-hidden">
              <img
                src={photo.url}
                alt={photo.location}
                onClick={() => setSelectedPhoto(photo)}
                class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none"></div>

              {/* Altitude Pill */}
              <div class="absolute top-3 left-3 flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-white font-mono-data text-[11px] font-bold">
                <span class="material-symbols-outlined text-[14px] text-primary-fixed">altitude</span>
                <span>{photo.altitude || '2,890m'}</span>
              </div>

              {/* Like Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLikePhoto(photo.id);
                }}
                class="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white active:scale-125 transition-transform hover:bg-black/80"
              >
                <span class="material-symbols-outlined text-[18px]">favorite</span>
              </button>

              {/* Bottom Card Metadata */}
              <div class="absolute bottom-3 left-3 right-3 flex flex-col text-white">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-1.5">
                    <span class="w-6 h-6 rounded-full bg-primary text-on-primary font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                      {photo.authorInitial || 'ER'}
                    </span>
                    <span class="font-headline-sm text-label-md font-bold truncate">{photo.author}</span>
                  </div>
                  <span class="text-[12px] font-mono-data font-semibold text-primary-fixed flex items-center gap-1">
                    <span class="material-symbols-outlined text-[14px]">speed</span>
                    {photo.speed || '62 km/h'}
                  </span>
                </div>

                <div class="flex items-center justify-between text-white/80 font-mono-data text-[11px] mt-1">
                  <span class="truncate">{photo.time} · {photo.location}</span>
                  <span class="material-symbols-outlined text-[15px] text-primary-fixed">cloud_done</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
