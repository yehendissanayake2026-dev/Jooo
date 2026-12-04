import { useState } from 'react';
import { SCENE_BACKDROPS } from '@/src/data/cultivation';
import { SceneBackdropKey } from '@/src/types/game';

interface SceneArtworkProps {
  backdrop: SceneBackdropKey;
  className?: string;
  children?: React.ReactNode;
}

export function SceneArtwork({ backdrop, className = '', children }: SceneArtworkProps) {
  const [imgError, setImgError] = useState(false);
  const asset = SCENE_BACKDROPS[backdrop] || SCENE_BACKDROPS.title_cliff;

  return (
    <div className={`relative overflow-hidden bg-[#11161F] ${className}`}>
      {!imgError ? (
        <img
          src={asset.src}
          alt={asset.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center transition-opacity duration-300"
        />
      ) : (
        <div
          aria-label={asset.alt}
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#131A24] via-[#0B0E13] to-[#1A2421]"
        >
          <svg
            viewBox="0 0 120 120"
            className="h-16 w-16 text-[#2EB88A]/40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="60" cy="60" r="42" />
            <path d="M38 72 L58 38 L78 68 L90 54" />
          </svg>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E13] via-[#0B0E13]/40 to-transparent" />
      {children}
    </div>
  );
}
