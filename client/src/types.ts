export type AccountKey = 'personal' | 'company';
export type PostStatus = 'draft' | 'confirmed' | 'posted';
export type WorkspaceView = 'feed' | 'table' | 'gallery' | 'studio' | 'manual' | 'settings';

export interface AccountInfo {
  id: AccountKey;
  name: string;
  handle: string;
  url: string;
  cadenceLabel: string;
  avatarInitials: string;
}

export interface VisualSpec {
  posterType?: string;
  chartId?: string;
  themeStyle?: string;
  art3d?: string;
  metric?: string;
  aspect?: string;
  headline?: string;
  subline?: string;
  footer?: string;
  kicker?: string;
  badge?: string;
}

export interface QueuePost {
  id: string;
  sequence?: number;
  day: number;
  slotLabel?: string;
  account: AccountKey;
  theme: string;
  status: PostStatus;
  hasPhoto: boolean;
  photoReason?: string;
  scheduledAt: string;
  content: string;
  visual?: VisualSpec | null;
  imageFile?: string | null;
  studioImageAsset?: string | null;
  postedAt?: string | null;
  linkedinPostUrn?: string | null;
  lastError?: string | null;
  updatedAt?: string;
}

export interface LogEntry {
  ts: string;
  level: string;
  message: string;
}

export interface QueueData {
  version?: number;
  startDate: string;
  timezone?: string;
  bot?: { enabled?: boolean; dryRun?: boolean };
  posts: QueuePost[];
  logs: LogEntry[];
}

export interface PublicEnv {
  dryRun: boolean;
  clientId?: string;
  personUrn?: string;
  organizationUrn?: string;
  redirectUri?: string;
  hasAccessToken?: boolean;
  tokenExpiresAt?: string | null;
  personalReady?: boolean;
  companyReady?: boolean;
}

export interface StudioPost {
  id: string;
  theme: string;
  variant?: string;
  title: string;
  account: AccountKey;
  kicker?: string;
  headline: string;
  subline?: string;
  cta?: string;
  footerLeft?: string;
  card1Title?: string;
  card1Body?: string;
  card2Title?: string;
  card2Body?: string;
  sideLeftTop?: string;
  sideLeftBot?: string;
  sideRightTop?: string;
  sideRightBot?: string;
  caption?: string;
}

export interface StudioThemeInfo {
  id: string;
  name: string;
  dot: string;
}

export interface StudioState {
  subview: 'gallery' | 'editor';
  themeFilter: string;
  slotFilter: string;
  search: string;
  leftTheme: string;
  leftSearch: string;
  screenMode: 'guide' | 'blank';
  screenBg: string;
  posts: StudioPost[];
  selectedId: string | null;
  uploadedImages: Record<string, (HTMLImageElement | null)[]>;
  uploadedDataUrls: Record<string, (string | null)[]>;
  panZoom: Record<string, { zoom: number; panY: number }>;
}

export interface FilterState {
  day: string;
  account: 'all' | AccountKey;
  status: 'all' | 'draft' | 'confirmed' | 'photo' | 'text';
  view: WorkspaceView;
  search: string;
}

declare global {
  interface Window {
    CIKKABRAND?: {
      sujalPfp?: string;
      cikkaPfp?: string;
      cikkaMark?: string;
      realLogos?: Record<string, string>;
    };
    CIKKABRAND_READY?: Promise<void>;
    CIKKASTUDIO_3D_READY?: Promise<void>;
    CIKKASTUDIO_POSTS?: StudioPost[];
    CIKKASTUDIO_THEMES?: StudioThemeInfo[];
    CikkaPosterEngine?: {
      drawPoster: (canvas: HTMLCanvasElement, post: QueuePost) => void;
    };
    CikkaStudioRenderer?: {
      renderStudioPost: (
        canvas: HTMLCanvasElement,
        post: StudioPost,
        opts: {
          scale?: number;
          screenMode?: string;
          screenBg?: string;
          screens?: (HTMLImageElement | null)[];
          screenPanY?: number;
          screenZoom?: number;
        }
      ) => void;
    };
  }
}
