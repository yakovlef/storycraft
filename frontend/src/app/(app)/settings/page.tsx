'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';

interface Me {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
}

/** Code-point-safe initials: never index a string by UTF-16 code unit, which
 * returns half a surrogate pair for characters outside the BMP. */
function getInitials(identity: string): string {
  const [firstWord, secondWord] = identity.trim().split(/\s+/).filter(Boolean);
  if (!firstWord) return '';
  const [firstChar] = Array.from(firstWord);
  if (!secondWord) return firstChar ?? '';
  const [secondChar] = Array.from(secondWord);
  return `${firstChar ?? ''}${secondChar ?? ''}`;
}

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<Me | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth('/auth/me').then(async (res) => {
      if (!res.ok) {
        clearTokens();
        router.replace('/login');
        return;
      }
      setUser(await res.json());
    });
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    await fetchWithAuth('/auth/logout', { method: 'POST' });
    clearTokens();
    router.replace('/login');
  }

  if (!user) {
    return (
      <div className="wrap-narrow stack">
        <h1 className="t-h2">Settings</h1>
        <div className="card card--pad-lg stack">
          <div className="skel avatar avatar--lg" />
          <div className="skel" style={{ height: 15, width: '50%', borderRadius: 6 }} />
        </div>
      </div>
    );
  }

  const [emailLocalPart] = user.email.split('@');
  const identity = user.name || emailLocalPart;

  return (
    <div className="wrap-narrow stack">
      <h1 className="t-h2">Settings</h1>

      <div className="card card--pad-lg stack">
        <div className="row">
          <div className="avatar avatar--lg" title={identity} aria-label={identity}>
            {getInitials(identity)}
          </div>
        </div>

        {user.name ? (
          <div className="field">
            <span className="label">Name</span>
            <p className="t-body">{user.name}</p>
          </div>
        ) : null}

        <div className="field">
          <span className="label">Email</span>
          <p className="t-body">{user.email}</p>
        </div>

        <hr className="divider" />

        <button
          type="button"
          className="btn btn--secondary"
          disabled={loggingOut}
          onClick={handleLogout}
        >
          Log out
        </button>
      </div>
    </div>
  );
}
