import React, { useMemo, useRef, useState } from 'react';
import { Delete, Keyboard, Search as SearchIcon, Trash2 } from 'lucide-react';
import { HOT_SEARCH_TITLES, MEDIA_CATALOG } from '../data/catalog';
import { lookupPinyinCandidates } from '../data/pinyinDict';
import { PosterCard } from './PosterCard';

interface SearchPageProps {
  searchHistory: string[];
  focusedZone: string; // 'nav' | 'candidates' | 'keypad' | 'results' | 'syskey'
  focusedIndex: number;
  onFocusItem: (zone: string, index: number) => void;
  onOpenDetail: (mediaId: string) => void;
  onAddSearchHistory: (term: string) => void;
  onClearSearchHistory: () => void;
  onToast: (msg: string) => void;
}

const LETTERS_GRID = [
  'A', 'B', 'C', 'D', 'E', 'F',
  'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R',
  'S', 'T', 'U', 'V', 'W', 'X',
  'Y', 'Z', '删除', '清空', '123', '空格',
];

const NUMBERS_GRID = [
  '1', '2', '3', '4', '5', '6',
  '7', '8', '9', '0', '·', '：',
  '第', '季', '集', '部', '年', '版',
  '电', '影', '剧', '新', '高', '分',
  'ABC', '删除', '清空', '空格', '回退', '搜索',
];

