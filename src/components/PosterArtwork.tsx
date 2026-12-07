import React, { useState } from 'react';
import { MediaItem } from '../types/tv';

interface PosterArtworkProps {
  item: MediaItem;
  variant?: 'portrait' | 'landscape' | 'backdrop';
  className?: string;
}

function MotifSvg({ motif, tint }: { motif: MediaItem['posterTheme']['motif']; tint: string }) {
  switch (motif) {
    case 'orbit':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <circle cx="155" cy="115" r="78" stroke={tint} strokeWidth="1.5" strokeOpacity="0.6" />
          <ellipse cx="120" cy="145" rx="130" ry="34" transform="rotate(-22 120 145)" stroke={tint} strokeWidth="1.2" strokeOpacity="0.45" />
          <circle cx="155" cy="115" r="34" fill={tint} fillOpacity="0.16" />
          <circle cx="66" cy="84" r="3" fill="#FFFFFF" fillOpacity="0.55" />
          <circle cx="182" cy="54" r="2" fill="#FFFFFF" fillOpacity="0.45" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <path d="M32 330V140C32 90 68 58 110 58C152 58 188 90 188 140V330" stroke={tint} strokeWidth="1.6" strokeOpacity="0.55" />
          <path d="M56 330V152C56 114 80 88 110 88C140 88 164 114 164 152V330" stroke={tint} strokeWidth="1" strokeOpacity="0.35" />
          <line x1="20" y1="220" x2="200" y2="220" stroke={tint} strokeWidth="1" strokeOpacity="0.3" />
          <circle cx="110" cy="126" r="18" fill={tint} fillOpacity="0.18" />
        </svg>
      );
    case 'noir':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <line x1="0" y1="70" x2="220" y2="170" stroke={tint} strokeWidth="1.5" strokeOpacity="0.45" />
          <line x1="0" y1="115" x2="220" y2="215" stroke={tint} strokeWidth="1" strokeOpacity="0.28" />
          <line x1="0" y1="160" x2="220" y2="260" stroke={tint} strokeWidth="1" strokeOpacity="0.2" />
          <rect x="132" y="54" width="54" height="140" fill={tint} fillOpacity="0.12" />
        </svg>
      );
    case 'peaks':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <path d="M-10 250L68 130L130 220L178 156L235 250V330H-10Z" fill={tint} fillOpacity="0.16" />
          <path d="M-10 278L88 175L156 244L235 190V330H-10Z" stroke={tint} strokeWidth="1.4" strokeOpacity="0.5" />
          <circle cx="152" cy="88" r="24" fill={tint} fillOpacity="0.22" />
        </svg>
      );
    case 'court':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <rect x="26" y="42" width="168" height="236" rx="4" stroke={tint} strokeWidth="1.4" strokeOpacity="0.5" />
          <line x1="26" y1="160" x2="194" y2="160" stroke={tint} strokeWidth="1.2" strokeOpacity="0.45" />
          <circle cx="110" cy="160" r="34" stroke={tint} strokeWidth="1.4" strokeOpacity="0.55" />
          <circle cx="110" cy="160" r="4" fill={tint} fillOpacity="0.6" />
        </svg>
      );
    case 'stage':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <path d="M40 0L110 210L180 0" fill={tint} fillOpacity="0.14" />
          <path d="M0 0L85 230L120 0" fill={tint} fillOpacity="0.08" />
          <ellipse cx="110" cy="222" rx="76" ry="18" stroke={tint} strokeWidth="1.4" strokeOpacity="0.55" />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-35" fill="none">
          <path d="M0 155C48 110 92 200 144 155C176 128 198 135 220 150" stroke={tint} strokeWidth="1.8" strokeOpacity="0.55" />
          <path d="M0 185C54 140 96 230 148 185C180 158 202 165 220 180" stroke={tint} strokeWidth="1.2" strokeOpacity="0.35" />
          <path d="M0 215C60 170 102 260 154 215C186 188 206 195 220 210" stroke={tint} strokeWidth="1" strokeOpacity="0.22" />
        </svg>
      );
    case 'grid':
    default:
      return (
        <svg viewBox="0 0 220 330" className="w-full h-full opacity-30" fill="none">
          <line x1="74" y1="0" x2="74" y2="330" stroke={tint} strokeWidth="1" strokeOpacity="0.4" />
          <line x1="148" y1="0" x2="148" y2="330" stroke={tint} strokeWidth="1" strokeOpacity="0.4" />
          <line x1="0" y1="110" x2="220" y2="110" stroke={tint} strokeWidth="1" strokeOpacity="0.4" />
          <line x1="0" y1="220" x2="220" y2="220" stroke={tint} strokeWidth="1" strokeOpacity="0.4" />
          <rect x="74" y="110" width="74" height="110" fill={tint} fillOpacity="0.14" />
        </svg>
      );
  }
}

export const PosterArtwork: React.FC<PosterArtworkProps> = ({
  item,
  variant = 'portrait',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = variant === 'backdrop' ? (item.backdropImage || item.image) : item.image;

  if (src && !imgFailed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#1C1E24] ${className}`}>
        <img
          src={src}
          alt={item.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
          style={{ objectPosition: item.imagePosition || 'center center' }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              variant === 'backdrop'
                ? 'linear-gradient(90deg, rgba(15,16,20,0.96) 0%, rgba(15,16,20,0.84) 48%, rgba(15,16,20,0.52) 100%)'
                : 'linear-gradient(180deg, rgba(15,16,20,0.12) 0%, rgba(15,16,20,0.02) 48%, rgba(15,16,20,0.78) 100%)',
          }}
        />
      </div>
    );
  }

  const { bgFrom, bgVia, bgTo, accentTint, motif, subtitle } = item.posterTheme;

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(155deg, ${bgFrom} 0%, ${bgVia} 52%, ${bgTo} 100%)`,
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <MotifSvg motif={motif} tint={accentTint} />
      </div>

      {variant !== 'backdrop' && (
        <div className="relative z-10 w-full h-full flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] tracking-[0.14em] text-white/55 font-medium tabular-nums">
              {item.year}
            </span>
          </div>

          <div className={variant === 'landscape' ? 'my-auto pr-8' : 'my-auto'}>
            <div
              className="w-7 h-[2px] mb-3"
              style={{ backgroundColor: accentTint, opacity: 0.85 }}
            />
            <div
              className={`font-bold text-white/95 leading-[1.2] tracking-tight ${
                variant === 'landscape' ? 'text-[26px]' : 'text-[24px]'
              }`}
            >
              {item.title}
            </div>
            <div className="mt-2 text-[13px] tracking-[0.08em] text-white/50 truncate">
              {subtitle}
            </div>
          </div>

          <div className="h-6" />
        </div>
      )}

      {variant === 'backdrop' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,16,20,0.95) 0%, rgba(15,16,20,0.78) 55%, rgba(15,16,20,0.48) 100%)',
          }}
        />
      )}
    </div>
  );
};
