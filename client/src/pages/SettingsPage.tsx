import { useEffect, useState } from 'react';
import type { LogEntry, PublicEnv } from '../types';

interface SettingsPageProps {
  connected: boolean;
  schedulerRunning: boolean;
  env: PublicEnv;
  logs: LogEntry[];
  onToggleScheduler: () => void;
  onRunTick: () => void;
  onSaveSettings: (payload: {
    dryRun: boolean;
    clientId: string;
    clientSecret: string;
    personUrn: string;
    organizationUrn: string;
    accessToken: string;
  }) => void;
  onConnectOAuth: () => void;
  onVerifyToken: () => void;
  onImportJson: (file: File) => void;
  onResetTemplates: () => void;
}

export default function SettingsPage({
  connected,
  schedulerRunning,
  env,
  logs,
  onToggleScheduler,
  onRunTick,
  onSaveSettings,
  onConnectOAuth,
  onVerifyToken,
  onImportJson,
  onResetTemplates,
}: SettingsPageProps) {
  const [dryRun, setDryRun] = useState(env.dryRun !== false);
  const [clientId, setClientId] = useState(env.clientId || '');
  const [clientSecret, setClientSecret] = useState('');
  const [personUrn, setPersonUrn] = useState(env.personUrn || '');
  const [organizationUrn, setOrganizationUrn] = useState(env.organizationUrn || '');
  const [accessToken, setAccessToken] = useState('');

  useEffect(() => {
    setDryRun(env.dryRun !== false);
    setClientId(env.clientId || '');
    setPersonUrn(env.personUrn || '');
    setOrganizationUrn(env.organizationUrn || '');
    // Only when a saved value changes: the 15s refresh must not undo unsaved edits.
  }, [env.dryRun, env.clientId, env.personUrn, env.organizationUrn]);

  const daysLeft = env.tokenExpiresAt
    ? Math.floor((Date.parse(env.tokenExpiresAt) - Date.now()) / 86400000)
    : null;

  const handleSave = () => {
    onSaveSettings({
      dryRun,
      clientId,
      clientSecret,
      personUrn,
      organizationUrn,
      accessToken,
    });
    setClientSecret('');
    setAccessToken('');
  };

  return (
    <section id="settingsView">
      <div className="settings-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>LinkedIn REST API &amp; OAuth 2.0</h3>
            <span className={`pill ${connected ? 'confirmed' : ''}`} id="settingsConnPill">
              {connected ? (env.dryRun ? 'CONNECTED · DRY' : 'CONNECTED · LIVE') : 'OFFLINE'}
            </span>
          </div>
          <div className="panel-body">
            <div className="setting-row" id="botConnectionBanner" style={{ display: 'block', fontSize: 12, lineHeight: 1.6 }}>
              {connected ? (
                <>
                  <strong>Connected to bot server</strong> (<code>{window.location.origin}</code>).
                  <br />
                  Personal <code>/in/schoubisa</code>:{' '}
                  <strong>{env.personalReady ? 'Ready' : 'Needs OAuth Token'}</strong> · Company{' '}
                  <code>/company/cikkaclub</code>:{' '}
                  <strong>{env.companyReady ? 'Ready' : 'Needs Org URN & Token'}</strong>
                </>
              ) : (
                <>
                  <strong>Backend Offline:</strong> Start the Node.js server (<code>npm start</code> or{' '}
                  <code>start-bot.bat</code>) to enable live LinkedIn API posting and scheduled execution.
                </>
              )}
            </div>

            {daysLeft !== null && (
              <div className={daysLeft < 7 ? 'error-banner' : 'setting-row'} style={{ fontSize: 12 }}>
                {daysLeft < 0
                  ? 'LinkedIn access has expired. Click Connect LinkedIn OAuth to reconnect.'
                  : `LinkedIn access expires in ${daysLeft} days (${new Date(env.tokenExpiresAt!).toLocaleDateString('en-IN')}).${daysLeft < 7 ? ' Reconnect now.' : ''}`}
              </div>
            )}

            <div className="setting-row">
              <div>
                <strong>Auto-Publishing Scheduler</strong>
                <span>Only publishes Confirmed posts when their IST timestamp arrives.</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-sm" disabled={!connected} onClick={onRunTick}>
                  Run Check
                </button>
                <button className="btn btn-sm btn-black" disabled={!connected} onClick={onToggleScheduler}>
                  {schedulerRunning ? 'Pause Bot' : 'Start Bot'}
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <strong>Safe Dry-Run Mode</strong>
                <span>Simulate LinkedIn publishing without posting to live feeds.</span>
              </div>
              <input
                type="checkbox"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#09090b', cursor: 'pointer' }}
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label>LinkedIn App Client ID</label>
                <input
                  type="text"
                  placeholder="Paste Client ID"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                />
              </div>
              <div className="field">
                <label>LinkedIn App Client Secret</label>
                <input
                  type="password"
                  placeholder="Leave blank to keep existing"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                />
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Personal Person URN (/in/schoubisa)</label>
                <input
                  type="text"
                  placeholder="urn:li:person:XXXXXXXX"
                  value={personUrn}
                  onChange={(e) => setPersonUrn(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Company Org URN (/company/cikkaclub)</label>
                <input
                  type="text"
                  placeholder="urn:li:organization:12345678"
                  value={organizationUrn}
                  onChange={(e) => setOrganizationUrn(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label>Direct OAuth Access Token (optional)</label>
              <input
                type="password"
                placeholder={env.hasAccessToken ? 'Token saved (paste new token to replace)' : 'Paste Bearer token or use OAuth below'}
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className="btn btn-black" disabled={!connected} onClick={handleSave}>
                Save Credentials
              </button>
              <button className="btn" disabled={!connected} onClick={onConnectOAuth}>
                Connect LinkedIn OAuth ↗
              </button>
              <button className="btn" disabled={!connected} onClick={onVerifyToken}>
                Verify Token
              </button>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Runtime Activity Logs</h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                Import JSON
                <input
                  type="file"
                  accept="application/json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportJson(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button className="btn btn-sm" onClick={onResetTemplates}>
                Reset 7-Day
              </button>
            </div>
          </div>
          <div className="panel-body">
            <div className="log-box" id="botLogsBox">
              {logs && logs.length ? (
                logs.slice(0, 40).map((l, idx) => (
                  <div className={`log-item ${l.level || ''}`} key={idx}>
                    [{(l.ts || '').replace('T', ' ').slice(0, 19)}] {l.message}
                  </div>
                ))
              ) : (
                <div className="log-item">No activity logs yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
