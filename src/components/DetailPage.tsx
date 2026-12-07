import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  Layers,
  Play,
} from 'lucide-react';
import { formatTime } from '../data/catalog';
import { HistoryRecord, MediaItem } from '../types/tv';
import { PosterArtwork } from './PosterArtwork';

interface DetailPageProps {
  item: MediaItem;
  historyRecord?: HistoryRecord;
  isFavorite: boolean;
  focusedZone: string; // 'actions' | 'lines' | 'groups' | 'episodes'
  focusedIndex: number;
  onFocusItem: (zone: string, index: number) => void;
  onBack: () => void;
  onPlay: (episodeIndex: number, lineId: string, startSec?: number) => void;
  onToggleFavorite: () => void;
  onOpenVersionPicker: () => void;
  onToast: (msg: string) => void;
}

export const DetailPage: React.FC<DetailPageProps> = ({
  item,
  historyRecord,
  isFavorite,
  focusedZone,
  focusedIndex,
  onFocusItem,
  onBack,
  onPlay,
  onToggleFavorite,
  onOpenVersionPicker,
  onToast,
}) => {
  const [selectedLineId, setSelectedLineId] = useState(
    historyRecord?.lineId || item.lines[0]?.id || 'rym3u8'
  );
  const [reverseOrder, setReverseOrder] = useState(false);
  const [groupIndex, setGroupIndex] = useState(0);
  const [digitBuffer, setDigitBuffer] = useState('');

  // Reset line & group when switching item
  const [prevId, setPrevId] = useState(item.id);
  if (prevId !== item.id) {
    setPrevId(item.id);
    setSelectedLineId(historyRecord?.lineId || item.lines[0]?.id || 'rym3u8');
    setReverseOrder(false);
    setGroupIndex(0);
    setDigitBuffer('');
  }

  const activeLine = useMemo(
    () => item.lines.find((l) => l.id === selectedLineId) || item.lines[0],
    [item.lines, selectedLineId]
  );

  const orderedEpisodes = useMemo(() => {
    const eps = activeLine ? [...activeLine.episodes] : [];
    return reverseOrder ? eps.reverse() : eps;
  }, [activeLine, reverseOrder]);

  // 50-episode grouping per spec
  const groups = useMemo(() => {
    if (orderedEpisodes.length <= 50) return [];
    const result: { label: string; start: number; end: number }[] = [];
    for (let i = 0; i < orderedEpisodes.length; i += 50) {
      const slice = orderedEpisodes.slice(i, i + 50);
      const first = slice[0]?.index ?? i + 1;
      const last = slice[slice.length - 1]?.index ?? i + slice.length;
      result.push({
        label: reverseOrder ? `${first}-${last}` : `${first}-${last}`,
        start: i,
        end: Math.min(orderedEpisodes.length, i + 50),
      });
    }
    return result;
  }, [orderedEpisodes, reverseOrder]);

  const displayedEpisodes = useMemo(() => {
    if (groups.length === 0) return orderedEpisodes;
    const g = groups[Math.min(groupIndex, groups.length - 1)];
    return orderedEpisodes.slice(g.start, g.end);
  }, [orderedEpisodes, groups, groupIndex]);

  // Numeric key jump (0-9) on Detail page per spec
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        const next = (digitBuffer + e.key).slice(-3);
        setDigitBuffer(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [digitBuffer]);

  useEffect(() => {
    if (!digitBuffer) return;
    const timer = setTimeout(() => {
      const epNum = parseInt(digitBuffer, 10);
      if (activeLine && epNum >= 1 && epNum <= activeLine.episodes.length) {
        onToast(`数字键直达：正在播放第 ${epNum} 集`);
        onPlay(epNum, activeLine.id, 0);
      } else {
        onToast(`未找到第 ${epNum} 集（共 ${activeLine?.episodes.length || 0} 集）`);
      }
      setDigitBuffer('');
    }, 900);
    return () => clearTimeout(timer);
  }, [digitBuffer, activeLine, onPlay, onToast]);

  const currentWatchingEp = historyRecord?.episodeIndex || 1;
  const primaryBtnLabel = historyRecord
    ? `续播 ${historyRecord.episodeLabel} ${formatTime(historyRecord.positionSec)}`
    : activeLine && activeLine.episodes.length > 1
      ? '播放 第01集'
      : '立即播放';

  return (
    <div className="relative w-full h-full bg-[#0F1014] overflow-hidden flex flex-col">
      {/* Pre-tinted dark backdrop (no CSS blur filter per webOS 5 perf requirement) */}
      <div className="absolute inset-x-0 top-0 h-[620px] pointer-events-none opacity-45">
        <PosterArtwork item={item} variant="backdrop" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(15,16,20,0.35) 0%, rgba(15,16,20,0.82) 72%, #0F1014 100%)',
          }}
        />
      </div>

      {/* Numeric Jump Indicator */}
      {digitBuffer && (
        <div className="absolute top-[44px] right-[80px] z-30 px-[24px] py-[12px] rounded-[10px] bg-[#0F1014]/92 border border-[#00C060] text-[28px] text-white font-bold tabular-nums">
          跳至第 <span className="text-[#00C060]">{digitBuffer}</span> 集...
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-[80px] pt-[40px] pb-[64px]">
        {/* Top Back Row */}
        <div className="flex items-center justify-between mb-[28px]">
          <button
            type="button"
            data-focusable="true"
            onClick={onBack}
            className="flex items-center px-[18px] py-[10px] rounded-[8px] bg-[#1C1E24]/85 text-[24px] text-[#A8ABB3] hover:bg-white hover:text-[#0F1014] border-0 cursor-pointer tv-transition"
          >
            <ArrowLeft size={24} className="mr-[10px]" />
            返回
          </button>
          <span className="text-[20px] text-[#6B6F78]">
            支持数字键 0–9 直接输入集数跳转
          </span>
        </div>

        {/* Hero Detail Split: Left 300x450 Poster + Right Info & Actions */}
        <div className="flex items-start">
          {/* 300x450 Poster */}
          <div className="w-[300px] h-[450px] rounded-[12px] overflow-hidden bg-[#1C1E24] shrink-0 border border-white/10">
            <PosterArtwork item={item} variant="portrait" />
          </div>

          {/* Right Info */}
          <div className="flex-1 ml-[48px] pt-[6px]">
            <div className="flex items-baseline">
              <h1 className="text-[44px] font-bold text-white leading-[1.15] tracking-tight">
                {item.title}
              </h1>
              {item.score !== undefined && (
                <span className="ml-[24px] text-[34px] font-bold text-[#00C060] tabular-nums">
                  {item.score.toFixed(1)} 分
                </span>
              )}
            </div>

            {/* Unboxed metadata row with middot separators */}
            <div className="mt-[16px] flex items-center flex-wrap text-[24px] text-[#A8ABB3]">
              <span className="tabular-nums">{item.year}</span>
              <span className="mx-[14px] text-[#6B6F78]">·</span>
              <span>{item.region}</span>
              <span className="mx-[14px] text-[#6B6F78]">·</span>
              <span>{item.genres.join(' / ')}</span>
              <span className="mx-[14px] text-[#6B6F78]">·</span>
              <span className="text-white">{item.remarks}</span>
            </div>

            <div className="mt-[22px] space-y-[10px] text-[24px] leading-[1.5]">
              <div className="flex">
                <span className="w-[84px] text-[#6B6F78] shrink-0">导演</span>
                <span className="text-[#A8ABB3]">{item.director}</span>
              </div>
              <div className="flex">
                <span className="w-[84px] text-[#6B6F78] shrink-0">主演</span>
                <span className="text-[#A8ABB3]">{item.actors.join(' / ')}</span>
              </div>
              <div className="flex">
                <span className="w-[84px] text-[#6B6F78] shrink-0">简介</span>
                <p className="text-[#A8ABB3] max-w-[1100px] m-0">{item.synopsis}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-[34px] flex items-center">
              <button
                type="button"
                data-focusable="true"
                onMouseEnter={() => onFocusItem('actions', 0)}
                onClick={() =>
                  onPlay(
                    currentWatchingEp,
                    activeLine?.id || 'rym3u8',
                    historyRecord ? historyRecord.positionSec : 0
                  )
                }
                className={`h-[64px] px-[38px] rounded-[8px] flex items-center text-[26px] font-bold cursor-pointer border-0 tv-transition ${
                  focusedZone === 'actions' && focusedIndex === 0
                    ? 'bg-white text-[#0F1014]'
                    : 'bg-[#00C060] text-[#0F1014] hover:bg-white'
                }`}
              >
                <Play size={24} className="mr-[12px] fill-current" />
                {primaryBtnLabel}
              </button>

              <button
                type="button"
                data-focusable="true"
                onMouseEnter={() => onFocusItem('actions', 1)}
                onClick={onToggleFavorite}
                className={`ml-[20px] h-[64px] px-[30px] rounded-[8px] flex items-center text-[24px] font-medium cursor-pointer border-0 tv-transition ${
                  focusedZone === 'actions' && focusedIndex === 1
                    ? 'bg-white text-[#0F1014] font-semibold'
                    : isFavorite
                      ? 'bg-[#1C1E24] text-[#00C060] hover:bg-[#262932]'
                      : 'bg-[#1C1E24] text-white hover:bg-[#262932]'
                }`}
              >
                {isFavorite ? (
                  <BookmarkCheck size={24} className="mr-[10px]" />
                ) : (
                  <Bookmark size={24} className="mr-[10px]" />
                )}
                {isFavorite ? '已收藏' : '收藏'}
              </button>

              <button
                type="button"
                data-focusable="true"
                onMouseEnter={() => onFocusItem('actions', 2)}
                onClick={onOpenVersionPicker}
                className={`ml-[20px] h-[64px] px-[28px] rounded-[8px] flex items-center text-[24px] font-medium cursor-pointer border-0 tv-transition ${
                  focusedZone === 'actions' && focusedIndex === 2
                    ? 'bg-white text-[#0F1014] font-semibold'
                    : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
                }`}
              >
                <Layers size={22} className="mr-[10px]" />
                选择版本（{item.sourceCount || 2} 源）
              </button>
            </div>
          </div>
        </div>

        {/* Line Selector Row */}
        <div className="mt-[44px] flex items-center justify-between border-b border-white/10 pb-[20px]">
          <div className="flex items-center">
            <span className="text-[28px] font-bold text-white mr-[28px]">播放线路</span>
            {item.lines.map((line, idx) => {
              const isSelected = line.id === activeLine?.id;
              const isFocused = focusedZone === 'lines' && focusedIndex === idx;
              return (
                <button
                  key={line.id}
                  type="button"
                  data-focusable="true"
                  onMouseEnter={() => onFocusItem('lines', idx)}
                  onClick={() => {
                    setSelectedLineId(line.id);
                    onToast(`已切换线路：${line.name}`);
                  }}
                  className={`h-[52px] px-[24px] rounded-[8px] text-[24px] cursor-pointer border-0 tv-transition ${
                    idx > 0 ? 'ml-[14px]' : ''
                  } ${
                    isFocused
                      ? 'bg-white text-[#0F1014] font-semibold'
                      : isSelected
                        ? 'bg-[#00C060]/18 text-[#00C060] font-semibold'
                        : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
                  }`}
                >
                  {line.name}
                  <span className="ml-[10px] text-[20px] opacity-70 tabular-nums">
                    {line.latencyMs}ms
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Toggle */}
          {activeLine && activeLine.episodes.length > 1 && (
            <button
              type="button"
              data-focusable="true"
              onMouseEnter={() => onFocusItem('lines', item.lines.length)}
              onClick={() => {
                setReverseOrder((r) => !r);
                setGroupIndex(0);
              }}
              className={`h-[50px] px-[22px] rounded-[8px] flex items-center text-[22px] cursor-pointer border-0 tv-transition ${
                focusedZone === 'lines' && focusedIndex === item.lines.length
                  ? 'bg-white text-[#0F1014] font-semibold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
              }`}
            >
              <ArrowUpDown size={20} className="mr-[8px]" />
              {reverseOrder ? '倒序排列' : '正序排列'}
            </button>
          )}
        </div>

        {/* Episode Group Tabs (when > 50 episodes, e.g. 甄嬛传 76集 / 凡人修仙传 64集) */}
        {groups.length > 0 && (
          <div className="mt-[22px] flex items-center">
            <span className="text-[22px] text-[#6B6F78] mr-[18px]">选集分组</span>
            {groups.map((g, idx) => {
              const isSelected = idx === groupIndex;
              const isFocused = focusedZone === 'groups' && focusedIndex === idx;
              return (
                <button
                  key={g.label}
                  type="button"
                  data-focusable="true"
                  onMouseEnter={() => onFocusItem('groups', idx)}
                  onClick={() => setGroupIndex(idx)}
                  className={`h-[46px] px-[22px] rounded-[8px] text-[22px] tabular-nums cursor-pointer border-0 tv-transition ${
                    idx > 0 ? 'ml-[12px]' : ''
                  } ${
                    isFocused
                      ? 'bg-white text-[#0F1014] font-semibold'
                      : isSelected
                        ? 'bg-[#00C060]/18 text-[#00C060] font-semibold'
                        : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Episode Grid — exact 120x64 cells, 10 per row */}
        <div className="mt-[24px]">
          <div className="flex items-baseline mb-[18px]">
            <h2 className="text-[28px] font-bold text-white">选集</h2>
            <span className="ml-[16px] text-[20px] text-[#6B6F78] tabular-nums">
              共 {activeLine?.episodes.length || 0} 集 · 绿色标记为当前观看进度
            </span>
          </div>

          <div className="grid grid-cols-10 gap-[16px]">
            {displayedEpisodes.map((ep, idx) => {
              const isCurrent = historyRecord?.episodeIndex === ep.index;
              const isFocused = focusedZone === 'episodes' && focusedIndex === idx;
              return (
                <button
                  key={ep.index}
                  type="button"
                  data-focusable="true"
                  onMouseEnter={() => onFocusItem('episodes', idx)}
                  onClick={() =>
                    onPlay(
                      ep.index,
                      activeLine?.id || 'rym3u8',
                      isCurrent ? historyRecord?.positionSec : 0
                    )
                  }
                  className={`h-[64px] rounded-[8px] text-[24px] font-medium tabular-nums flex items-center justify-center cursor-pointer border-0 tv-transition ${
                    isFocused
                      ? 'bg-white text-[#0F1014] font-bold scale-105'
                      : isCurrent
                        ? 'bg-[#00C060]/20 text-[#00C060] font-bold outline outline-2 outline-[#00C060]'
                        : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
                  }`}
                >
                  {ep.label.replace(/^第0?/, '').replace(/集$/, '') || ep.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
