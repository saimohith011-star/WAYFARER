import React from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const PhotoDetailModal = () => {
  const { selectedPhoto, setSelectedPhoto, toggleLikePhoto } = useConvoy();

  if (!selectedPhoto) return null;

  return (
    <div class="fixed inset-0 bg-inverse-surface/85 backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-8 animate-fadeIn">
      <div class="relative max-w-4xl w-full bg-surface-container-lowest rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row">
        
        {/* Photo Viewport */}
        <div class="relative w-full md:w-3/5 bg-black flex items-center justify-center aspect-[4/3] md:aspect-auto">
          <img
            src={selectedPhoto.url}
            alt={selectedPhoto.location}
            class="max-h-[75vh] w-full object-contain"
          />
          <button
            onClick={() => setSelectedPhoto(null)}
            class="absolute top-3 left-3 md:hidden w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"
          >
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Telemetry Sidebar */}
        <div class="w-full md:w-2/5 p-6 flex flex-col justify-between bg-surface-container-lowest">
          <div>
            <div class="hidden md:flex justify-end mb-2">
              <button
                onClick={() => setSelectedPhoto(null)}
                class="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              >
                <span class="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            <div class="flex items-center gap-space-sm mb-4">
              <div class="w-10 h-10 rounded-full bg-primary text-on-primary font-bold flex items-center justify-center text-label-md">
                {selectedPhoto.authorInitial || 'R'}
              </div>
              <div class="flex flex-col">
                <span class="font-headline-sm text-headline-sm font-bold text-on-surface">
                  {selectedPhoto.author}
                </span>
                <span class="font-mono-data text-[12px] text-on-surface-variant">
                  {selectedPhoto.time} · {selectedPhoto.location}
                </span>
              </div>
            </div>

            {/* Telemetry Badges */}
            <div class="grid grid-cols-2 gap-2 my-4">
              <div class="p-2 rounded-lg bg-surface-container-low flex flex-col">
                <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Altitude</span>
                <span class="font-mono-data font-bold text-primary text-[14px]">
                  {selectedPhoto.altitude || '2,450m'}
                </span>
              </div>
              <div class="p-2 rounded-lg bg-surface-container-low flex flex-col">
                <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Convoy Speed</span>
                <span class="font-mono-data font-bold text-secondary text-[14px]">
                  {selectedPhoto.speed || '58 km/h'}
                </span>
              </div>
              <div class="p-2 rounded-lg bg-surface-container-low flex flex-col">
                <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Ambient Temp</span>
                <span class="font-mono-data font-bold text-on-surface text-[14px]">
                  {selectedPhoto.temperature || '14°C'}
                </span>
              </div>
              <div class="p-2 rounded-lg bg-surface-container-low flex flex-col">
                <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Cloud Sync</span>
                <span class="font-mono-data font-bold text-primary text-[14px] flex items-center gap-1">
                  <span class="material-symbols-outlined text-[14px]">cloud_done</span>
                  Cloudinary HD
                </span>
              </div>
            </div>

            {/* Tags */}
            <div class="flex flex-wrap gap-1.5 mt-2">
              {selectedPhoto.tags?.map((tag, idx) => (
                <span
                  key={idx}
                  class="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-[11px]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Action Row */}
          <div class="pt-4 border-t border-outline-variant/30 flex items-center justify-between">
            <button
              onClick={() => toggleLikePhoto(selectedPhoto.id)}
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary font-semibold text-label-md transition-colors"
            >
              <span class="material-symbols-outlined text-[18px]">favorite</span>
              <span>{selectedPhoto.likesCount || 0} Likes</span>
            </button>

            <a
              href={selectedPhoto.url}
              target="_blank"
              rel="noreferrer"
              download="convoy_photo.jpg"
              class="flex items-center gap-1 text-on-surface-variant hover:text-primary text-label-sm font-semibold transition-colors"
            >
              <span class="material-symbols-outlined text-[16px]">download</span>
              <span>Download Full Res</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
