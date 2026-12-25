import React, { useState } from 'react';
import { apiFetch } from '../api';

interface AuthPageProps {
  onSuccess: (user: { email: string }) => void;
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const [email, setEmail] = useState('sujal@cikka.club');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const brand = window.CIKKABRAND || {};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; user: { email: string } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--surface)',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'var(--white)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '28px 26px',
          boxShadow: '0 12px 32px rgba(9, 9, 11, 0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 20 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: '#09090b',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 700,
              fontSize: 13,
              overflow: 'hidden',
            }}
          >
            {brand.cikkaPfp ? (
              <img src={brand.cikkaPfp} alt="Cikka Club" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              'CK'
            )}
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--ink)' }}>
              Cikka Club · LinkedIn Bot
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>Sign in to manage queue &amp; auto-publishing</div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="authEmail">Email Address</label>
            <input
              id="authEmail"
              type="email"
              required
              autoComplete="username"
              placeholder="sujal@cikka.club"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="authPassword" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Password</span>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--ink-3)',
                  fontSize: 11,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </label>
            <input
              id="authPassword"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="error-banner" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-black"
            disabled={loading}
            style={{ width: '100%', height: 38, justifyContent: 'center', fontSize: 13 }}
          >
            {loading ? 'Signing in...' : 'Sign In to Workspace'}
          </button>
        </form>

        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
            fontSize: 11,
            color: 'var(--ink-3)',
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--mono)',
          }}
        >
          <span>SESSION: HTTP-ONLY</span>
          <span>TZ: IST (+05:30)</span>
        </div>
      </div>
    </div>
  );
}
