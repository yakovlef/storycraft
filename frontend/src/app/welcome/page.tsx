'use client';

import { useRouter } from 'next/navigation';

export default function WelcomePage() {
  const router = useRouter();

  return (
    <div className="center" style={{ minHeight: '100vh' }}>
      <div className="wrap-narrow" style={{ textAlign: 'center' }}>
        <div className="empty-art floaty" style={{ margin: '0 auto var(--s4)' }}>
          <svg viewBox="0 0 120 120" aria-hidden="true" width="96" height="96">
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
        </div>
        <h1>Welcome to Your Magical Storytelling Journey!</h1>
        <p className="t-body-lg muted" style={{ margin: '16px 0 40px' }}>
          You&rsquo;re about to unlock a world of personalized bedtime stories that
          will captivate your child&rsquo;s imagination and create lasting memories
          together.
        </p>

        <button className="btn btn--lg" onClick={() => router.push('/characters/new')}>
          Create Your First Character
        </button>
      </div>
    </div>
  );
}
