import React, { useEffect, useState } from 'react';
import { NAV_TABS } from '../data/catalog';
import { NavTabId } from '../types/tv';

interface TopNavProps {
  activeTab: NavTabId;
  focusedZone: string;
  focusedNavIndex: number;
  onSelectTab: (tab: NavTabId, index: number) => void;
  onFocusNav: (index: number) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  focusedZone,
  focusedNavIndex,
  onSelectTab,
  onFocusNav,
}) => {
  const [clock, setClock] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setClock(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const isNavFocused = focusedZone === 'nav';

  return (
    <header
      className={`h-[100px] w-full px-[80px] pt-[12px] flex items-center justify-between shrink-0 tv-transition ${
        isNavFocused ? 'opacity-100' : 'opacity-60 hover:opacity-100'
      }`}
    >
      {/* Left: Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab('home', 1)}
        className="text-[32px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
      >
        极光影视
      </button>

      {/* Center: 10 TV Channels in exact spec order */}
      <nav className="flex items-center" aria-label="主导航">
        {NAV_TABS.map((tab, idx) => {
          const isActive = activeTab === tab.id;
          const isFocused = isNavFocused && focusedNavIndex === idx;
          return (
            <button
              key={tab.id}
              type="button"
              data-focusable="true"
              onMouseEnter={() => onFocusNav(idx)}
              onClick={() => onSelectTab(tab.id, idx)}
              className={`relative px-[20px] py-[10px] text-[30px] leading-none rounded-[8px] whitespace-nowrap shrink-0 cursor-pointer border-0 tv-transition ${
                idx > 0 ? 'ml-[8px]' : ''
              } ${
                isFocused
                  ? 'bg-white text-[#0F1014] font-bold'
                  : isActive
                    ? 'bg-transparent text-white font-bold'
                    : 'bg-transparent text-[#A8ABB3] font-normal hover:text-white'
              }`}
            >
              {tab.label}
              {isActive && !isFocused && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-[-4px] w-[32px] h-[4px] rounded-[2px] bg-[#00C060]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Live Clock */}
      <div className="text-[26px] font-medium text-[#A8ABB3] tabular-nums whitespace-nowrap shrink-0">
        {clock}
      </div>
    </header>
  );
};
