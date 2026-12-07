import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { HistoryRecord } from '../types/tv';
import { ContinueWatchingCard, PosterCard } from './PosterCard';

interface HistoryPageProps {
  history: HistoryRecord[];
  favorites: string[];
  focusedZone: string; // 'nav' | 'subtabs' | 'grid'
  focusedIndex: number;
  onFocusItem: (zone: string, index: number) => void;
  onResumeHistory: (record: HistoryRecord) => void;
  onOpenDetail: (mediaId: string) => void;
  onOpenHistoryActions: (mediaId: string) => void;
  onClearAllHistory: () => void;
  onClearAllFavorites: () => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  favorites,
  focusedZone,
  focusedIndex,
  onFocusItem,
  onResumeHistory,
  onOpenDetail,
  onOpenHistoryActions,
  onClearAllHistory,
  onClearAllFavorites,
}) => {
  const [subTab, setSubTab] = useState<'history' | 'favorites'>('history');

  return (
    <div className="flex-1 w-full overflow-y-auto no-scrollbar px-[80px] pt-[12px] pb-[64px]">
      {/* Top Sub-Tabs + Clear Action */}
      <div className="flex items-center justify-between mb-[32px]">
        <div className="flex items-center">
          <button
            type="button"
            data-focusable="true"
            onMouseEnter={() => onFocusItem('subtabs', 0)}
            onClick={() => setSubTab('history')}
            className={`h-[56px] px-[28px] rounded-[8px] text-[26px] cursor-pointer border-0 tv-transition ${
              focusedZone === 'subtabs' && focusedIndex === 0
                ? 'bg-white text-[#0F1014] font-bold'
                : subTab === 'history'
                  ? 'bg-[#00C060]/18 text-[#00C060] font-bold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
            }`}
          >
            观看历史（{history.length}）
          </button>

          <button
            type="button"
            data-focusable="true"
            onMouseEnter={() => onFocusItem('subtabs', 1)}
            onClick={() => setSubTab('favorites')}
            className={`ml-[16px] h-[56px] px-[28px] rounded-[8px] text-[26px] cursor-pointer border-0 tv-transition ${
              focusedZone === 'subtabs' && focusedIndex === 1
                ? 'bg-white text-[#0F1014] font-bold'
                : subTab === 'favorites'
                  ? 'bg-[#00C060]/18 text-[#00C060] font-bold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
            }`}
          >
            我的收藏（{favorites.length}）
          </button>
        </div>

        <div className="flex items-center">
          <span className="text-[20px] text-[#6B6F78] mr-[24px]">
            按时间倒序 · 右键或长按确认键可删除单条记录
          </span>
          {(subTab === 'history' ? history.length > 0 : favorites.length > 0) && (
            <button
              type="button"
              data-focusable="true"
              onMouseEnter={() => onFocusItem('subtabs', 2)}
              onClick={() =>
                subTab === 'history' ? onClearAllHistory() : onClearAllFavorites()
              }
              className={`h-[50px] px-[22px] rounded-[8px] flex items-center text-[22px] cursor-pointer border-0 tv-transition ${
                focusedZone === 'subtabs' && focusedIndex === 2
                  ? 'bg-white text-[#0F1014] font-semibold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:text-white'
              }`}
            >
              <Trash2 size={20} className="mr-[8px]" />
              清空全部
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {subTab === 'history' ? (
        history.length > 0 ? (
          <div className="grid grid-cols-4 gap-x-[36px] gap-y-[36px] pt-[8px]">
            {history.map((record, idx) => {
              const item = getMediaById(record.mediaId);
              if (!item) return null;
              return (
                <div key={record.mediaId} className="relative">
                  <ContinueWatchingCard
                    item={item}
                    record={record}
                    isFocused={focusedZone === 'grid' && focusedIndex === idx}
                    onFocus={() => onFocusItem('grid', idx)}
                    onClick={() => onResumeHistory(record)}
                    onContextMenu={() => onOpenHistoryActions(record.mediaId)}
                  />
                  <button
                    type="button"
                    onClick={() => onOpenHistoryActions(record.mediaId)}
                    className="mt-[6px] text-[20px] text-[#6B6F78] hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                  >
                    管理 / 删除此条
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-[520px] flex flex-col items-center justify-center rounded-[12px] bg-[#1C1E24]/60">
            <p className="text-[28px] text-[#A8ABB3]">暂无观看历史</p>
            <p className="mt-[10px] text-[22px] text-[#6B6F78]">
              播放过的影片与剧集会自动记录进度并显示在这里
            </p>
          </div>
        )
      ) : favorites.length > 0 ? (
        <div className="grid grid-cols-7 gap-x-[24px] gap-y-[36px] pt-[8px]">
          {favorites.map((mediaId, idx) => {
            const item = getMediaById(mediaId);
            if (!item) return null;
            return (
              <PosterCard
                key={mediaId}
                item={item}
                isFocused={focusedZone === 'grid' && focusedIndex === idx}
                onFocus={() => onFocusItem('grid', idx)}
                onClick={() => onOpenDetail(mediaId)}
                onContextMenu={() => onOpenHistoryActions(mediaId)}
              />
            );
          })}
        </div>
      ) : (
        <div className="h-[520px] flex flex-col items-center justify-center rounded-[12px] bg-[#1C1E24]/60">
          <p className="text-[28px] text-[#A8ABB3]">暂无收藏影片</p>
          <p className="mt-[10px] text-[22px] text-[#6B6F78]">
            在影片详情页点击「收藏」，即可快速追剧回看
          </p>
        </div>
      )}
    </div>
  );
};
