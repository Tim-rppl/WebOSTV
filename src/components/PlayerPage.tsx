import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  FastForward,
  Gauge,
  ListVideo,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  Rewind,
  Scissors,
  Signal,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { formatTime } from '../data/catalog';
import { AppSettings, MediaItem, SkipConfig } from '../types/tv';
import { PosterArtwork } from './PosterArtwork';

interface PlayerPageProps {
  item: MediaItem;
  initialEpisodeIndex: number;
  initialLineId: string;
  initialPositionSec: number;
  settings: AppSettings;
  skipConfig: SkipConfig;
  onUpdateSkipConfig: (cfg: SkipConfig) => void;
  onSaveProgress: (episodeIndex: number, episodeLabel: string, lineId: string, posSec: number, durSec: number) => void;
  onExit: (lastEpisodeIndex: number) => void;
  onToast: (msg: string) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
const ASPECTS = ['原始', '铺满', '16:9', '4:3'] as const;

export const PlayerPage: React.FC<PlayerPageProps> = ({
  item,
  initialEpisodeIndex,
  initialLineId,
  initialPositionSec,
  settings,
  skipConfig,
  onUpdateSkipConfig,
  onSaveProgress,
  onExit,
  onToast,
}) => {
  const [lineId, setLineId] = useState(initialLineId || item.lines[0]?.id || 'rym3u8');
  const [episodeIndex, setEpisodeIndex] = useState(initialEpisodeIndex);
  const [isPlaying, setIsPlaying] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activePanel, setActivePanel] = useState<'none' | 'episodes' | 'lines' | 'skip'>('none');
  const [focusedCtrl, setFocusedCtrl] = useState(1); // 0..7 in bottom control bar
  const [speedIdx, setSpeedIdx] = useState(1); // 1x
  const [aspectIdx, setAspectIdx] = useState(0); // 原始
  const [simulatedError, setSimulatedError] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [previewTime, setPreviewTime] = useState<number | null>(null);
  const [skipNextPromptDismissed, setSkipNextPromptDismissed] = useState(false);

  const activeLine = useMemo(
    () => item.lines.find((l) => l.id === lineId) || item.lines[0],
    [item.lines, lineId]
  );

  const activeEp = useMemo(
    () =>
      activeLine?.episodes.find((e) => e.index === episodeIndex) ||
      activeLine?.episodes[0] || { index: 1, label: '正片', durationSec: 2700 },
    [activeLine, episodeIndex]
  );

  const [currentSec, setCurrentSec] = useState(
    Math.min(activeEp.durationSec - 5, Math.max(0, initialPositionSec))
  );

  const hideTimerRef = useRef<number | null>(null);

