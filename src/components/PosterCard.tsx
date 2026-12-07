import React from 'react';
import { ChevronRight } from 'lucide-react';
import { HistoryRecord, MediaItem } from '../types/tv';
import { formatTime } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';

interface PosterCardProps {
  item: MediaItem;
  isFocused: boolean;
  onFocus: () => void;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  subtitleOverride?: string;
}

export const PosterCard: React.FC<PosterCardProps> = ({
  item,
  isFocused,
  onFocus,
  onClick,
  onContextMenu,
  subtitleOverride,
}) => {
  const isLongTitle = item.title.length > 9;

  return (
    <div
      role="button"
      tabIndex={-1}
      data-focusable="true"
      onMouseEnter={onFocus}
      onClick={onClick}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.preventDefault();
          onContextMenu(e);
        }
      }}
      className="w-[220px] shrink-0 cursor-pointer select-none group"
    >
      <div
        className={`relative w-[220px] h-[330px] rounded-[12px] overflow-hidden bg-[#1C1E24] tv-transition ${
          isFocused ? 'tv-card-focus' : ''
        }`}
      >
        <PosterArtwork item={item} variant="portrait" />

        {/* Top-right Douban score (Green) */}
        {item.score !== undefined && (
          <div className="absolute top-[10px] right-[10px] px-[10px] py-[3px] rounded-[6px] bg-[#0F1014]/85 text-[#00C060] text-[20px] font-bold leading-tight tabular-nums">
            {item.score.toFixed(1)}
          </div>
        )}

        {/* Bottom-left remarks */}
        {item.remarks && (
          <div className="absolute bottom-[10px] left-[10px] max-w-[196px] px-[10px] py-[4px] rounded-[6px] bg-[#0F1014]/80 text-white text-[20px] leading-tight truncate">
            {item.remarks}
          </div>
        )}
      </div>

      {/* Title below card */}
      <div className="mt-[14px] w-[220px] overflow-hidden">
        <div
          className={`text-[24px] leading-[1.3] tv-transition ${
            isFocused ? 'text-white font-semibold' : 'text-[#A8ABB3] font-normal'
          }`}
        >
          {isFocused && isLongTitle ? (
            <span className="tv-title-marquee">{item.title}</span>
          ) : (
            <span className="block truncate">{item.title}</span>
          )}
        </div>
        {subtitleOverride && (
          <div className="mt-[2px] text-[20px] text-[#6B6F78] truncate">{subtitleOverride}</div>
        )}
      </div>
    </div>
  );
};

interface ContinueCardProps {
  item: MediaItem;
  record: HistoryRecord;
  isFocused: boolean;
  onFocus: () => void;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}

export const ContinueWatchingCard: React.FC<ContinueCardProps> = ({
  item,
  record,
  isFocused,
  onFocus,
  onClick,
  onContextMenu,
}) => {
  const pct = Math.min(100, Math.max(4, Math.round((record.positionSec / Math.max(1, record.durationSec)) * 100)));

  return (
    <div
      role="button"
      tabIndex={-1}
      data-focusable="true"
      onMouseEnter={onFocus}
      onClick={onClick}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.preventDefault();
          onContextMenu(e);
        }
      }}
      className="w-[360px] shrink-0 cursor-pointer select-none"
    >
      <div
        className={`relative w-[360px] h-[202px] rounded-[12px] overflow-hidden bg-[#1C1E24] tv-transition ${
          isFocused ? 'tv-card-focus' : ''
        }`}
      >
        <PosterArtwork item={item} variant="landscape" />

        {/* Bottom-left episode & position */}
        <div className="absolute bottom-[16px] left-[14px] right-[14px] flex items-center justify-between">
          <span className="px-[10px] py-[4px] rounded-[6px] bg-[#0F1014]/82 text-white text-[20px] leading-tight">
            {record.episodeLabel} · 看到 {formatTime(record.positionSec)}
          </span>
          <span className="px-[8px] py-[4px] rounded-[6px] bg-[#0F1014]/82 text-[#00C060] text-[20px] font-semibold tabular-nums">
            {pct}%
          </span>
        </div>

        {/* Bottom progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[6px] bg-white/20">
          <div className="h-full bg-[#00C060]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div
        className={`mt-[14px] text-[24px] leading-[1.3] truncate tv-transition ${
          isFocused ? 'text-white font-semibold' : 'text-[#A8ABB3] font-normal'
        }`}
      >
        {item.title}
      </div>
    </div>
  );
};

interface ViewMoreCardProps {
  label: string;
  isFocused: boolean;
  onFocus: () => void;
  onClick: () => void;
}

export const ViewMoreCard: React.FC<ViewMoreCardProps> = ({
  label,
  isFocused,
  onFocus,
  onClick,
}) => {
  return (
    <div
      role="button"
      tabIndex={-1}
      data-focusable="true"
      onMouseEnter={onFocus}
      onClick={onClick}
      className="w-[220px] shrink-0 cursor-pointer select-none"
    >
      <div
        className={`w-[220px] h-[330px] rounded-[12px] bg-[#1C1E24] flex flex-col items-center justify-center tv-transition ${
          isFocused ? 'tv-card-focus bg-[#262932]' : ''
        }`}
      >
        <div
          className={`w-[64px] h-[64px] rounded-full flex items-center justify-center tv-transition ${
            isFocused ? 'bg-white text-[#0F1014]' : 'bg-white/10 text-white'
          }`}
        >
          <ChevronRight size={34} />
        </div>
        <div className="mt-[20px] text-[24px] font-semibold text-white">查看更多</div>
        <div className="mt-[6px] text-[20px] text-[#A8ABB3]">{label}</div>
      </div>
      <div className="mt-[14px] text-[24px] text-transparent select-none">更多</div>
    </div>
  );
};
