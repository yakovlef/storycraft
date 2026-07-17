import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'StoryCraft — Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="section wrap-narrow">
      <h1 className="t-h1">Privacy Policy</h1>
      <p className="t-body muted" style={{ marginTop: 'var(--s4)' }}>
        This document is still being finalized and is not yet in force. Please check back later.
      </p>
      <p style={{ marginTop: 'var(--s6)' }}>
        <Link href="/">Back to StoryCraft</Link>
      </p>
    </div>
  );
}