  const resetHideTimer = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying && activePanel === 'none' && !simulatedError) {
        setControlsVisible(false);
      }
    }, 5000);
  };

  // Initial resume toast
  useEffect(() => {
    if (initialPositionSec > 10) {
      onToast(`已从 ${formatTime(initialPositionSec)} 继续播放`);
    }
    resetHideTimer();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simulated playback clock
  useEffect(() => {
    if (!isPlaying || simulatedError || isBuffering) return;
    const speed = SPEEDS[speedIdx];
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + speed;
        if (next >= activeEp.durationSec) {
          if (settings.autoPlayNext && activeLine && episodeIndex < activeLine.episodes.length) {
            const nextEp = episodeIndex + 1;
            setEpisodeIndex(nextEp);
            setSkipNextPromptDismissed(false);
            onToast(`自动连播：正在播放第 ${nextEp} 集`);
            return skipConfig.introSec || 0;
          }
          setIsPlaying(false);
          return activeEp.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, simulatedError, isBuffering, speedIdx, activeEp.durationSec, settings.autoPlayNext, activeLine, episodeIndex, skipConfig.introSec, onToast]);

  // Save progress every 10s
  useEffect(() => {
    const timer = window.setInterval(() => {
      onSaveProgress(episodeIndex, activeEp.label, lineId, Math.floor(currentSec), activeEp.durationSec);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [episodeIndex, activeEp.label, activeEp.durationSec, lineId, currentSec, onSaveProgress]);

  const handleExit = () => {
    onSaveProgress(episodeIndex, activeEp.label, lineId, Math.floor(currentSec), activeEp.durationSec);
    onExit(episodeIndex);
  };

  const handleSwitchEpisode = (nextIdx: number) => {
    if (!activeLine || nextIdx < 1 || nextIdx > activeLine.episodes.length) return;
    onSaveProgress(episodeIndex, activeEp.label, lineId, Math.floor(currentSec), activeEp.durationSec);
    setEpisodeIndex(nextIdx);
    setCurrentSec(skipConfig.introSec > 0 ? skipConfig.introSec : 0);
    setSkipNextPromptDismissed(false);
    setIsPlaying(true);
    setActivePanel('none');
    setIsBuffering(true);
    setTimeout(() => setIsBuffering(false), 450);
    if (skipConfig.introSec > 0) {
      onToast(`已自动跳过片头 ${skipConfig.introSec} 秒`);
    }
  };

  const handleSwitchLine = (nextLineId: string) => {
    const target = item.lines.find((l) => l.id === nextLineId);
    if (!target) return;
    setLineId(nextLineId);
    setSimulatedError(false);
    setActivePanel('none');
    setIsBuffering(true);
    setTimeout(() => setIsBuffering(false), 500);
    onToast(`已切换至 ${target.name}（保留当前集数与进度）`);
  };

  const seekBy = (delta: number) => {
    resetHideTimer();
    setCurrentSec((prev) => Math.max(0, Math.min(activeEp.durationSec, prev + delta)));
    setPreviewTime(Math.max(0, Math.min(activeEp.durationSec, currentSec + delta)));
    setTimeout(() => setPreviewTime(null), 900);
  };

  // Keyboard shortcuts inside Player matching spec
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        if (simulatedError) {
          setSimulatedError(false);
          return;
        }
        if (activePanel !== 'none') {
          setActivePanel('none');
          return;
        }
        if (controlsVisible) {
          setControlsVisible(false);
          return;
        }
        handleExit();
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (!controlsVisible) {
          e.preventDefault();
          setIsPlaying((p) => !p);
          resetHideTimer();
          return;
        }
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (!controlsVisible) {
          seekBy(-10);
        } else if (activePanel === 'none') {
          setFocusedCtrl((c) => Math.max(0, c - 1));
          resetHideTimer();
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!controlsVisible) {
          seekBy(10);
        } else if (activePanel === 'none') {
          setFocusedCtrl((c) => Math.min(7, c + 1));
          resetHideTimer();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActivePanel('none');
        resetHideTimer();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!controlsVisible) {
          setActivePanel('episodes');
          setControlsVisible(true);
        } else {
          resetHideTimer();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlsVisible, activePanel, simulatedError, currentSec, episodeIndex, lineId]);

  const progressPct = Math.min(100, (currentSec / Math.max(1, activeEp.durationSec)) * 100);
  const bufferedPct = Math.min(100, progressPct + 14);
  const hasPrev = episodeIndex > 1;
  const hasNext = Boolean(activeLine && episodeIndex < activeLine.episodes.length);
  const remainingSec = activeEp.durationSec - currentSec;
  const showNextUpCountdown =
    settings.autoPlayNext &&
    hasNext &&
    !skipNextPromptDismissed &&
    remainingSec <= Math.max(10, skipConfig.outroSec || 10);

  const aspectClass =
    ASPECTS[aspectIdx] === '4:3'
      ? 'w-[1440px] h-[1080px] mx-auto'
      : ASPECTS[aspectIdx] === '16:9'
        ? 'w-full h-full'
        : ASPECTS[aspectIdx] === '铺满'
          ? 'w-full h-full scale-110'
          : 'w-full h-full';

  const controlButtons = [
    {
      label: '上一集',
      icon: SkipBack,
      disabled: !hasPrev,
      onClick: () => hasPrev && handleSwitchEpisode(episodeIndex - 1),
    },
    {
      label: isPlaying ? '暂停' : '播放',
      icon: isPlaying ? Pause : Play,
      disabled: false,
      onClick: () => setIsPlaying((p) => !p),
    },
    {
      label: '下一集',
      icon: SkipForward,
      disabled: !hasNext,
      onClick: () => hasNext && handleSwitchEpisode(episodeIndex + 1),
    },
    {
      label: '选集',
      icon: ListVideo,
      disabled: false,
      onClick: () => setActivePanel((p) => (p === 'episodes' ? 'none' : 'episodes')),
    },
    {
      label: '线路',
      icon: Signal,
      disabled: false,
      onClick: () => setActivePanel((p) => (p === 'lines' ? 'none' : 'lines')),
    },
    {
      label: `倍速 ${SPEEDS[speedIdx]}x`,
      icon: Gauge,
      disabled: false,
      onClick: () => {
        const next = (speedIdx + 1) % SPEEDS.length;
        setSpeedIdx(next);
        onToast(`播放倍速已切换为 ${SPEEDS[next]}x`);
      },
    },
    {
      label: `画面 ${ASPECTS[aspectIdx]}`,
      icon: Maximize2,
      disabled: false,
      onClick: () => {
        const next = (aspectIdx + 1) % ASPECTS.length;
        setAspectIdx(next);
        onToast(`画面比例已切换为：${ASPECTS[next]}`);
      },
    },
    {
      label: '跳过片头片尾',
      icon: Scissors,
      disabled: false,
      onClick: () => setActivePanel((p) => (p === 'skip' ? 'none' : 'skip')),
    },
  ];

  return (
    <div
      className="relative w-full h-full bg-black overflow-hidden select-none"
      onMouseMove={resetHideTimer}
      onClick={() => {
        if (activePanel !== 'none') {
          setActivePanel('none');
        } else if (!controlsVisible) {
          resetHideTimer();
        }
      }}
    >
      {/* Simulated Video Viewport */}
      <div className={`relative overflow-hidden tv-transition ${aspectClass}`}>
        <div className={`w-full h-full ${isPlaying && !simulatedError && !isBuffering ? 'player-scene-motion' : ''}`}>
          <PosterArtwork item={item} variant="backdrop" />
        </div>

        {/* Cinematic letterboxing / subtitle demo overlay */}
        <div className="absolute inset-0 bg-black/25 pointer-events-none" />
        {!simulatedError && (
          <div className="absolute bottom-[190px] inset-x-0 flex justify-center pointer-events-none">
            <span className="px-[22px] py-[8px] rounded-[6px] bg-black/55 text-[30px] text-white/95 tracking-wide">
              {isPlaying
                ? `「${item.title} · ${activeEp.label}」演示画面播放中（原画 HLS m3u8）`
                : '已暂停 · 按确认键继续播放'}
            </span>
          </div>
        )}
      </div>

      {/* Buffering Indicator */}
      {isBuffering && !simulatedError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/45 z-30">
          <div className="px-[36px] py-[22px] rounded-[12px] bg-[#0F1014]/92 flex items-center text-[26px] text-white">
            <RefreshCw size={28} className="mr-[14px] text-[#00C060] animate-spin" />
            正在缓冲片源，请稍候...
          </div>
        </div>
      )}

      {/* Scrub Preview Timestamp */}
      {previewTime !== null && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-[34px] py-[18px] rounded-[12px] bg-[#0F1014]/92 text-[34px] font-bold text-white tabular-nums">
          {formatTime(previewTime)}{' '}
          <span className="text-[#6B6F78] font-normal">/ {formatTime(activeEp.durationSec)}</span>
        </div>
      )}

      {/* Auto-Next Countdown Prompt (Bottom-Right) */}
      {showNextUpCountdown && !simulatedError && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-[80px] bottom-[210px] z-30 px-[28px] py-[20px] rounded-[12px] bg-[#0F1014]/92 border border-white/15 flex items-center"
        >
          <div>
            <div className="text-[24px] font-bold text-white">
              即将播放第 {episodeIndex + 1} 集
            </div>
            <div className="mt-[4px] text-[20px] text-[#A8ABB3] tabular-nums">
              {Math.max(1, Math.ceil(remainingSec))} 秒后自动连播
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSwitchEpisode(episodeIndex + 1)}
            className="ml-[24px] h-[48px] px-[22px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[22px] font-bold border-0 cursor-pointer hover:bg-white"
          >
            立即播放
          </button>
          <button
            type="button"
            onClick={() => setSkipNextPromptDismissed(true)}
            className="ml-[10px] h-[48px] px-[18px] rounded-[8px] bg-[#1C1E24] text-[#A8ABB3] text-[22px] border-0 cursor-pointer hover:text-white"
          >
            取消
          </button>
        </div>
      )}

      {/* Top OSD Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-0 inset-x-0 h-[120px] px-[80px] flex items-center justify-between z-20 tv-transition ${
          controlsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
        style={{
          background: 'linear-gradient(180deg, rgba(15,16,20,0.9) 0%, rgba(15,16,20,0) 100%)',
        }}
      >
        <div className="flex items-center">
          <button
            type="button"
            onClick={handleExit}
            className="h-[52px] px-[20px] rounded-[8px] bg-[#1C1E24]/85 text-white hover:bg-white hover:text-[#0F1014] flex items-center text-[24px] border-0 cursor-pointer tv-transition"
          >
            <ArrowLeft size={24} className="mr-[10px]" />
            退出播放
          </button>
          <div className="ml-[28px]">
            <div className="text-[32px] font-bold text-white leading-tight">
              {item.title}
              <span className="ml-[16px] text-[#00C060] font-semibold">{activeEp.label}</span>
            </div>
            <div className="mt-[4px] text-[20px] text-[#A8ABB3]">
              当前线路：{activeLine?.name} · 硬件解码 HLS m3u8
            </div>
          </div>
        </div>

        {/* Demo State Triggers for Reviewing Spec States */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => {
              setCurrentSec(Math.max(0, activeEp.durationSec - 8));
              setSkipNextPromptDismissed(false);
            }}
            className="h-[46px] px-[18px] rounded-[8px] bg-[#1C1E24]/85 text-[20px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer tv-transition"
          >
            演示：片尾连播提示
          </button>
          <button
            type="button"
            onClick={() => setSimulatedError(true)}
            className="ml-[12px] h-[46px] px-[18px] rounded-[8px] bg-[#1C1E24]/85 text-[20px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer tv-transition"
          >
            演示：线路加载失败
          </button>
        </div>
      </div>

      {/* Bottom OSD Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute bottom-0 inset-x-0 px-[80px] pt-[56px] pb-[44px] z-20 tv-transition ${
          controlsVisible && activePanel === 'none'
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
        style={{
          background: 'linear-gradient(0deg, rgba(15,16,20,0.95) 0%, rgba(15,16,20,0.65) 68%, rgba(15,16,20,0) 100%)',
        }}
      >
        {/* Progress Bar + Quick Seek */}
        <div className="flex items-center mb-[26px]">
          <button
            type="button"
            onClick={() => seekBy(-10)}
            className="px-[12px] py-[6px] rounded-[6px] bg-white/10 text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] flex items-center text-[20px] border-0 cursor-pointer mr-[16px]"
          >
            <Rewind size={18} className="mr-[4px]" /> -10s
          </button>

          <span className="w-[104px] text-[24px] text-white tabular-nums shrink-0">
            {formatTime(currentSec)}
          </span>

          {/* Clickable Timeline Track */}
          <div
            role="slider"
            aria-label="播放进度"
            aria-valuemin={0}
            aria-valuemax={activeEp.durationSec}
            aria-valuenow={Math.floor(currentSec)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              setCurrentSec(Math.floor(ratio * activeEp.durationSec));
              resetHideTimer();
            }}
            className="relative flex-1 h-[12px] rounded-[6px] bg-white/20 cursor-pointer mx-[16px] overflow-visible"
          >
            {/* Buffered region */}
            <div
              className="absolute inset-y-0 left-0 rounded-[6px] bg-white/35"
              style={{ width: `${bufferedPct}%` }}
            />
            {/* Played region (#00C060) */}
            <div
              className="absolute inset-y-0 left-0 rounded-[6px] bg-[#00C060]"
              style={{ width: `${progressPct}%` }}
            />
            {/* Thumb */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[22px] h-[22px] rounded-full bg-white"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <span className="w-[104px] text-right text-[24px] text-[#A8ABB3] tabular-nums shrink-0">
            {formatTime(activeEp.durationSec)}
          </span>

          <button
            type="button"
            onClick={() => seekBy(10)}
            className="ml-[16px] px-[12px] py-[6px] rounded-[6px] bg-white/10 text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] flex items-center text-[20px] border-0 cursor-pointer"
          >
            +10s <FastForward size={18} className="ml-[4px]" />
          </button>
        </div>

        {/* Control Buttons Row (8 buttons per spec) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {controlButtons.map((btn, idx) => {
              const Icon = btn.icon;
              const isFocused = focusedCtrl === idx;
              return (
                <button
                  key={btn.label}
                  type="button"
                  disabled={btn.disabled}
                  onMouseEnter={() => setFocusedCtrl(idx)}
                  onClick={btn.onClick}
                  className={`h-[56px] px-[22px] rounded-[8px] flex items-center text-[22px] font-medium whitespace-nowrap cursor-pointer border-0 tv-transition ${
                    idx > 0 ? 'ml-[12px]' : ''
                  } ${
                    btn.disabled
                      ? 'bg-[#1C1E24]/50 text-[#6B6F78] cursor-not-allowed'
                      : isFocused
                        ? 'bg-white text-[#0F1014] font-bold'
                        : 'bg-[#1C1E24]/90 text-white hover:bg-white hover:text-[#0F1014]'
                  }`}
                >
                  <Icon size={22} className="mr-[8px]" />
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SLIDE-UP EPISODE PANEL */}
      {activePanel === 'episodes' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 px-[80px] py-[36px] bg-[#0F1014]/94 border-t border-white/10 z-30"
        >
          <div className="flex items-center justify-between mb-[22px]">
            <div className="text-[28px] font-bold text-white">
              选择剧集（共 {activeLine?.episodes.length || 0} 集）
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              className="px-[20px] py-[8px] rounded-[8px] bg-[#1C1E24] text-[22px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer"
            >
              关闭（按返回键）
            </button>
          </div>
          <div className="flex items-center overflow-x-auto no-scrollbar pb-[8px]">
            {activeLine?.episodes.map((ep, idx) => {
              const isCurrent = ep.index === episodeIndex;
              return (
                <button
                  key={ep.index}
                  type="button"
                  onClick={() => handleSwitchEpisode(ep.index)}
                  className={`min-w-[120px] h-[64px] px-[20px] rounded-[8px] text-[24px] tabular-nums shrink-0 cursor-pointer border-0 tv-transition ${
                    idx > 0 ? 'ml-[14px]' : ''
                  } ${
                    isCurrent
                      ? 'bg-[#00C060] text-[#0F1014] font-bold'
                      : 'bg-[#1C1E24] text-white hover:bg-white hover:text-[#0F1014]'
                  }`}
                >
                  {ep.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LINE SWITCH PANEL */}
      {activePanel === 'lines' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 px-[80px] py-[36px] bg-[#0F1014]/94 border-t border-white/10 z-30"
        >
          <div className="flex items-center justify-between mb-[22px]">
            <div className="text-[28px] font-bold text-white">
              切换线路（自动保留当前集数与 {formatTime(currentSec)} 进度）
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              className="px-[20px] py-[8px] rounded-[8px] bg-[#1C1E24] text-[22px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer"
            >
              关闭
            </button>
          </div>
          <div className="flex items-center">
            {item.lines.map((l, idx) => {
              const isCurrent = l.id === lineId;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleSwitchLine(l.id)}
                  className={`h-[68px] px-[30px] rounded-[10px] text-[24px] cursor-pointer border-0 tv-transition ${
                    idx > 0 ? 'ml-[18px]' : ''
                  } ${
                    isCurrent
                      ? 'bg-[#00C060] text-[#0F1014] font-bold'
                      : 'bg-[#1C1E24] text-white hover:bg-white hover:text-[#0F1014]'
                  }`}
                >
                  {l.name} · {l.latencyMs}ms
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SKIP INTRO/OUTRO PANEL */}
      {activePanel === 'skip' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 px-[80px] py-[36px] bg-[#0F1014]/94 border-t border-white/10 z-30"
        >
          <div className="flex items-center justify-between mb-[22px]">
            <div>
              <div className="text-[28px] font-bold text-white">跳过片头片尾（按本剧单独记忆）</div>
              <div className="mt-[6px] text-[22px] text-[#A8ABB3] tabular-nums">
                当前片头：{skipConfig.introSec} 秒 · 当前片尾：剩余 {skipConfig.outroSec} 秒自动跳下一集
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              className="px-[20px] py-[8px] rounded-[8px] bg-[#1C1E24] text-[22px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer"
            >
              关闭
            </button>
          </div>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                const sec = Math.floor(currentSec);
                onUpdateSkipConfig({ ...skipConfig, introSec: sec });
                onToast(`已设 ${formatTime(sec)} 为本剧片头结束位置`);
              }}
              className="h-[60px] px-[28px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[24px] font-bold border-0 cursor-pointer hover:bg-white"
            >
              设当前位置（{formatTime(currentSec)}）为片头结束
            </button>
            <button
              type="button"
              onClick={() => {
                const remain = Math.max(5, Math.floor(activeEp.durationSec - currentSec));
                onUpdateSkipConfig({ ...skipConfig, outroSec: remain });
                onToast(`已设剩余 ${remain} 秒为本剧片尾开始位置`);
              }}
              className="ml-[18px] h-[60px] px-[28px] rounded-[8px] bg-[#1C1E24] text-white text-[24px] font-medium border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
            >
              设当前位置为片尾开始
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateSkipConfig({ introSec: 0, outroSec: 0 });
                onToast('已清除本剧跳过片头片尾设置');
              }}
              className="ml-[18px] h-[60px] px-[24px] rounded-[8px] bg-[#1C1E24] text-[#A8ABB3] text-[22px] border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
            >
              重置为 0
            </button>
          </div>
        </div>
      )}

      {/* PLAYBACK ERROR OVERLAY (Per Spec: 重试 / 换线路 / 换来源) */}
      {simulatedError && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-[#0F1014]/92 flex items-center justify-center"
        >
          <div className="w-[760px] p-[48px] rounded-[16px] bg-[#1C1E24] text-center border border-white/10">
            <AlertTriangle size={56} className="mx-auto text-[#F59E0B]" />
            <h3 className="mt-[20px] text-[34px] font-bold text-white">当前线路加载失败</h3>
            <p className="mt-[12px] text-[24px] text-[#A8ABB3]">
              起播超时（超过 15 秒）或片源分片不可达，请选择重试或切换其他线路。
            </p>
            <div className="mt-[36px] flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  setSimulatedError(false);
                  setIsBuffering(true);
                  setTimeout(() => setIsBuffering(false), 500);
                  onToast('正在重试当前线路...');
                }}
                className="h-[60px] px-[36px] rounded-[8px] bg-white text-[#0F1014] text-[24px] font-bold border-0 cursor-pointer hover:bg-[#00C060]"
              >
                重试
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextLine = item.lines.find((l) => l.id !== lineId) || item.lines[0];
                  handleSwitchLine(nextLine.id);
                }}
                className="ml-[18px] h-[60px] px-[32px] rounded-[8px] bg-[#262932] text-white text-[24px] font-medium border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                换线路
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimulatedError(false);
                  onToast('已切换至备用资源站：如意资源（备用 1）');
                }}
                className="ml-[18px] h-[60px] px-[32px] rounded-[8px] bg-[#262932] text-white text-[24px] font-medium border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                换来源
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
