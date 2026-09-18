'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';
import './story.css';

interface Book {
  id: string;
  prompt: string;
  status: 'DRAFT' | 'GENERATING' | 'READY' | 'FAILED';
  character: { name: string } | null;
  storyType: { title: string } | null;
}

interface Me {
  email: string;
  name: string | null;
}

const COVER_CLASSES = [
  'cover--moon',
  'cover--sea',
  'cover--garden',
  'cover--dragon',
  'cover--space',
  'cover--bear',
];

/** Deterministic cover pick from a book's id, so a book's cover doesn't
 * change between renders. Purely decorative — carries no story meaning. */
function coverClassFor(id: string): string {
  const hash = Array.from(id).reduce((sum, ch) => sum + (ch.codePointAt(0) ?? 0), 0);
  return COVER_CLASSES[hash % COVER_CLASSES.length];
}

function getFirstName(identity: string): string {
  const [firstWord] = identity.trim().split(/\s+/).filter(Boolean);
  return firstWord ?? '';
}

function BookBadge({ status }: { status: Book['status'] }) {
  if (status === 'READY') {
    return (
      <span className="badge badge--ready">
        <span className="dot" aria-hidden="true" />
        Ready
      </span>
    );
  }
  if (status === 'GENERATING') {
    return (
      <span className="badge badge--gen">
        <span className="dot" aria-hidden="true" />
        Generating
      </span>
    );
  }
  if (status === 'DRAFT') {
    return <span className="badge badge--draft">Draft</span>;
  }
  return (
    <span className="badge" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
      Failed
    </span>
  );
}

export default function StoriesPage() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [firstName, setFirstName] = useState('');

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    Promise.all([fetchWithAuth('/books'), fetchWithAuth('/auth/me')]).then(
      async ([booksRes, meRes]) => {
        if (!booksRes.ok || !meRes.ok) {
          clearTokens();
          router.replace('/login');
          return;
        }
        setBooks(await booksRes.json());
        const me: Me = await meRes.json();
        const [emailLocalPart] = me.email.split('@');
        setFirstName(getFirstName(me.name?.trim() || emailLocalPart));
      },
    );
  }, [router]);

  if (!books) {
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
          <h2>Hi, {firstName} 👋</h2>
          <p className="t-body-lg muted" style={{ margin: '6px 0 0' }}>
            Let&apos;s make something magical today.
          </p>
        </div>
        <Link className="btn btn--lg" href="/create">
          <span aria-hidden="true">＋</span> Create a new book
        </Link>
      </div>

      {books.length === 0 ? (
        <div className="empty">
          <div className="empty-art floaty" aria-hidden="true">
            <svg viewBox="0 0 120 120" width="96" height="96">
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
          <h3>Your bookshelf is waiting</h3>
          <p className="t-body-lg muted">Pip is ready to help you turn your little one into the hero of their very own illustrated story.</p>
          <Link className="btn btn--lg" href="/create" style={{ marginTop: 'var(--s5)' }}>
            <span aria-hidden="true">＋</span> Create your first book
          </Link>
        </div>
      ) : (
        <div className="books-grid">
          {books.map((b) => (
            <article key={b.id} className="book-card">
              <div
                className={`book-cover ${coverClassFor(b.id)}`}
                role="img"
                aria-label={`Cover illustration for ${b.storyType?.title ?? 'Story'}`}
              >
                <span className="spine" aria-hidden="true" />
                <div className="cover-art" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="48" height="48" fill="#fff" opacity=".9">
                    <path d="M12 2l2.5 6L21 9l-5 4 1.5 7L12 16l-5.5 4L8 13 3 9l6.5-1z" />
                  </svg>
                </div>
                <div className="cover-cap">{b.storyType?.title ?? 'Story'}</div>
              </div>
              <div className="book-body">
                <h4 className="book-title">{b.storyType?.title ?? 'Story'}</h4>
                {b.character && <p className="book-meta">with {b.character.name}</p>}
                <BookBadge status={b.status} />
                <div className="book-actions">
                  <Link className="btn btn--sm" href={`/stories/${b.id}`}>
                    Open
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
