import React, { useMemo, useState } from 'react';
import { MEDIA_CATALOG } from '../data/catalog';
import { AppSettings, MediaCategory } from '../types/tv';
import { PosterCard } from './PosterCard';

interface ChannelPageProps {
  category: MediaCategory;
  settings: AppSettings;
  focusedZone: string; // 'nav' | 'filter-0' | 'filter-1' | 'filter-2' | 'grid'
  focusedIndex: number;
  onFocusItem: (zone: string, index: number) => void;
  onOpenDetail: (mediaId: string) => void;
  onOpenCardMenu: (mediaId: string) => void;
}

const RANK_OPTIONS = ['热门', '高分', '最新更新'] as const;

const REGION_OPTIONS = [
  '全部',
  '中国大陆',
  '美国',
  '韩国',
  '日本',
  '香港',
  '台湾',
  '英国',
  '泰国',
];

const GENRE_BY_CATEGORY: Record<MediaCategory, string[]> = {
  movie: ['全部', '科幻', '剧情', '动作', '悬疑', '犯罪', '喜剧', '爱情', '冒险'],
  tv: ['全部', '古装', '剧情', '悬疑', '犯罪', '科幻', '爱情', '战争'],
  variety: ['全部', '音乐', '真人秀', '脱口秀', '美食', '喜剧', '旅行'],
  anime: ['全部', '动画', '奇幻', '科幻', '历史', '动作', '冒险'],
  short: ['全部', '古装', '都市', '逆袭', '悬疑', '甜宠'],
  sports: ['全部', '足球', '篮球', '网球', '斯诺克'],
};

const MACCMS_SUBCATS: Record<MediaCategory, string[]> = {
  movie: ['全部', '科幻片', '剧情片', '动作片', '悬疑片', '爱情片'],
  tv: ['全部', '国产剧', '香港剧', '韩国剧', '欧美剧'],
  variety: ['全部', '大陆综艺', '日韩综艺', '欧美综艺'],
  anime: ['全部', '国产动漫', '日韩动漫', '欧美动漫'],
  short: ['全部', '古装', '都市', '逆袭', '悬疑', '甜宠'],
  sports: ['全部', '足球', '篮球', '网球', '斯诺克'],
};

