import React, { useEffect, useMemo, useRef } from 'react';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  HERO_SLIDES,
  MEDIA_CATALOG,
  getMediaById,
} from '../data/catalog';
import { AppSettings, HistoryRecord, MediaItem, NavTabId } from '../types/tv';
import { ContinueWatchingCard, PosterCard, ViewMoreCard } from './PosterCard';

export interface HomeRowDef {
  id: string;
  title: string;
  sourceHint: string;
  kind: 'continue' | 'poster';
  targetTab?: NavTabId;
  items: MediaItem[];
}

interface HomePageProps {
  settings: AppSettings;
  history: HistoryRecord[];
  focusedZone: string; // 'nav' | 'hero' | rowId
  focusedCol: number;
  heroIndex: number;
  onChangeHeroIndex: (idx: number) => void;
  onFocusItem: (zone: string, col: number) => void;
  onOpenDetail: (mediaId: string) => void;
  onResumeHistory: (record: HistoryRecord) => void;
  onOpenChannel: (tab: NavTabId) => void;
  onOpenCardMenu: (mediaId: string) => void;
  onRowsChange?: (rows: HomeRowDef[]) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  history,
  focusedZone,
  focusedCol,
  heroIndex,
  onChangeHeroIndex,
  onFocusItem,
  onOpenDetail,
  onResumeHistory,
  onOpenChannel,
  onOpenCardMenu,
  onRowsChange,
}) => {
  // Build active rows based on settings & Douban switch
  const rows: HomeRowDef[] = useMemo(() => {
    const list: HomeRowDef[] = [];

    if (settings.homeRows.continueWatching && history.length > 0) {
      const continueItems = history
        .map((h) => getMediaById(h.mediaId))
        .filter((m): m is MediaItem => Boolean(m));
      if (continueItems.length > 0) {
        list.push({
          id: 'row-continue',
          title: '继续观看',
          sourceHint: '本地历史 · 按确认直接续播',
          kind: 'continue',
          items: continueItems,
        });
      }
    }

    const useDouban = settings.doubanEnabled;

    if (settings.homeRows.hotMovies) {
      list.push({
        id: 'row-movies',
        title: useDouban ? '热门电影' : '最新电影',
        sourceHint: useDouban ? '豆瓣热门电影' : '如意资源 · 最新更新',
        kind: 'poster',
        targetTab: 'movie',
        items: MEDIA_CATALOG.filter((m) => m.category === 'movie'),
      });
    }

    if (settings.homeRows.hotTv) {
      list.push({
        id: 'row-tv',
        title: useDouban ? '热门剧集' : '最新剧集',
        sourceHint: useDouban ? '豆瓣热门剧集' : '如意资源 · 最新更新',
        kind: 'poster',
        targetTab: 'tv',
        items: MEDIA_CATALOG.filter((m) => m.category === 'tv'),
      });
    }

    if (settings.homeRows.hotVariety) {
      list.push({
        id: 'row-variety',
        title: useDouban ? '热门综艺' : '最新综艺',
        sourceHint: useDouban ? '豆瓣热门综艺' : '如意资源 · 最新更新',
        kind: 'poster',
        targetTab: 'variety',
        items: MEDIA_CATALOG.filter((m) => m.category === 'variety'),
      });
    }

    if (settings.homeRows.hotAnime) {
      list.push({
        id: 'row-anime',
        title: useDouban ? '热门动漫' : '最新动漫',
        sourceHint: useDouban ? '豆瓣热门动画' : '如意资源 · 最新更新',
        kind: 'poster',
        targetTab: 'anime',
        items: MEDIA_CATALOG.filter((m) => m.category === 'anime'),
      });
    }

    if (settings.homeRows.recentUpdates) {
      list.push({
        id: 'row-recent',
        title: '最新更新',
        sourceHint: '如意资源 · 近 24 小时',
        kind: 'poster',
        targetTab: 'movie',
        items: MEDIA_CATALOG.filter((m) => m.isRecent24h),
      });
    }

    return list;
  }, [settings, history]);

  useEffect(() => {
    onRowsChange?.(rows);
  }, [rows, onRowsChange]);

  // Auto-rotate hero every 8 seconds only when focus is on hero or nav
  useEffect(() => {
    if (focusedZone !== 'hero' && focusedZone !== 'nav') return;
    const timer = setInterval(() => {
      onChangeHeroIndex((heroIndex + 1) % HERO_SLIDES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [focusedZone, heroIndex, onChangeHeroIndex]);

  // Smooth vertical scroll keeping active row in upper half of screen
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (focusedZone === 'nav' || focusedZone === 'hero') {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const rowEl = rowRefs.current[focusedZone];
    if (rowEl) {
      const targetTop = Math.max(0, rowEl.offsetTop - 40);
      container.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [focusedZone]);

  const activeSlide = HERO_SLIDES[heroIndex] || HERO_SLIDES[0];
  const activeSlideMedia = getMediaById(activeSlide.mediaId);
  const isHeroFocused = focusedZone === 'hero';

  // Horizontal offset calculator per row to keep focused card in positions 2..5
  const getRowTranslateX = (row: HomeRowDef, rowId: string) => {
    if (focusedZone !== rowId) return 0;
    const step = row.kind === 'continue' ? 384 : 244; // cardWidth + 24px gap
    const visibleSlots = row.kind === 'continue' ? 4 : 7;
    const totalCount = row.items.length + (row.targetTab ? 1 : 0);
    const maxShift = Math.max(0, totalCount - visibleSlots);
    const shiftIndex = Math.min(maxShift, Math.max(0, focusedCol - 2));
    return -shiftIndex * step;
  };

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 w-full overflow-y-auto no-scrollbar px-[80px] pb-[64px]"
    >
      {/* Hero Banner — exact 480px height */}
      <section
        role="button"
        tabIndex={-1}
        data-focusable="true"
        onMouseEnter={() => onFocusItem('hero', heroIndex)}
        onClick={() => onOpenDetail(activeSlide.mediaId)}
        className={`relative mt-[12px] w-full h-[480px] rounded-[12px] overflow-hidden bg-[#1C1E24] cursor-pointer tv-transition ${
          isHeroFocused ? 'outline outline-4 outline-white' : ''
        }`}
      >
        <img
          src={activeSlide.image}
          alt={activeSlideMedia?.title || ''}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />

        {/* Measured dark left scrim for high contrast from 3m viewing distance */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,16,20,0.94) 0%, rgba(15,16,20,0.72) 44%, rgba(15,16,20,0.12) 100%)',
          }}
        />

        {/* Left text lockup */}
        <div className="absolute inset-y-0 left-0 w-[860px] px-[56px] flex flex-col justify-center">
          <div className="flex items-center text-[22px] text-[#A8ABB3]">
            <span>{activeSlide.badgeText}</span>
            {activeSlideMedia?.score && (
              <>
                <span className="mx-[12px] text-[#6B6F78]">·</span>
                <span className="text-[#00C060] font-bold tabular-nums">
                  豆瓣 {activeSlideMedia.score.toFixed(1)}
                </span>
              </>
            )}
            {activeSlideMedia?.year && (
              <>
                <span className="mx-[12px] text-[#6B6F78]">·</span>
                <span className="tabular-nums">{activeSlideMedia.year}</span>
              </>
            )}
          </div>

          <h1 className="mt-[14px] text-[48px] font-bold text-white leading-[1.15] tracking-tight">
            {activeSlideMedia?.title}
          </h1>

          <p className="mt-[16px] text-[24px] text-[#A8ABB3] leading-[1.5] max-w-[680px]">
            {activeSlide.tagline}
          </p>

          <div className="mt-[32px] flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail(activeSlide.mediaId);
              }}
              className={`h-[56px] px-[32px] rounded-[8px] flex items-center text-[24px] font-semibold cursor-pointer border-0 tv-transition ${
                isHeroFocused
                  ? 'bg-white text-[#0F1014]'
                  : 'bg-[#00C060] text-[#0F1014] hover:bg-white'
              }`}
            >
              <Play size={22} className="mr-[10px] fill-current" />
              {activeSlide.accentLabel}
            </button>
            <span className="ml-[24px] text-[20px] text-[#A8ABB3]">
              按左右键切换推荐 · 按确认查看详情
            </span>
          </div>
        </div>

        {/* Left / Right clickable carousel arrows */}
        <button
          type="button"
          aria-label="上一张推荐"
          onClick={(e) => {
            e.stopPropagation();
            onChangeHeroIndex((heroIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
          }}
          className="absolute left-[14px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full bg-[#0F1014]/65 text-white/80 hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer tv-transition"
        >
          <ChevronLeft size={26} />
        </button>

        <button
          type="button"
          aria-label="下一张推荐"
          onClick={(e) => {
            e.stopPropagation();
            onChangeHeroIndex((heroIndex + 1) % HERO_SLIDES.length);
          }}
          className="absolute right-[14px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full bg-[#0F1014]/65 text-white/80 hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer tv-transition"
        >
          <ChevronRight size={26} />
        </button>

        {/* Bottom-right 5 slide indicators */}
        <div className="absolute bottom-[28px] right-[44px] flex items-center">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`切换到第 ${idx + 1} 张推荐`}
              onClick={(e) => {
                e.stopPropagation();
                onChangeHeroIndex(idx);
              }}
              className={`h-[8px] rounded-[4px] border-0 cursor-pointer tv-transition ${
                idx > 0 ? 'ml-[10px]' : ''
              } ${
                idx === heroIndex
                  ? 'w-[36px] bg-[#00C060]'
                  : 'w-[12px] bg-white/35 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Horizontal Poster Rows */}
      <div className="mt-[40px]">
        {rows.map((row) => {
          const translateX = getRowTranslateX(row, row.id);
          return (
            <section
              key={row.id}
              ref={(el) => {
                rowRefs.current[row.id] = el;
              }}
              className="mb-[44px]"
            >
              <div className="flex items-baseline justify-between mb-[20px]">
                <div className="flex items-baseline">
                  <h2 className="text-[28px] font-bold text-white leading-none">{row.title}</h2>
                  <span className="ml-[18px] text-[20px] text-[#6B6F78]">{row.sourceHint}</span>
                </div>
                {row.targetTab && (
                  <button
                    type="button"
                    onClick={() => onOpenChannel(row.targetTab!)}
                    className="text-[20px] text-[#A8ABB3] hover:text-white bg-transparent border-0 cursor-pointer"
                  >
                    进入频道 →
                  </button>
                )}
              </div>

              <div className="overflow-visible">
                <div
                  className="flex items-start tv-transition"
                  style={{ transform: `translateX(${translateX}px)` }}
                >
                  {row.kind === 'continue'
                    ? history.map((record, idx) => {
                        const media = getMediaById(record.mediaId);
                        if (!media) return null;
                        return (
                          <div key={record.mediaId} className={idx > 0 ? 'ml-[24px]' : ''}>
                            <ContinueWatchingCard
                              item={media}
                              record={record}
                              isFocused={focusedZone === row.id && focusedCol === idx}
                              onFocus={() => onFocusItem(row.id, idx)}
                              onClick={() => onResumeHistory(record)}
                              onContextMenu={() => onOpenCardMenu(media.id)}
                            />
                          </div>
                        );
                      })
                    : row.items.map((item, idx) => (
                        <div key={item.id} className={idx > 0 ? 'ml-[24px]' : ''}>
                          <PosterCard
                            item={item}
                            isFocused={focusedZone === row.id && focusedCol === idx}
                            onFocus={() => onFocusItem(row.id, idx)}
                            onClick={() => onOpenDetail(item.id)}
                            onContextMenu={() => onOpenCardMenu(item.id)}
                          />
                        </div>
                      ))}

                  {row.targetTab && (
                    <div className="ml-[24px]">
                      <ViewMoreCard
                        label={row.title}
                        isFocused={focusedZone === row.id && focusedCol === row.items.length}
                        onFocus={() => onFocusItem(row.id, row.items.length)}
                        onClick={() => onOpenChannel(row.targetTab!)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
