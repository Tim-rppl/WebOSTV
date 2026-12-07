import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  HERO_SLIDES,
  INITIAL_FAVORITES,
  INITIAL_HISTORY,
  INITIAL_SEARCH_HISTORY,
  NAV_TABS,
  getMediaById,
} from './data/catalog';
import {
  AppSettings,
  DialogState,
  HistoryRecord,
  MediaCategory,
  NavTabId,
  PageRoute,
  SkipConfig,
} from './types/tv';
import { TopNav } from './components/TopNav';
import { HomePage, HomeRowDef } from './components/HomePage';
import { ChannelPage } from './components/ChannelPage';
import { SearchPage } from './components/SearchPage';
import { DetailPage } from './components/DetailPage';
import { PlayerPage } from './components/PlayerPage';
import { HistoryPage } from './components/HistoryPage';
import { SettingsPage } from './components/SettingsPage';
import { DialogOverlay, VirtualRemoteWidget } from './components/DialogsAndRemote';

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in demo mode
  }
}

export default function App() {
  // Uniform 1920x1080 TV canvas scaling to fit any desktop/laptop viewport crisply
  const [scale, setScale] = useState(() =>
    Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
  );

  useEffect(() => {
    const onResize = () => {
      setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persisted Demo State
  const [settings, setSettings] = useState<AppSettings>(() =>
    safeLoad('tv.demo.settings.v1', DEFAULT_SETTINGS)
  );
  const [history, setHistory] = useState<HistoryRecord[]>(() =>
    safeLoad('tv.demo.history.v1', INITIAL_HISTORY)
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    safeLoad('tv.demo.favorites.v1', INITIAL_FAVORITES)
  );
  const [searchHistory, setSearchHistory] = useState<string[]>(() =>
    safeLoad('tv.demo.searchHistory.v1', INITIAL_SEARCH_HISTORY)
  );
  const [skipMap, setSkipMap] = useState<Record<string, SkipConfig>>(() =>
    safeLoad('tv.demo.skip.v1', {})
  );

  useEffect(() => safeSave('tv.demo.settings.v1', settings), [settings]);
  useEffect(() => safeSave('tv.demo.history.v1', history), [history]);
  useEffect(() => safeSave('tv.demo.favorites.v1', favorites), [favorites]);
  useEffect(() => safeSave('tv.demo.searchHistory.v1', searchHistory), [searchHistory]);
  useEffect(() => safeSave('tv.demo.skip.v1', skipMap), [skipMap]);

  // Page Stack Navigation (Default: Home tab)
  const [routeStack, setRouteStack] = useState<PageRoute[]>([
    { type: 'tab', tab: 'home' },
  ]);
  const currentRoute = routeStack[routeStack.length - 1];

  // Focus State
  const [focusedZone, setFocusedZone] = useState<string>('hero');
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [focusedNavIndex, setFocusedNavIndex] = useState<number>(1); // 'home' is index 1
  const [heroIndex, setHeroIndex] = useState<number>(0);
  const homeRowsRef = useRef<HomeRowDef[]>([]);
  const lastRowColRef = useRef<Record<string, number>>({});

  // Dialog & Toast
  const [dialog, setDialog] = useState<DialogState>({ type: 'none' });
  const [toastMsg, setToastMsg] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 2600);
  }, []);

  // Navigation Helpers
  const switchTopTab = useCallback((tab: NavTabId, navIdx?: number) => {
    const idx = navIdx ?? NAV_TABS.findIndex((t) => t.id === tab);
    setRouteStack([{ type: 'tab', tab }]);
    setFocusedNavIndex(idx >= 0 ? idx : 1);
    if (tab === 'home') {
      setFocusedZone('hero');
      setFocusedIndex(0);
    } else if (tab === 'search') {
      setFocusedZone('keypad');
      setFocusedIndex(0);
    } else if (tab === 'history') {
      setFocusedZone('subtabs');
      setFocusedIndex(0);
    } else if (tab === 'settings') {
      setFocusedZone('nav');
      setFocusedIndex(idx >= 0 ? idx : 9);
    } else {
      setFocusedZone('filter-0');
      setFocusedIndex(0);
    }
  }, []);

  const openDetail = useCallback((mediaId: string) => {
    setRouteStack((stack) => [...stack, { type: 'detail', mediaId }]);
    setFocusedZone('actions');
    setFocusedIndex(0);
  }, []);

  const openPlayer = useCallback(
    (mediaId: string, episodeIndex: number, lineId?: string, startSec?: number) => {
      setRouteStack((stack) => [
        ...stack,
        { type: 'player', mediaId, episodeIndex, lineId, startSec },
      ]);
    },
    []
  );

  const popRoute = useCallback(() => {
    setRouteStack((stack) => {
      if (stack.length <= 1) return stack;
      return stack.slice(0, -1);
    });
    setFocusedZone('actions');
    setFocusedIndex(0);
  }, []);

  const handleSaveProgress = useCallback(
    (
      mediaId: string,
      episodeIndex: number,
      episodeLabel: string,
      lineId: string,
      positionSec: number,
      durationSec: number
    ) => {
      setHistory((prev) => {
        const filtered = prev.filter((r) => r.mediaId !== mediaId);
        const next: HistoryRecord = {
          mediaId,
          episodeIndex,
          episodeLabel,
          lineId,
          positionSec,
          durationSec,
          updatedAt: Date.now(),
        };
        return [next, ...filtered].slice(0, 200);
      });
    },
    []
  );

  const toggleFavorite = useCallback(
    (mediaId: string) => {
      const media = getMediaById(mediaId);
      setFavorites((prev) => {
        if (prev.includes(mediaId)) {
          showToast(`已取消收藏《${media?.title || ''}》`);
          return prev.filter((id) => id !== mediaId);
        }
        showToast(`已加入我的收藏《${media?.title || ''}》`);
        return [mediaId, ...prev].slice(0, 500);
      });
    },
    [showToast]
  );

  const addSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchHistory((prev) => [clean, ...prev.filter((t) => t !== clean)].slice(0, 12));
  }, []);

  // Keyboard & Virtual Remote Navigation Dispatch
  const handleRemoteKey = useCallback(
    (key: string) => {
      // If modal dialog is open, Escape closes it
      if (dialog.type !== 'none') {
        if (key === 'Escape' || key === 'Backspace') {
          setDialog({ type: 'none' });
        }
        return;
      }

      // Player handles its own remote keys
      if (currentRoute.type === 'player') {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }));
        return;
      }

      // Detail Page navigation
      if (currentRoute.type === 'detail') {
        const item = getMediaById(currentRoute.mediaId);
        if (!item) return;

        if (key === 'Escape' || key === 'Backspace') {
          popRoute();
          return;
        }

        const totalEps = item.lines[0]?.episodes.length || 1;
        if (focusedZone === 'actions') {
          if (key === 'ArrowRight') setFocusedIndex((i) => Math.min(2, i + 1));
          else if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowDown') {
            setFocusedZone('lines');
            setFocusedIndex(0);
          } else if (key === 'Enter') {
            if (focusedIndex === 0) {
              const rec = history.find((h) => h.mediaId === item.id);
              openPlayer(
                item.id,
                rec?.episodeIndex || 1,
                rec?.lineId || item.lines[0]?.id,
                rec?.positionSec || 0
              );
            } else if (focusedIndex === 1) {
              toggleFavorite(item.id);
            } else if (focusedIndex === 2) {
              setDialog({ type: 'versionMatch', mediaId: item.id });
            }
          }
        } else if (focusedZone === 'lines') {
          if (key === 'ArrowRight') setFocusedIndex((i) => Math.min(item.lines.length, i + 1));
          else if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowUp') {
            setFocusedZone('actions');
            setFocusedIndex(0);
          } else if (key === 'ArrowDown') {
            setFocusedZone('episodes');
            setFocusedIndex(0);
          }
        } else if (focusedZone === 'episodes') {
          if (key === 'ArrowRight') setFocusedIndex((i) => Math.min(totalEps - 1, i + 1));
          else if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowDown') setFocusedIndex((i) => Math.min(totalEps - 1, i + 10));
          else if (key === 'ArrowUp') {
            if (focusedIndex >= 10) setFocusedIndex((i) => i - 10);
            else {
              setFocusedZone('lines');
              setFocusedIndex(0);
            }
          } else if (key === 'Enter') {
            openPlayer(item.id, focusedIndex + 1, item.lines[0]?.id, 0);
          }
        }
        return;
      }

      // Top-level Tab Pages
      const activeTab = currentRoute.tab;

      // Global Escape behavior on tab pages
      if (key === 'Escape' || key === 'Backspace') {
        if (focusedZone === 'nav') {
          setDialog({ type: 'exit' });
        } else {
          setFocusedZone('nav');
          const curIdx = NAV_TABS.findIndex((t) => t.id === activeTab);
          setFocusedNavIndex(curIdx >= 0 ? curIdx : 1);
        }
        return;
      }

      // Top Navigation Bar Focus
      if (focusedZone === 'nav') {
        if (key === 'ArrowLeft') {
          const next = Math.max(0, focusedNavIndex - 1);
          setFocusedNavIndex(next);
          setRouteStack([{ type: 'tab', tab: NAV_TABS[next].id }]);
        } else if (key === 'ArrowRight') {
          const next = Math.min(NAV_TABS.length - 1, focusedNavIndex + 1);
          setFocusedNavIndex(next);
          setRouteStack([{ type: 'tab', tab: NAV_TABS[next].id }]);
        } else if (key === 'Enter' || key === 'ArrowDown') {
          const targetTab = NAV_TABS[focusedNavIndex].id;
          switchTopTab(targetTab, focusedNavIndex);
        }
        return;
      }

      // HOME PAGE D-Pad Navigation with Zone Memory
      if (activeTab === 'home') {
        const rows = homeRowsRef.current;

        if (focusedZone === 'hero') {
          if (key === 'ArrowLeft') {
            setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
          } else if (key === 'ArrowRight') {
            setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
          } else if (key === 'ArrowUp') {
            setFocusedZone('nav');
            setFocusedNavIndex(1);
          } else if (key === 'ArrowDown' && rows.length > 0) {
            const firstRow = rows[0];
            setFocusedZone(firstRow.id);
            setFocusedIndex(lastRowColRef.current[firstRow.id] || 0);
          } else if (key === 'Enter') {
            const slide = HERO_SLIDES[heroIndex] || HERO_SLIDES[0];
            openDetail(slide.mediaId);
          }
          return;
        }

        const rIdx = rows.findIndex((r) => r.id === focusedZone);
        if (rIdx >= 0) {
          const row = rows[rIdx];
          const maxCol = row.items.length + (row.targetTab ? 1 : 0) - 1;

          if (key === 'ArrowLeft') {
            const next = Math.max(0, focusedIndex - 1);
            setFocusedIndex(next);
            lastRowColRef.current[row.id] = next;
          } else if (key === 'ArrowRight') {
            const next = Math.min(maxCol, focusedIndex + 1);
            setFocusedIndex(next);
            lastRowColRef.current[row.id] = next;
          } else if (key === 'ArrowUp') {
            lastRowColRef.current[row.id] = focusedIndex;
            if (rIdx === 0) {
              setFocusedZone('hero');
              setFocusedIndex(heroIndex);
            } else {
              const prevRow = rows[rIdx - 1];
              setFocusedZone(prevRow.id);
              const saved = lastRowColRef.current[prevRow.id] ?? Math.min(focusedIndex, prevRow.items.length - 1);
              setFocusedIndex(Math.max(0, saved));
            }
          } else if (key === 'ArrowDown') {
            lastRowColRef.current[row.id] = focusedIndex;
            if (rIdx < rows.length - 1) {
              const nextRow = rows[rIdx + 1];
              setFocusedZone(nextRow.id);
              const saved = lastRowColRef.current[nextRow.id] ?? Math.min(focusedIndex, nextRow.items.length - 1);
              setFocusedIndex(Math.max(0, saved));
            }
          } else if (key === 'Enter') {
            if (row.targetTab && focusedIndex === row.items.length) {
              switchTopTab(row.targetTab);
            } else if (row.kind === 'continue') {
              const rec = history[focusedIndex];
              if (rec) {
                openPlayer(rec.mediaId, rec.episodeIndex, rec.lineId, rec.positionSec);
              }
            } else {
              const media = row.items[focusedIndex];
              if (media) openDetail(media.id);
            }
          }
        }
        return;
      }

      // CHANNEL PAGES D-Pad Navigation
      if (['movie', 'tv', 'variety', 'anime', 'short', 'sports'].includes(activeTab)) {
        const isSimple = activeTab === 'short' || activeTab === 'sports';
        const zones = isSimple ? ['filter-0', 'grid'] : ['filter-0', 'filter-1', 'filter-2', 'grid'];
        const zIdx = zones.indexOf(focusedZone);
        if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
        else if (key === 'ArrowRight') setFocusedIndex((i) => i + 1);
        else if (key === 'ArrowUp') {
          if (focusedZone === 'grid' && focusedIndex >= 7) {
            setFocusedIndex((i) => i - 7);
          } else if (zIdx > 0) {
            setFocusedZone(zones[zIdx - 1]);
            setFocusedIndex(0);
          } else {
            setFocusedZone('nav');
            setFocusedNavIndex(NAV_TABS.findIndex((t) => t.id === activeTab));
          }
        } else if (key === 'ArrowDown') {
          if (focusedZone === 'grid') {
            setFocusedIndex((i) => i + 7);
          } else if (zIdx >= 0 && zIdx < zones.length - 1) {
            setFocusedZone(zones[zIdx + 1]);
            setFocusedIndex(0);
          }
        }
        return;
      }

      // SEARCH PAGE D-Pad Navigation
      if (activeTab === 'search') {
        if (focusedZone === 'keypad') {
          if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowRight') {
            if (focusedIndex % 6 === 5) {
              setFocusedZone('results');
              setFocusedIndex(0);
            } else {
              setFocusedIndex((i) => Math.min(29, i + 1));
            }
          } else if (key === 'ArrowUp') {
            if (focusedIndex >= 6) setFocusedIndex((i) => i - 6);
            else {
              setFocusedZone('candidates');
              setFocusedIndex(0);
            }
          } else if (key === 'ArrowDown') {
            if (focusedIndex < 24) setFocusedIndex((i) => i + 6);
            else {
              setFocusedZone('syskey');
              setFocusedIndex(0);
            }
          }
        } else if (focusedZone === 'candidates') {
          if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowRight') setFocusedIndex((i) => Math.min(7, i + 1));
          else if (key === 'ArrowUp') {
            setFocusedZone('nav');
            setFocusedNavIndex(0);
          } else if (key === 'ArrowDown') {
            setFocusedZone('keypad');
            setFocusedIndex(0);
          }
        } else if (focusedZone === 'syskey') {
          if (key === 'ArrowUp') {
            setFocusedZone('keypad');
            setFocusedIndex(24);
          }
        } else if (focusedZone === 'results') {
          if (key === 'ArrowLeft') {
            if (focusedIndex % 4 === 0) {
              setFocusedZone('keypad');
              setFocusedIndex(5);
            } else {
              setFocusedIndex((i) => Math.max(0, i - 1));
            }
          } else if (key === 'ArrowRight') setFocusedIndex((i) => i + 1);
          else if (key === 'ArrowUp') {
            if (focusedIndex >= 4) setFocusedIndex((i) => i - 4);
            else {
              setFocusedZone('nav');
              setFocusedNavIndex(0);
            }
          } else if (key === 'ArrowDown') setFocusedIndex((i) => i + 4);
        }
        return;
      }

      // HISTORY PAGE D-Pad Navigation
      if (activeTab === 'history') {
        if (focusedZone === 'subtabs') {
          if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowRight') setFocusedIndex((i) => Math.min(2, i + 1));
          else if (key === 'ArrowUp') {
            setFocusedZone('nav');
            setFocusedNavIndex(8);
          } else if (key === 'ArrowDown') {
            setFocusedZone('grid');
            setFocusedIndex(0);
          }
        } else if (focusedZone === 'grid') {
          if (key === 'ArrowLeft') setFocusedIndex((i) => Math.max(0, i - 1));
          else if (key === 'ArrowRight') setFocusedIndex((i) => i + 1);
          else if (key === 'ArrowUp') {
            setFocusedZone('subtabs');
            setFocusedIndex(0);
          }
        }
      }
    },
    [
      dialog.type,
      currentRoute,
      focusedZone,
      focusedIndex,
      focusedNavIndex,
      heroIndex,
      history,
      openDetail,
      openPlayer,
      popRoute,
      switchTopTab,
      toggleFavorite,
    ]
  );

  // Physical Keyboard Listener (ignores when typing inside input/textarea)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      // Player has its own capture listener
      if (currentRoute.type === 'player') return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        handleRemoteKey(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentRoute.type, handleRemoteKey]);

  const activeMedia =
    currentRoute.type === 'detail' || currentRoute.type === 'player'
      ? getMediaById(currentRoute.mediaId)
      : undefined;

  return (
    <div className="w-screen h-screen bg-[#07080A] flex items-center justify-center overflow-hidden relative">
      {/* 1920x1080 Fixed TV Canvas uniformly scaled to viewport */}
      <div
        className="tv-canvas flex flex-col shadow-2xl"
        style={{
          transform: `scale(${scale})`,
        }}
      >
        {/* Top-Level Tab Pages */}
        {currentRoute.type === 'tab' && (
          <>
            <TopNav
              activeTab={currentRoute.tab}
              focusedZone={focusedZone}
              focusedNavIndex={focusedNavIndex}
              onSelectTab={(tab, idx) => switchTopTab(tab, idx)}
              onFocusNav={(idx) => {
                setFocusedZone('nav');
                setFocusedNavIndex(idx);
              }}
            />

            {currentRoute.tab === 'home' && (
              <HomePage
                settings={settings}
                history={history}
                focusedZone={focusedZone}
                focusedCol={focusedIndex}
                heroIndex={heroIndex}
                onChangeHeroIndex={setHeroIndex}
                onFocusItem={(zone, col) => {
                  setFocusedZone(zone);
                  setFocusedIndex(col);
                  if (zone !== 'hero' && zone !== 'nav') {
                    lastRowColRef.current[zone] = col;
                  }
                }}
                onOpenDetail={openDetail}
                onResumeHistory={(rec) =>
                  openPlayer(rec.mediaId, rec.episodeIndex, rec.lineId, rec.positionSec)
                }
                onOpenChannel={(tab) => switchTopTab(tab)}
                onOpenCardMenu={(mediaId) => setDialog({ type: 'cardActions', mediaId })}
                onRowsChange={(rows) => {
                  homeRowsRef.current = rows;
                }}
              />
            )}

            {(['movie', 'tv', 'variety', 'anime', 'short', 'sports'] as MediaCategory[]).includes(
              currentRoute.tab as MediaCategory
            ) && (
              <ChannelPage
                category={currentRoute.tab as MediaCategory}
                settings={settings}
                focusedZone={focusedZone}
                focusedIndex={focusedIndex}
                onFocusItem={(zone, idx) => {
                  setFocusedZone(zone);
                  setFocusedIndex(idx);
                }}
                onOpenDetail={openDetail}
                onOpenCardMenu={(mediaId) => setDialog({ type: 'cardActions', mediaId })}
              />
            )}

            {currentRoute.tab === 'search' && (
              <SearchPage
                searchHistory={searchHistory}
                focusedZone={focusedZone}
                focusedIndex={focusedIndex}
                onFocusItem={(zone, idx) => {
                  setFocusedZone(zone);
                  setFocusedIndex(idx);
                }}
                onOpenDetail={openDetail}
                onAddSearchHistory={addSearchHistory}
                onClearSearchHistory={() => {
                  setSearchHistory([]);
                  showToast('已清空搜索历史');
                }}
                onToast={showToast}
              />
            )}

            {currentRoute.tab === 'history' && (
              <HistoryPage
                history={history}
                favorites={favorites}
                focusedZone={focusedZone}
                focusedIndex={focusedIndex}
                onFocusItem={(zone, idx) => {
                  setFocusedZone(zone);
                  setFocusedIndex(idx);
                }}
                onResumeHistory={(rec) =>
                  openPlayer(rec.mediaId, rec.episodeIndex, rec.lineId, rec.positionSec)
                }
                onOpenDetail={openDetail}
                onOpenHistoryActions={(mediaId) =>
                  setDialog({ type: 'historyActions', mediaId })
                }
                onClearAllHistory={() => {
                  setHistory([]);
                  showToast('已清空全部观看历史');
                }}
                onClearAllFavorites={() => {
                  setFavorites([]);
                  showToast('已清空全部收藏');
                }}
              />
            )}

            {currentRoute.tab === 'settings' && (
              <SettingsPage
                settings={settings}
                history={history}
                favorites={favorites}
                onChangeSettings={setSettings}
                onImportBackup={(data) => {
                  if (data.settings) setSettings(data.settings);
                  if (data.history) setHistory(data.history);
                  if (data.favorites) setFavorites(data.favorites);
                }}
                onClearCache={() => showToast('已清除本地豆瓣榜单与分类缓存')}
                onToast={showToast}
              />
            )}
          </>
        )}

        {/* Detail Page */}
        {currentRoute.type === 'detail' && activeMedia && (
          <DetailPage
            item={activeMedia}
            historyRecord={history.find((h) => h.mediaId === activeMedia.id)}
            isFavorite={favorites.includes(activeMedia.id)}
            focusedZone={focusedZone}
            focusedIndex={focusedIndex}
            onFocusItem={(zone, idx) => {
              setFocusedZone(zone);
              setFocusedIndex(idx);
            }}
            onBack={popRoute}
            onPlay={(epIdx, lineId, startSec) =>
              openPlayer(activeMedia.id, epIdx, lineId, startSec)
            }
            onToggleFavorite={() => toggleFavorite(activeMedia.id)}
            onOpenVersionPicker={() =>
              setDialog({ type: 'versionMatch', mediaId: activeMedia.id })
            }
            onToast={showToast}
          />
        )}

        {/* Full-Screen Player Page */}
        {currentRoute.type === 'player' && activeMedia && (
          <PlayerPage
            item={activeMedia}
            initialEpisodeIndex={currentRoute.episodeIndex}
            initialLineId={currentRoute.lineId || activeMedia.lines[0]?.id || 'rym3u8'}
            initialPositionSec={currentRoute.startSec ?? 0}
            settings={settings}
            skipConfig={
              skipMap[activeMedia.id] || {
                introSec: settings.defaultSkipIntro,
                outroSec: settings.defaultSkipOutro,
              }
            }
            onUpdateSkipConfig={(cfg) =>
              setSkipMap((prev) => ({ ...prev, [activeMedia.id]: cfg }))
            }
            onSaveProgress={(epIdx, epLabel, lineId, posSec, durSec) =>
              handleSaveProgress(activeMedia.id, epIdx, epLabel, lineId, posSec, durSec)
            }
            onExit={(lastEp) => {
              popRoute();
              setFocusedZone('episodes');
              setFocusedIndex(Math.max(0, lastEp - 1));
            }}
            onToast={showToast}
          />
        )}

        {/* Focus-Trapped Global Modals */}
        <DialogOverlay
          dialog={dialog}
          isFavorite={(id) => favorites.includes(id)}
          onClose={() => setDialog({ type: 'none' })}
          onConfirmExit={() => {
            setDialog({ type: 'none' });
            showToast('演示模式：在 LG webOS 实机上此时将调用 window.close() 退出应用');
          }}
          onToggleFavorite={toggleFavorite}
          onOpenDetail={openDetail}
          onDeleteHistoryItem={(mediaId) => {
            setHistory((prev) => prev.filter((h) => h.mediaId !== mediaId));
            showToast('已删除该条观看记录');
          }}
          onClearAllHistory={() => {
            setHistory([]);
            showToast('已清空全部观看历史');
          }}
          onSelectVersion={(title) => {
            showToast(`已绑定资源站版本：${title}（已缓存至本地映射表）`);
          }}
        />

        {/* Toast Notification Banner */}
        {toastMsg && (
          <div className="absolute top-[116px] left-1/2 -translate-x-1/2 z-50 px-[32px] py-[16px] rounded-[10px] bg-[#0F1014]/94 border border-[#00C060]/60 text-[24px] text-white font-medium whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Collapsible Virtual LG Remote Control Outside TV UI */}
      <VirtualRemoteWidget
        onSendKey={handleRemoteKey}
        onShortcutSearch={() => switchTopTab('search', 0)}
        onShortcutHistory={() => switchTopTab('history', 8)}
      />
    </div>
  );
}
