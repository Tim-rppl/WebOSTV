export type NavTabId =
  | 'search'
  | 'home'
  | 'movie'
  | 'tv'
  | 'variety'
  | 'anime'
  | 'short'
  | 'sports'
  | 'history'
  | 'settings';

export type MediaCategory = 'movie' | 'tv' | 'variety' | 'anime' | 'short' | 'sports';

export interface PlayLine {
  id: string;
  name: string;
  protocol: 'm3u8' | 'hls' | 'backup';
  latencyMs: number;
  episodes: {
    index: number; // 1-based
    label: string;
    durationSec: number;
  }[];
}

export interface AlternateVersion {
  vodId: string;
  title: string;
  year: string;
  sourceName: string;
  remarks: string;
  matchScore: number;
}

export interface PosterTheme {
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  accentTint: string;
  motif: 'orbit' | 'arch' | 'noir' | 'wave' | 'peaks' | 'court' | 'stage' | 'grid';
  subtitle: string;
}

export interface MediaItem {
  id: string;
  title: string;
  subTitle?: string;
  category: MediaCategory;
  subCategory: string; // MacCMS sub-category, e.g. 国产剧 / 动作片 / 足球
  region: string;
  genres: string[];
  year: string;
  score?: number; // Douban score
  remarks: string; // e.g. 更新至第24集 / 1080P / 全36集
  updatedAt: string; // e.g. 2026-12-07 14:20
  isRecent24h?: boolean;
  isHot?: boolean;
  director: string;
  actors: string[];
  synopsis: string;
  image?: string; // Generated cinematic image path
  backdropImage?: string;
  imagePosition?: string;
  posterTheme: PosterTheme;
  lines: PlayLine[];
  sourceCount?: number;
  versions?: AlternateVersion[];
}

export interface HeroSlide {
  id: string;
  mediaId: string;
  tagline: string;
  badgeText: string;
  image: string;
  accentLabel: string;
}

export interface HistoryRecord {
  mediaId: string;
  episodeIndex: number; // 1-based
  episodeLabel: string;
  lineId: string;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface SkipConfig {
  introSec: number;
  outroSec: number;
}

export interface SourceSite {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  latencyMs: number | null;
  status: 'idle' | 'testing' | 'ok' | 'timeout';
}

export interface DomainRule {
  id: string;
  from: string;
  to: string;
  note: string;
}

export interface AppSettings {
  sources: SourceSite[];
  domainRules: DomainRule[];
  proxyUrl: string;
  doubanEnabled: boolean;
  preferredLine: 'm3u8' | 'speed' | 'backup';
  autoPlayNext: boolean;
  defaultSkipIntro: number;
  defaultSkipOutro: number;
  homeRows: {
    continueWatching: boolean;
    hotMovies: boolean;
    hotTv: boolean;
    hotVariety: boolean;
    hotAnime: boolean;
    recentUpdates: boolean;
  };
}

export type PageRoute =
  | { type: 'tab'; tab: NavTabId }
  | { type: 'detail'; mediaId: string }
  | { type: 'player'; mediaId: string; episodeIndex: number; lineId?: string; startSec?: number };

export interface DialogState {
  type: 'none' | 'exit' | 'cardActions' | 'versionMatch' | 'historyActions';
  mediaId?: string;
}
