import type { AccountInfo, AccountKey, QueuePost, StudioPost } from './types';

export const STORAGE_KEY = 'cikka_linkedin_bot_queue_v11';
export const STUDIO_STORAGE_KEY = 'cikka_post_studio_library_v5';
export const RAIL_KEY = 'cikka_sidebar_rail_collapsed_v1';

export const ACCOUNTS: Record<AccountKey, AccountInfo> = {
  personal: {
    id: 'personal',
    name: 'Sujal Choubisa',
    handle: 'schoubisa',
    url: 'https://www.linkedin.com/in/schoubisa/',
    cadenceLabel: '1 / 24h',
    avatarInitials: 'SC',
  },
  company: {
    id: 'company',
    name: 'Cikka Club',
    handle: 'cikkaclub',
    url: 'https://www.linkedin.com/company/cikkaclub',
    cadenceLabel: '5 / 2d',
    avatarInitials: 'CC',
  },
};

export const VARIANTS_BY_THEME: Record<string, { id: string; name: string }[]> = {
  ajopro: [
    { id: 'deep-pedestal', name: 'Deep Violet · 3D Pedestal' },
    { id: 'deep-coins', name: 'Deep Violet · Coin Towers' },
    { id: 'white-orbit', name: 'Clean White · Orbit Coins' },
    { id: 'lavender-slot', name: 'Soft Lavender · Bill Slot' },
    { id: 'lilac-terminal', name: 'Soft Lilac · Receipt POS' },
    { id: 'deep-phone', name: 'Deep Violet · Empty Phone' },
  ],
  incubonics: [
    { id: 'beams-up', name: 'White · Bottom Violet Pillars' },
    { id: 'diag-glow', name: 'White · Diagonal Soft Glow' },
    { id: 'vivid-card', name: 'Vivid Violet · Screen Card' },
    { id: 'obsidian-tilt', name: 'Obsidian Dark · 2 Screen Cards' },
    { id: 'obsidian-sheen', name: 'Obsidian Dark · 1 Screen Card' },
    { id: 'beams-full', name: 'White · Full Height Pillars' },
  ],
  budgeta: [{ id: 'obsidian-ribbon', name: 'Obsidian Chrome Ribbon · 2 Phones' }],
  vektora: [{ id: 'pastel-pedestal', name: 'Pastel Aura · Matte 3D Pedestal' }],
  expedier: [{ id: 'royal-cobalt', name: 'Royal Cobalt · Upright iPhone' }],
  payno: [{ id: 'fluted-chrome', name: 'Fluted Glass · Chrome Rail Phone' }],
};

export function addDaysIso(startDateStr: string, dayOffset: number): string {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dayOffset));
  return dt.toISOString().slice(0, 10);
}

export function formatDateShort(isoDateStr?: string): string {
  if (!isoDateStr) return '';
  const [y, m, d] = isoDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function formatDayTabShort(isoDateStr?: string): string {
  if (!isoDateStr) return '';
  const [y, m, d] = isoDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatIstPretty(isoStr?: string): string {
  if (!isoStr) return '';
  const [datePart, timeRest] = isoStr.split('T');
  const hhmm = (timeRest || '09:30').slice(0, 5);
  const [hh, mm] = hhmm.split(':').map(Number);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = ((hh + 11) % 12) + 1;
  return `${formatDateShort(datePart)} · ${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function isoToLocalInput(isoStr?: string): string {
  return isoStr ? isoStr.slice(0, 16) : '2026-12-26T09:30';
}

export function localInputToIst(val?: string): string {
  return val ? `${val.slice(0, 16)}:00+05:30` : '2026-12-26T09:30:00+05:30';
}

export function getSlotCountForLayout(theme: string, variant?: string, postId = ''): number {
  if (theme === 'budgeta') return 2;
  if (theme === 'vektora' || theme === 'expedier') return 1;
  if (theme === 'payno') return postId === 'pay-05' ? 1 : 0;
  if (theme === 'ajopro') return variant === 'deep-phone' ? 1 : 0;
  if (theme === 'incubonics') {
    if (variant === 'obsidian-tilt') return 2;
    if (variant === 'vivid-card' || variant === 'obsidian-sheen') return 1;
    return 0;
  }
  return 0;
}

export function drawPosterToCanvas(canvas: HTMLCanvasElement | null, post: QueuePost | null): void {
  if (!canvas || !post) return;
  if (window.CikkaPosterEngine?.drawPoster) {
    window.CikkaPosterEngine.drawPoster(canvas, post);
  }
}

export function renderStudioCanvas(
  canvas: HTMLCanvasElement | null,
  post: StudioPost | null,
  opts: {
    scale?: number;
    screenMode?: string;
    screenBg?: string;
    screens?: (HTMLImageElement | null)[];
    panZoom?: { zoom: number; panY: number };
  } = {}
): void {
  if (!window.CikkaStudioRenderer || !canvas || !post) return;
  window.CikkaStudioRenderer.renderStudioPost(canvas, post, {
    scale: opts.scale ?? 1,
    screenMode: opts.screenMode ?? 'guide',
    screenBg: opts.screenBg ?? '#F8FAFC',
    screens: opts.screens ?? [],
    screenPanY: opts.panZoom?.panY ?? 0,
    screenZoom: opts.panZoom?.zoom ?? 1,
  });
}
