'use client';

import { getGoogleLoginUrl } from '@/lib/auth';

export default function LoginPage() {
  return (
    <div className="center min-h-screen">
      <div className="card card--pad-lg" style={{ width: 'min(400px, 92vw)' }}>
        <div className="brand center" style={{ marginBottom: 'var(--s5)' }}>
          <svg width="40" height="40" viewBox="0 0 120 120" aria-hidden="true">
            <ellipse cx="60" cy="74" rx="34" ry="32" fill="#FF8A65" />
            <ellipse cx="60" cy="80" rx="20" ry="18" fill="#FFF8F0" />
            <circle cx="49" cy="68" r="5" fill="#3A2E2A" />
            <circle cx="71" cy="68" r="5" fill="#3A2E2A" />
            <circle cx="50.5" cy="66.5" r="1.6" fill="#fff" />
            <circle cx="72.5" cy="66.5" r="1.6" fill="#fff" />
            <circle cx="44" cy="78" r="4" fill="#FFB6A0" />
            <circle cx="76" cy="78" r="4" fill="#FFB6A0" />
            <path d="M53 79 q7 6 14 0" stroke="#3A2E2A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M60 14 l5 12 13 1 -10 9 3 13 -11-7 -11 7 3-13 -10-9 13-1z" fill="#FFD166" />
          </svg>
          StoryCraft
        </div>
        <h1 className="t-h2" style={{ textAlign: 'center' }}>
          Welcome back
        </h1>
        <p className="muted t-body" style={{ textAlign: 'center', marginBottom: 'var(--s6)' }}>
          Create unique storybooks for your children
        </p>
        <a href={getGoogleLoginUrl()} className="btn btn--lg btn--block">
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </a>
      </div>
    </div>
  );
}
