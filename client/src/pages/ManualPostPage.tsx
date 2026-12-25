import { useState } from 'react';
import { apiFetch } from '../api';
import { ACCOUNTS } from '../constants';
import type { AccountKey, PublicEnv, QueueData } from '../types';

interface ManualPostPageProps {
  connected: boolean;
  env: PublicEnv;
  onSyncState: (queue: QueueData) => void;
  onShowToast: (msg: string) => void;
  onGoSettings: () => void;
}

export default function ManualPostPage({
  connected,
  env,
  onSyncState,
  onShowToast,
  onGoSettings,
}: ManualPostPageProps) {
  const [account, setAccount] = useState<AccountKey>('personal');
  const [content, setContent] = useState(
    'Testing Cikka Club automated LinkedIn publishing pipeline. 🚀'
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    ok: boolean;
    urn?: string;
    dryRun?: boolean;
    error?: string;
    ts: string;
  } | null>(null);

  const accountReady = account === 'company' ? env.companyReady : env.personalReady;

  const handleImageSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(String(ev.target?.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (forceDryRun: boolean) => {
    if (!content.trim()) {
      onShowToast('Please write some post text first.');
      return;
    }
    setSubmitting(true);
    setLastResult(null);
    try {
      const res = await apiFetch<{
        ok: boolean;
        result: { dryRun: boolean; urn: string };
        state: { queue: QueueData };
      }>('/api/posts/manual-publish', {
        method: 'POST',
        body: JSON.stringify({
          account,
          content,
          dataUrl: imagePreview,
          forceDryRun,
        }),
      });
      onSyncState(res.state.queue);
      setLastResult({
        ok: true,
        urn: res.result.urn,
        dryRun: res.result.dryRun,
        ts: new Date().toLocaleTimeString(),
      });
      onShowToast(
        res.result.dryRun
          ? 'Dry-run test succeeded!'
          : 'Published live to LinkedIn!'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Publish failed';
      setLastResult({
        ok: false,
        error: msg,
        ts: new Date().toLocaleTimeString(),
      });
      onShowToast(`Publish failed: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="manualPostView">
      <div className="settings-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Manual LinkedIn Post Tester</h3>
            <span className={`pill ${accountReady ? 'confirmed' : ''}`}>
              {accountReady ? 'ACCOUNT READY' : 'NEEDS OAUTH / URN'}
            </span>
          </div>
          <div className="panel-body">
            {!accountReady && (
              <div className="setting-row" style={{ display: 'block', fontSize: 12, lineHeight: 1.6 }}>
                <strong>Account not connected yet:</strong> For live posting to{' '}
                <strong>{ACCOUNTS[account].name}</strong>, connect OAuth (and set URN if Company) in{' '}
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginLeft: 4 }}
                  onClick={onGoSettings}
                >
                  Settings →
                </button>
                . You can still run a <strong>Simulate Dry-Run</strong> test anytime.
              </div>
            )}

            <div className="field-row">
              <div className="field">
                <label>Target LinkedIn Account</label>
                <select value={account} onChange={(e) => setAccount(e.target.value as AccountKey)}>
                  <option value="personal">Personal · Sujal Choubisa (/in/schoubisa)</option>
                  <option value="company">Company · Cikka Club (/company/cikkaclub)</option>
                </select>
              </div>
              <div className="field">
                <label>Server Mode</label>
                <input
                  type="text"
                  readOnly
                  value={env.dryRun ? 'Safe Dry-Run Mode (DRY_RUN=true)' : 'Live Production Mode (DRY_RUN=false)'}
                />
              </div>
            </div>

            <div className="field">
              <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Post Content</span>
                <span style={{ fontFamily: 'var(--mono)', color: 'var(--ink-3)', fontWeight: 400 }}>
                  {content.length} / 3000
                </span>
              </label>
              <textarea
                style={{ minHeight: 160 }}
                placeholder="Write a test LinkedIn post..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Optional Image Attachment (PNG / JPG)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                  {imagePreview ? 'Change Image' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageSelect(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                {imagePreview && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setImagePreview(null)}
                  >
                    Remove Image
                  </button>
                )}
              </div>
              {imagePreview && (
                <div style={{ marginTop: 10 }}>
                  <img
                    src={imagePreview}
                    alt="Attachment preview"
                    style={{
                      maxWidth: 240,
                      maxHeight: 240,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      display: 'block',
                    }}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
              <button
                type="button"
                className="btn"
                disabled={!connected || submitting}
                onClick={() => handlePublish(true)}
              >
                {submitting ? 'Running...' : 'Simulate Dry-Run'}
              </button>
              <button
                type="button"
                className="btn btn-black"
                disabled={!connected || submitting}
                onClick={() => handlePublish(false)}
              >
                {submitting ? 'Publishing...' : 'Publish Live to LinkedIn'}
              </button>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Test Result &amp; Diagnostics</h3>
            <span className="pill">{lastResult ? (lastResult.ok ? 'SUCCESS' : 'ERROR') : 'READY'}</span>
          </div>
          <div className="panel-body">
            {!lastResult ? (
              <div style={{ fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.6 }}>
                Use <strong>Simulate Dry-Run</strong> to verify backend validation and image handling, or click{' '}
                <strong>Publish Live to LinkedIn</strong> after connecting OAuth in Settings to verify real API posting.
              </div>
            ) : lastResult.ok ? (
              <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
                <div className="pill confirmed" style={{ marginBottom: 10 }}>
                  {lastResult.dryRun ? 'DRY-RUN SIMULATED' : 'LIVE POST PUBLISHED'} · {lastResult.ts}
                </div>
                <div>
                  <strong>Target:</strong> {ACCOUNTS[account].name}
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 11.5, marginTop: 6, wordBreak: 'break-all' }}>
                  <strong>LinkedIn URN:</strong> {lastResult.urn}
                </div>
              </div>
            ) : (
              <div>
                <div className="error-banner" style={{ marginTop: 0 }}>
                  <strong>Failed at {lastResult.ts}:</strong> {lastResult.error}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