export const ChannelPage: React.FC<ChannelPageProps> = ({
  category,
  settings,
  focusedZone,
  focusedIndex,
  onFocusItem,
  onOpenDetail,
  onOpenCardMenu,
}) => {
  const isResourceOnly = category === 'short' || category === 'sports';
  const [rank, setRank] = useState<(typeof RANK_OPTIONS)[number]>(
    settings.doubanEnabled && !isResourceOnly ? '热门' : '最新更新'
  );
  const [regionOrSub, setRegionOrSub] = useState('全部');
  const [genre, setGenre] = useState('全部');
  const [extraCopies, setExtraCopies] = useState(0);

  // Reset filters when switching channels
  const [prevCat, setPrevCat] = useState(category);
  if (prevCat !== category) {
    setPrevCat(category);
    setRank(settings.doubanEnabled && category !== 'short' && category !== 'sports' ? '热门' : '最新更新');
    setRegionOrSub('全部');
    setGenre('全部');
    setExtraCopies(0);
  }

  const useMacCmsSubcat = isResourceOnly || rank === '最新更新' || !settings.doubanEnabled;
  const secondRowOptions = useMacCmsSubcat ? MACCMS_SUBCATS[category] : REGION_OPTIONS;
  const thirdRowOptions = GENRE_BY_CATEGORY[category];

  const filteredItems = useMemo(() => {
    let base = MEDIA_CATALOG.filter((item) => item.category === category);

    if (regionOrSub !== '全部') {
      if (useMacCmsSubcat) {
        base = base.filter((item) => item.subCategory === regionOrSub);
      } else {
        base = base.filter((item) => item.region === regionOrSub);
      }
    }

    if (!isResourceOnly && genre !== '全部') {
      base = base.filter((item) => item.genres.includes(genre));
    }

    if (rank === '高分') {
      base = [...base].sort((a, b) => (b.score || 0) - (a.score || 0));
    } else if (rank === '最新更新') {
      base = [...base].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }

    // Allow simulated "load more" pagination to demonstrate 7-col grid scrolling
    if (extraCopies > 0 && base.length > 0) {
      const expanded = [...base];
      for (let c = 0; c < extraCopies; c++) {
        expanded.push(...base);
      }
      return expanded;
    }

    return base;
  }, [category, regionOrSub, genre, rank, useMacCmsSubcat, isResourceOnly, extraCopies]);

  const filterRows = isResourceOnly
    ? [
        {
          zone: 'filter-0',
          label: '分类',
          options: secondRowOptions,
          value: regionOrSub,
          onChange: (val: string) => {
            setRegionOrSub(val);
            setExtraCopies(0);
          },
        },
      ]
    : [
        {
          zone: 'filter-0',
          label: '榜单',
          options: settings.doubanEnabled ? [...RANK_OPTIONS] : ['最新更新'],
          value: settings.doubanEnabled ? rank : '最新更新',
          onChange: (val: string) => {
            setRank(val as (typeof RANK_OPTIONS)[number]);
            setRegionOrSub('全部');
            setExtraCopies(0);
          },
        },
        {
          zone: 'filter-1',
          label: useMacCmsSubcat ? '分类' : '地区',
          options: secondRowOptions,
          value: regionOrSub,
          onChange: (val: string) => {
            setRegionOrSub(val);
            setExtraCopies(0);
          },
        },
        {
          zone: 'filter-2',
          label: '类型',
          options: thirdRowOptions,
          value: genre,
          onChange: (val: string) => {
            setGenre(val);
            setExtraCopies(0);
          },
        },
      ];

  return (
    <div className="flex-1 w-full overflow-y-auto no-scrollbar px-[80px] pb-[64px]">
      {/* Filter Bar (2-3 rows, gray dimension label on left, green active text, white bg on focus) */}
      <div className="mt-[12px] mb-[32px] py-[20px] px-[28px] rounded-[12px] bg-[#1C1E24]">
        {filterRows.map((row, rIdx) => (
          <div
            key={row.zone}
            className={`flex items-center ${rIdx > 0 ? 'mt-[14px]' : ''}`}
          >
            <div className="w-[84px] text-[24px] text-[#6B6F78] shrink-0 font-medium">
              {row.label}
            </div>
            <div className="flex items-center flex-wrap">
              {row.options.map((opt, oIdx) => {
                const isSelected = row.value === opt;
                const isFocused = focusedZone === row.zone && focusedIndex === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    data-focusable="true"
                    onMouseEnter={() => onFocusItem(row.zone, oIdx)}
                    onClick={() => row.onChange(opt)}
                    className={`px-[18px] py-[8px] rounded-[8px] text-[24px] leading-none whitespace-nowrap cursor-pointer border-0 tv-transition ${
                      oIdx > 0 ? 'ml-[10px]' : ''
                    } ${
                      isFocused
                        ? 'bg-white text-[#0F1014] font-semibold'
                        : isSelected
                          ? 'bg-[#00C060]/12 text-[#00C060] font-semibold'
                          : 'bg-transparent text-[#A8ABB3] hover:text-white'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Data Source Summary Line */}
      <div className="flex items-center justify-between mb-[24px]">
        <div className="text-[22px] text-[#A8ABB3]">
          <span>
            {useMacCmsSubcat ? '数据源：如意资源站子分类（按更新时间排序）' : `数据源：豆瓣${rank}榜单`}
          </span>
          <span className="mx-[14px] text-[#6B6F78]">·</span>
          <span className="tabular-nums">共 {filteredItems.length} 部影片</span>
        </div>
        <div className="text-[20px] text-[#6B6F78]">
          右键或长按确认可快速收藏
        </div>
      </div>

      {/* 7-column Poster Grid */}
      {filteredItems.length > 0 ? (
        <>
          <div className="grid grid-cols-7 gap-x-[24px] gap-y-[36px]">
            {filteredItems.map((item, idx) => (
              <PosterCard
                key={`${item.id}-${idx}`}
                item={item}
                isFocused={focusedZone === 'grid' && focusedIndex === idx}
                onFocus={() => onFocusItem('grid', idx)}
                onClick={() => onOpenDetail(item.id)}
                onContextMenu={() => onOpenCardMenu(item.id)}
              />
            ))}
          </div>

          {/* Load More Demo Button */}
          <div className="mt-[48px] flex justify-center">
            <button
              type="button"
              data-focusable="true"
              onMouseEnter={() => onFocusItem('grid', filteredItems.length)}
              onClick={() => setExtraCopies((n) => Math.min(2, n + 1))}
              className={`h-[56px] px-[40px] rounded-[8px] text-[24px] font-medium cursor-pointer border-0 tv-transition ${
                focusedZone === 'grid' && focusedIndex === filteredItems.length
                  ? 'bg-white text-[#0F1014] font-semibold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
              }`}
            >
              {extraCopies >= 2 ? '已加载全部演示影片' : '加载下一页（演示自动翻页）'}
            </button>
          </div>
        </>
      ) : (
        /* Empty State per spec: centered message + focusable Retry/Reset button */
        <div className="h-[460px] flex flex-col items-center justify-center rounded-[12px] bg-[#1C1E24]/60">
          <p className="text-[28px] text-[#A8ABB3]">当前筛选条件下暂无匹配影片</p>
          <p className="mt-[10px] text-[22px] text-[#6B6F78]">
            可以重置筛选条件，或切换至「最新更新」查看全部资源站片源
          </p>
          <button
            type="button"
            data-focusable="true"
            onMouseEnter={() => onFocusItem('grid', 0)}
            onClick={() => {
              setRegionOrSub('全部');
              setGenre('全部');
            }}
            className={`mt-[28px] h-[56px] px-[36px] rounded-[8px] text-[24px] font-semibold cursor-pointer border-0 tv-transition ${
              focusedZone === 'grid' && focusedIndex === 0
                ? 'bg-white text-[#0F1014]'
                : 'bg-[#00C060] text-[#0F1014] hover:bg-white'
            }`}
          >
            重置筛选条件
          </button>
        </div>
      )}
    </div>
  );
};