export const SearchPage: React.FC<SearchPageProps> = ({
  searchHistory,
  focusedZone,
  focusedIndex,
  onFocusItem,
  onOpenDetail,
  onAddSearchHistory,
  onClearSearchHistory,
  onToast,
}) => {
  const [confirmedQuery, setConfirmedQuery] = useState('');
  const [pinyinBuffer, setPinyinBuffer] = useState('');
  const [numMode, setNumMode] = useState(false);
  const [showSystemInput, setShowSystemInput] = useState(false);
  const [candidatePage, setCandidatePage] = useState(0);
  const systemInputRef = useRef<HTMLInputElement>(null);

  const knownTitles = useMemo(
    () => [...MEDIA_CATALOG.map((m) => m.title), ...HOT_SEARCH_TITLES, ...searchHistory],
    [searchHistory]
  );

  const allCandidates = useMemo(
    () => lookupPinyinCandidates(pinyinBuffer, confirmedQuery, knownTitles),
    [pinyinBuffer, confirmedQuery, knownTitles]
  );

  const visibleCandidates = useMemo(() => {
    const start = candidatePage * 8;
    return allCandidates.slice(start, start + 8);
  }, [allCandidates, candidatePage]);

  const effectiveQuery = confirmedQuery.trim();

  const searchResults = useMemo(() => {
    if (!effectiveQuery) return [];
    const q = effectiveQuery.toLowerCase();
    const matched = MEDIA_CATALOG.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.subTitle && m.subTitle.toLowerCase().includes(q)) ||
        m.actors.some((a) => a.toLowerCase().includes(q)) ||
        m.director.toLowerCase().includes(q)
    );
    // Spec sort: Exact match > Prefix match > Contains match > UpdatedAt
    return matched.sort((a, b) => {
      const scoreTitle = (t: string) => {
        const lt = t.toLowerCase();
        if (lt === q) return 3;
        if (lt.startsWith(q)) return 2;
        if (lt.includes(q)) return 1;
        return 0;
      };
      const diff = scoreTitle(b.title) - scoreTitle(a.title);
      if (diff !== 0) return diff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [effectiveQuery]);

  const handleSelectCandidate = (hanzi: string) => {
    const next = confirmedQuery + hanzi;
    setConfirmedQuery(next);
    setPinyinBuffer('');
    setCandidatePage(0);
    onAddSearchHistory(next);
  };

  const handleKeyPress = (key: string) => {
    if (key === '删除' || key === '回退') {
      if (pinyinBuffer.length > 0) {
        setPinyinBuffer((p) => p.slice(0, -1));
        setCandidatePage(0);
      } else if (confirmedQuery.length > 0) {
        setConfirmedQuery((q) => q.slice(0, -1));
      }
      return;
    }
    if (key === '清空') {
      setPinyinBuffer('');
      setConfirmedQuery('');
      setCandidatePage(0);
      return;
    }
    if (key === '123') {
      setNumMode(true);
      setPinyinBuffer('');
      return;
    }
    if (key === 'ABC') {
      setNumMode(false);
      return;
    }
    if (key === '空格') {
      if (visibleCandidates.length > 0) {
        handleSelectCandidate(visibleCandidates[0]);
      } else {
        setConfirmedQuery((q) => q + ' ');
      }
      return;
    }
    if (key === '搜索') {
      if (effectiveQuery) onAddSearchHistory(effectiveQuery);
      return;
    }

    if (!numMode && /^[A-Z]$/.test(key)) {
      setPinyinBuffer((p) => (p.length < 10 ? p + key.toLowerCase() : p));
      setCandidatePage(0);
    } else {
      // Numbers or direct Chinese shortcuts
      const next = confirmedQuery + key;
      setConfirmedQuery(next);
      onAddSearchHistory(next);
    }
  };

  const handleQuickTerm = (term: string) => {
    setConfirmedQuery(term);
    setPinyinBuffer('');
    onAddSearchHistory(term);
  };

  const keys = numMode ? NUMBERS_GRID : LETTERS_GRID;

  return (
    <div className="flex-1 w-full px-[80px] pt-[12px] pb-[48px] flex overflow-hidden">
      {/* LEFT PANEL: Built-in Pinyin IME Keyboard (540px wide) */}
      <div className="w-[540px] shrink-0 pr-[44px] flex flex-col">
        {/* Input Display Box */}
        <div className="h-[72px] px-[22px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between border border-white/10">
          <div className="flex items-center overflow-hidden text-[28px] leading-none">
            <SearchIcon size={26} className="text-[#6B6F78] mr-[14px] shrink-0" />
            {confirmedQuery || pinyinBuffer ? (
              <div className="flex items-center truncate">
                <span className="text-white font-semibold">{confirmedQuery}</span>
                {pinyinBuffer && (
                  <span className="ml-[4px] text-[#A8ABB3] underline decoration-[#00C060] decoration-2 underline-offset-4">
                    {pinyinBuffer}
                  </span>
                )}
                <span className="ml-[2px] inline-block w-[3px] h-[28px] bg-[#00C060] animate-pulse" />
              </div>
            ) : (
              <span className="text-[#6B6F78] text-[24px]">拼音首字母或全拼，如 qing → 庆</span>
            )}
          </div>
          {(confirmedQuery || pinyinBuffer) && (
            <button
              type="button"
              onClick={() => handleKeyPress('清空')}
              className="text-[20px] text-[#A8ABB3] hover:text-white bg-transparent border-0 cursor-pointer shrink-0 ml-[8px]"
            >
              清空
            </button>
          )}
        </div>

        {/* Candidate Bar (8 chars per row, scrollable) */}
        <div className="mt-[18px] h-[64px] px-[10px] rounded-[10px] bg-[#1C1E24] flex items-center justify-between">
          {visibleCandidates.length > 0 ? (
            <>
              <div className="flex items-center">
                {visibleCandidates.map((ch, idx) => {
                  const isFocused = focusedZone === 'candidates' && focusedIndex === idx;
                  return (
                    <button
                      key={`${ch}-${idx}`}
                      type="button"
                      data-focusable="true"
                      onMouseEnter={() => onFocusItem('candidates', idx)}
                      onClick={() => handleSelectCandidate(ch)}
                      className={`w-[50px] h-[48px] rounded-[8px] text-[26px] font-medium flex items-center justify-center cursor-pointer border-0 tv-transition ${
                        idx > 0 ? 'ml-[6px]' : ''
                      } ${
                        isFocused
                          ? 'bg-white text-[#0F1014] font-bold'
                          : idx === 0
                            ? 'bg-[#00C060]/18 text-[#00C060] hover:bg-white hover:text-[#0F1014]'
                            : 'bg-transparent text-white hover:bg-white/12'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
              {allCandidates.length > 8 && (
                <button
                  type="button"
                  onClick={() =>
                    setCandidatePage((p) => ((p + 1) * 8 < allCandidates.length ? p + 1 : 0))
                  }
                  className="px-[10px] py-[6px] rounded-[6px] bg-white/10 text-[20px] text-[#A8ABB3] hover:text-white border-0 cursor-pointer"
                >
                  翻页
                </button>
              )}
            </>
          ) : (
            <div className="px-[12px] text-[20px] text-[#6B6F78]">
              {pinyinBuffer
                ? '无匹配候选字，请按删除调整拼音'
                : '点选下方字母输入拼音，支持前缀与词组联想（例：qing + yu + nian）'}
            </div>
          )}
        </div>

        {/* 6-column Keypad (72x72px keys, 12px gap) */}
        <div className="mt-[20px] grid grid-cols-6 gap-[12px]">
          {keys.map((key, idx) => {
            const isFocused = focusedZone === 'keypad' && focusedIndex === idx;
            const isAction = ['删除', '清空', '123', 'ABC', '空格', '回退', '搜索'].includes(key);
            return (
              <button
                key={`${key}-${idx}`}
                type="button"
                data-focusable="true"
                onMouseEnter={() => onFocusItem('keypad', idx)}
                onClick={() => handleKeyPress(key)}
                className={`w-[72px] h-[72px] rounded-[8px] flex items-center justify-center cursor-pointer border-0 tv-transition ${
                  isAction ? 'text-[22px] font-medium' : 'text-[28px] font-semibold'
                } ${
                  isFocused
                    ? 'bg-white text-[#0F1014] font-bold scale-105'
                    : isAction
                      ? 'bg-[#262932] text-[#A8ABB3] hover:bg-[#323642] hover:text-white'
                      : 'bg-[#1C1E24] text-white hover:bg-[#2A2E38]'
                }`}
              >
                {key === '删除' ? <Delete size={26} /> : key}
              </button>
            );
          })}
        </div>

        {/* System Keyboard Compatibility Button (LG ThinQ / real <input>) */}
        <div className="mt-[24px]">
          <button
            type="button"
            data-focusable="true"
            onMouseEnter={() => onFocusItem('syskey', 0)}
            onClick={() => {
              setShowSystemInput((s) => !s);
              setTimeout(() => systemInputRef.current?.focus(), 60);
              onToast('已唤起系统键盘输入框（支持电脑键盘 / LG ThinQ 直接输入）');
            }}
            className={`w-full h-[56px] px-[20px] rounded-[8px] flex items-center justify-center text-[22px] font-medium cursor-pointer border-0 tv-transition ${
              focusedZone === 'syskey'
                ? 'bg-white text-[#0F1014] font-semibold'
                : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
            }`}
          >
            <Keyboard size={22} className="mr-[10px]" />
            {showSystemInput ? '隐藏系统键盘输入框' : '用系统键盘输入（兼容 LG ThinQ）'}
          </button>

          {showSystemInput && (
            <input
              ref={systemInputRef}
              type="text"
              value={confirmedQuery}
              onChange={(e) => {
                setConfirmedQuery(e.target.value);
                setPinyinBuffer('');
              }}
              placeholder="直接输入片名，如：庆余年、繁花、2046"
              className="mt-[12px] w-full h-[56px] px-[18px] rounded-[8px] bg-[#0F1014] border-2 border-[#00C060] text-white text-[24px] focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Hot Searches & History (empty) OR 4-Column Results Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar pl-[36px] border-l border-white/10">
        {!effectiveQuery ? (
          <div>
            {/* Search History */}
            <div className="mb-[44px]">
              <div className="flex items-center justify-between mb-[20px]">
                <h2 className="text-[28px] font-bold text-white">搜索历史</h2>
                {searchHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearSearchHistory}
                    className="flex items-center text-[22px] text-[#A8ABB3] hover:text-white bg-transparent border-0 cursor-pointer"
                  >
                    <Trash2 size={20} className="mr-[8px]" />
                    清空历史
                  </button>
                )}
              </div>

              {searchHistory.length > 0 ? (
                <div className="flex flex-wrap gap-[14px]">
                  {searchHistory.map((term, idx) => {
                    const isFocused = focusedZone === 'results' && focusedIndex === idx;
                    return (
                      <button
                        key={term}
                        type="button"
                        data-focusable="true"
                        onMouseEnter={() => onFocusItem('results', idx)}
                        onClick={() => handleQuickTerm(term)}
                        className={`h-[54px] px-[24px] rounded-[8px] text-[24px] cursor-pointer border-0 tv-transition ${
                          isFocused
                            ? 'bg-white text-[#0F1014] font-semibold'
                            : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
                        }`}
                      >
                        {term}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[22px] text-[#6B6F78]">暂无搜索历史</div>
              )}
            </div>

            {/* Hot Search (12 Douban Hot Titles) */}
            <div>
              <div className="flex items-baseline mb-[20px]">
                <h2 className="text-[28px] font-bold text-white">大家都在搜</h2>
                <span className="ml-[16px] text-[20px] text-[#6B6F78]">
                  豆瓣热榜片名 · 无需打字点击即搜
                </span>
              </div>

              <div className="grid grid-cols-3 gap-[16px]">
                {HOT_SEARCH_TITLES.map((title, idx) => {
                  const slotIdx = searchHistory.length + idx;
                  const isFocused = focusedZone === 'results' && focusedIndex === slotIdx;
                  return (
                    <button
                      key={title}
                      type="button"
                      data-focusable="true"
                      onMouseEnter={() => onFocusItem('results', slotIdx)}
                      onClick={() => handleQuickTerm(title)}
                      className={`h-[64px] px-[20px] rounded-[10px] flex items-center text-left cursor-pointer border-0 tv-transition ${
                        isFocused
                          ? 'bg-white text-[#0F1014] font-bold'
                          : 'bg-[#1C1E24] text-white hover:bg-[#262932]'
                      }`}
                    >
                      <span
                        className={`w-[34px] text-[24px] font-bold tabular-nums shrink-0 ${
                          isFocused
                            ? 'text-[#0F1014]'
                            : idx < 3
                              ? 'text-[#00C060]'
                              : 'text-[#6B6F78]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[24px] truncate">{title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-baseline justify-between mb-[24px]">
              <div className="flex items-baseline">
                <h2 className="text-[28px] font-bold text-white">
                  “{effectiveQuery}” 的搜索结果
                </h2>
                <span className="ml-[16px] text-[22px] text-[#00C060] tabular-nums">
                  共 {searchResults.length} 部
                </span>
              </div>
              <span className="text-[20px] text-[#6B6F78]">
                已聚合 3 个如意资源站 · 同名影片自动合并
              </span>
            </div>

            {searchResults.length > 0 ? (
              <div className="grid grid-cols-4 gap-x-[24px] gap-y-[32px] pt-[12px] pl-[10px]">
                {searchResults.map((item, idx) => (
                  <PosterCard
                    key={item.id}
                    item={item}
                    isFocused={focusedZone === 'results' && focusedIndex === idx}
                    onFocus={() => onFocusItem('results', idx)}
                    onClick={() => onOpenDetail(item.id)}
                    subtitleOverride={`${item.year} · ${item.subCategory} · ${item.sourceCount || 1} 源`}
                  />
                ))}
              </div>
            ) : (
              <div className="h-[520px] flex flex-col items-center justify-center rounded-[12px] bg-[#1C1E24]/60">
                <p className="text-[28px] text-[#A8ABB3]">资源站暂无 “{effectiveQuery}” 相关影片</p>
                <p className="mt-[10px] text-[22px] text-[#6B6F78]">
                  请检查汉字是否准确，或点击下方按钮清空关键词重搜
                </p>
                <button
                  type="button"
                  onClick={() => handleKeyPress('清空')}
                  className="mt-[28px] h-[56px] px-[36px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[24px] font-semibold cursor-pointer border-0 hover:bg-white tv-transition"
                >
                  清空重搜
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
