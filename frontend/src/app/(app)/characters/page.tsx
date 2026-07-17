'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';

interface Character {
  id: string;
  name: string;
  personality: string;
  catchphrase: string | null;
  style: string;
  appearance: string;
  portraitUrl: string | null;
}

/** Code-point-safe initials: never index a string by UTF-16 code unit, which
 * returns half a surrogate pair for characters outside the BMP. */
function getInitials(name: string): string {
  const [firstWord, secondWord] = name.trim().split(/\s+/).filter(Boolean);
  if (!firstWord) return '';
  const [firstChar] = Array.from(firstWord);
  if (!secondWord) return firstChar ?? '';
  const [secondChar] = Array.from(secondWord);
  return `${firstChar ?? ''}${secondChar ?? ''}`;
}

export default function CharactersPage() {
  const router = useRouter();
  const [characters, setCharacters] = useState<Character[] | null>(null);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth('/characters').then(async (res) => {
      if (!res.ok) {
        clearTokens();
        router.replace('/login');
        return;
      }
      const data: Character[] = await res.json();
      if (data.length === 0) {
        router.replace('/welcome');
        return;
      }
      setCharacters(data);
    });
  }, [router]);

  async function handleDelete(id: string) {
    if (!confirm('Delete this character? This cannot be undone.')) return;
    const res = await fetchWithAuth(`/characters/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    const remaining = characters!.filter((c) => c.id !== id);
    if (remaining.length === 0) {
      router.replace('/welcome');
      return;
    }
    setCharacters(remaining);
  }

  if (!characters) {
    return (
      <div className="books-grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="book-card">
            <div className="book-cover skel" />
            <div className="book-body">
              <div className="skel" style={{ height: 19, width: '70%', borderRadius: 6 }} />
              <div className="skel" style={{ height: 13, width: '40%', borderRadius: 6 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="greet-head">
        <div>
          <h2>My Characters</h2>
          <p className="t-body-lg muted" style={{ margin: '6px 0 0' }}>
            The reusable cast for your stories.
          </p>
        </div>
        <Link className="btn btn--lg" href="/characters/new">
          <span aria-hidden="true">＋</span> Create a character
        </Link>
      </div>

      <div className="books-grid">
        {characters.map((c) => (
          <article key={c.id} className="book-card">
            <div className="book-cover" style={{ background: 'var(--bg-deep)' }}>
              {c.portraitUrl ? (
                <img
                  src={c.portraitUrl}
                  alt={c.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div className="avatar avatar--lg" title={c.name} aria-label={c.name}>
                  {getInitials(c.name)}
                </div>
              )}
            </div>
            <div className="book-body">
              <h4 className="book-title">{c.name}</h4>
              <p className="book-meta">{c.style}</p>
              {c.catchphrase && <p className="book-meta">&ldquo;{c.catchphrase}&rdquo;</p>}
              <div className="book-actions">
                <button
                  onClick={() => handleDelete(c.id)}
                  className="btn btn--icon btn--sm"
                  aria-label={`Delete ${c.name}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7" />
                  </svg>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
