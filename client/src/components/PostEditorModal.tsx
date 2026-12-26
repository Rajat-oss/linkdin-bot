import { useEffect, useRef, useState } from 'react';
import {
  drawPosterToCanvas,
  isoToLocalInput,
  localInputToIst,
} from '../constants';
import type { AccountKey, PostStatus, QueuePost } from '../types';

interface PostEditorModalProps {
  open: boolean;
  post: QueuePost | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (payload: Partial<QueuePost>, canvasEl: HTMLCanvasElement | null) => void;
  onDelete: (postId: string) => void;
  onDownloadPng: (post: QueuePost, canvasEl: HTMLCanvasElement | null) => void;
}

export default function PostEditorModal({
  open,
  post,
  isNew,
  onClose,
  onSave,
  onDelete,
  onDownloadPng,
}: PostEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [account, setAccount] = useState<AccountKey>('personal');
  const [day, setDay] = useState<number>(1);
  const [theme, setTheme] = useState<string>('');
  const [scheduledAt, setScheduledAt] = useState<string>('2026-12-26T09:30');
  const [content, setContent] = useState<string>('');
  const [hasPhoto, setHasPhoto] = useState<boolean>(false);

  const [themeStyle, setThemeStyle] = useState<string>('billboard');
  const [art3d, setArt3d] = useState<string>('per-d1');
  const [metric, setMetric] = useState<string>('');
  const [aspect, setAspect] = useState<string>('4:5');
  const [headline, setHeadline] = useState<string>('');
  const [subline, setSubline] = useState<string>('');
  const [footer, setFooter] = useState<string>('Cikka Club');
  const [kicker, setKicker] = useState<string>('');

  useEffect(() => {
    if (!open || !post) return;
    setAccount(post.account || 'personal');
    setDay(Number(post.day) || 1);
    setTheme(post.theme || '');
    setScheduledAt(isoToLocalInput(post.scheduledAt));
    setContent(post.content || '');
    setHasPhoto(Boolean(post.hasPhoto));

    const v = post.visual || {};
    const resolvedTheme = v.chartId || (v.posterType === 'fact-chart' ? 'fact-market-share' : '') || v.themeStyle || 'billboard';
    setThemeStyle(resolvedTheme);
    setArt3d(v.art3d !== undefined ? v.art3d : (post.id?.startsWith('cmp') ? 'cmp-03' : 'per-d1'));
    setMetric(v.metric || '');
    setAspect(v.aspect || '4:5');
    setHeadline(v.headline || '');
    setSubline(v.subline || '');
    setFooter(v.footer !== undefined ? v.footer : (post.account === 'company' ? 'Cikka Club' : ''));
    setKicker(v.kicker || '');
  }, [open, post]);

  const draftPost: QueuePost = {
    ...(post || { id: 'new', status: 'draft' }),
    account,
    day: Number(day),
    theme,
    scheduledAt: localInputToIst(scheduledAt),
    content,
    hasPhoto,
    visual: {
      ...(themeStyle.startsWith('fact-')
        ? { posterType: 'fact-chart', chartId: themeStyle }
        : { posterType: undefined, chartId: undefined }),
      themeStyle,
      art3d,
      metric,
      aspect,
      headline,
      subline,
      footer,
      kicker,
    },
  };

  useEffect(() => {
    if (open && hasPhoto && canvasRef.current) {
      drawPosterToCanvas(canvasRef.current, draftPost);
    }
  });

  if (!open || !post) return null;

  const handleSave = (status: PostStatus) => {
    onSave(
      {
        account,
        day: Number(day),
        theme,
        scheduledAt: localInputToIst(scheduledAt),
        content,
        hasPhoto,
        status,
        visual: draftPost.visual,
      },
      canvasRef.current
    );
  };

  return (
    <div
      className="modal-backdrop open"
      id="editorModal"
      onClick={(e) => {
        if ((e.target as HTMLElement).id === 'editorModal') onClose();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <h3 id="editorTitle">{isNew ? 'New LinkedIn Post' : `Edit ${post.id}`}</h3>
          <button className="btn btn-sm btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="modal-body">
          <div className="editor-split">
            <div>
              <div className="field-row">
                <div className="field">
                  <label>Account</label>
                  <select value={account} onChange={(e) => setAccount(e.target.value as AccountKey)}>
                    <option value="personal">Sujal Choubisa (/in/schoubisa)</option>
                    <option value="company">Cikka Club (/company/cikkaclub)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Day (1–7)</label>
                  <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>Day {d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Topic / Label</label>
                  <input type="text" placeholder="Post label" value={theme} onChange={(e) => setTheme(e.target.value)} />
                </div>
                <div className="field">
                  <label>Scheduled Date &amp; Time (IST)</label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Post Copy</span>
                  <span style={{ fontFamily: 'var(--mono)', color: 'var(--ink-3)', fontWeight: 400 }}>
                    {content.length} / 3000
                  </span>
                </label>
                <textarea value={content} onChange={(e) => setContent(e.target.value)} />
              </div>

              <div className="setting-row" style={{ marginBottom: 0 }}>
                <div>
                  <strong>Attach Ultra-HD 3D Visual Poster</strong>
                  <span>2160×2700 Cinema-4D billboard render synced with post</span>
                </div>
                <input
                  type="checkbox"
                  checked={hasPhoto}
                  onChange={(e) => setHasPhoto(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#09090b', cursor: 'pointer' }}
                />
              </div>
            </div>

            <div id="visualEditorPane" style={{ opacity: hasPhoto ? 1 : 0.45, pointerEvents: hasPhoto ? 'auto' : 'none' }}>
              <div className="preview-box">
                <canvas
                  ref={canvasRef}
                  width={2160}
                  height={aspect === '1:1' ? 2160 : 2700}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 }}>
                  <span style={{ fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
                    {aspect === '1:1' ? '2160 × 2160 Square PNG' : '2160 × 2700 Ultra-HD PNG'}
                  </span>
                  <button className="btn btn-sm" onClick={() => onDownloadPng(draftPost, canvasRef.current)}>
                    Download PNG
                  </button>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Theme &amp; Surface Pattern</label>
                  <select value={themeStyle} onChange={(e) => setThemeStyle(e.target.value)}>
                    <option value="billboard">Cikka 3D Billboard (Clean)</option>
                    <option value="fact-market-share">Real Chart · Nov 2026 UPI Share &amp; 30% Cap (Logos)</option>
                    <option value="fact-cc-vs-dc">Real Chart · 2026 Credit ₹24L Cr vs Debit Slump</option>
                    <option value="fact-sbi-revenue">Real Chart · SBI Card Q2 FY27 (+75% PAT Mix)</option>
                    <option value="fact-nocost-emi">Real Chart · ₹60k “No-Cost EMI” Real Cost</option>
                    <option value="fact-rupay-upi">Real Chart · RuPay 38% Volume vs 16% Value</option>
                    <option value="fact-upi-ticket">Real Chart · UPI Nov 2026 Record (824M/day)</option>
                  </select>
                </div>
                <div className="field">
                  <label>3D Studio Artwork</label>
                  <select value={art3d} onChange={(e) => setArt3d(e.target.value)}>
                    <option value="per-d1">Fanned Titanium Metal Cards (Light)</option>
                    <option value="per-d3">Smoked Glass vs Optical Crystal (Light)</option>
                    <option value="per-d5">Stacked Titanium + Glass Slabs (Light)</option>
                    <option value="per-d7">Chrome &amp; Amethyst Rings (Light)</option>
                    <option value="cmp-03">Obsidian Titanium Card Slicing Glass (Dark)</option>
                    <option value="cmp-06">Empty iPhone on Matte Pedestal (Aura)</option>
                    <option value="cmp-09">Keynote Cobalt Upright Empty iPhone</option>
                    <option value="cmp-12">Swiss Knurled Titanium Vault Dial (Dark)</option>
                    <option value="cmp-15">7 Crystal Violet Glass Pillars (Light)</option>
                    <option value="cmp-18">Liquid Chrome &amp; Violet Ribbon (Dark)</option>
                    <option value="">Pure Pattern &amp; Gradient Only</option>
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Hero Metric</label>
                  <input type="text" value={metric} onChange={(e) => setMetric(e.target.value)} />
                </div>
                <div className="field">
                  <label>Aspect Ratio</label>
                  <select value={aspect} onChange={(e) => setAspect(e.target.value)}>
                    <option value="4:5">4:5 Portrait (2160×2700)</option>
                    <option value="1:1">1:1 Square (2160×2160)</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Headline</label>
                <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} />
              </div>

              <div className="field">
                <label>Subline</label>
                <input type="text" value={subline} onChange={(e) => setSubline(e.target.value)} />
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Footer (Company Only)</label>
                  <input type="text" placeholder="Cikka Club" value={footer} onChange={(e) => setFooter(e.target.value)} />
                </div>
                <div className="field">
                  <label>Optional Note</label>
                  <input type="text" value={kicker} onChange={(e) => setKicker(e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          {!isNew ? (
            <button className="btn btn-sm btn-danger" onClick={() => onDelete(post.id)}>
              Delete
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-sm" onClick={() => handleSave('draft')}>
              Save Draft
            </button>
            <button className="btn btn-sm btn-black" onClick={() => handleSave('confirmed')}>
              Save &amp; Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
