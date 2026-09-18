'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';
import Link from 'next/link';
import { SseError, streamSse } from '@/lib/sse';

interface BookIllustration {
  id: string;
  illustration: { id: string; imageUrl: string; prompt: string };
}

interface BookPage {
  id: string;
  pageNumber: number;
  text: string | null;
  bookIllustrations: BookIllustration[];
}

interface Book {
  id: string;
  prompt: string;
  status: 'DRAFT' | 'GENERATING' | 'READY' | 'FAILED';
  character: { id: string; name: string; portraitUrl: string | null } | null;
  storyType: { title: string } | null;
  pages: BookPage[];
}

interface PageState {
  pageNumber: number;
  text: string;
  illustrationUrl: string | null;
  illustrationPending: boolean;
}

export default function StoryPage() {
  const params = useParams();
  const router = useRouter();
  const bookId = params.id as string;
  const [book, setBook] = useState<Book | null>(null);
  const [pages, setPages] = useState<PageState[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const streamStartedRef = useRef(false);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth(`/books/${bookId}`).then(async (res) => {
      if (!res.ok) {
        setError('Story not found');
        return;
      }
      const data: Book = await res.json();
      setBook(data);
      setPages(
        data.pages.map((p) => ({
          pageNumber: p.pageNumber,
          text: p.text ?? '',
          illustrationUrl: p.bookIllustrations[0]?.illustration.imageUrl ?? null,
          illustrationPending: false,
        })),
      );
      if (data.status === 'READY' || data.status === 'FAILED') setDone(true);
    });
  }, [bookId, router]);

  useEffect(() => {
    if (!book || book.status !== 'DRAFT' || streamStartedRef.current) return;
    streamStartedRef.current = true;
    setStreaming(true);

    const ac = new AbortController();
    (async () => {
      try {
        for await (const ev of streamSse(`/books/${bookId}/stream`, ac.signal)) {
          if (ev.event === 'paragraph') {
            const d = ev.data as { pageNumber: number; text: string };
            setPages((prev) => [
              ...prev,
              {
                pageNumber: d.pageNumber,
                text: d.text,
                illustrationUrl: null,
                illustrationPending: false,
              },
            ]);
          } else if (ev.event === 'illustration_start') {
            const d = ev.data as { pageNumber: number };
            setPages((prev) =>
              prev.map((p) =>
                p.pageNumber === d.pageNumber ? { ...p, illustrationPending: true } : p,
              ),
            );
          } else if (ev.event === 'illustration_ready') {
            const d = ev.data as { pageNumber: number; url: string };
            setPages((prev) =>
              prev.map((p) =>
                p.pageNumber === d.pageNumber
                  ? { ...p, illustrationUrl: d.url, illustrationPending: false }
                  : p,
              ),
            );
          } else if (ev.event === 'illustration_failed') {
            const d = ev.data as { pageNumber: number };
            setPages((prev) =>
              prev.map((p) =>
                p.pageNumber === d.pageNumber ? { ...p, illustrationPending: false } : p,
              ),
            );
          } else if (ev.event === 'done') {
            setDone(true);
          } else if (ev.event === 'error') {
            setError('Generation failed');
          }
        }
      } catch (e) {
        if (
          e instanceof SseError &&
          e.status === 402 &&
          e.code === 'SUBSCRIPTION_REQUIRED'
        ) {
          setBlocked(true);
        } else if (!ac.signal.aborted) {
          setError(String(e));
        }
      } finally {
        setStreaming(false);
      }
    })();

    return () => ac.abort();
  }, [book, bookId]);

  if (blocked) {
    return (
      <div className="wrap-narrow">
        <div className="empty">
          <h3>Subscription required</h3>
          <p className="t-body-lg muted">
            You need an active subscription to create and generate stories.
          </p>
          <Link className="btn btn--lg" href="/billing" style={{ marginTop: 'var(--s5)' }}>
            Go to Billing
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap-narrow">
        <p className="error-text">{error}</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="wrap-narrow">
        <div className="card" style={{ padding: 'var(--s6)' }}>
          <div className="skel" style={{ height: 22, width: '60%', borderRadius: 6 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="wrap-narrow">
      <div className="row-wrap" style={{ justifyContent: 'space-between', marginBottom: 'var(--s6)' }}>
        <div>
          <h2>{book.storyType?.title ?? 'Story'}</h2>
          {book.character && <p className="t-caption muted">with {book.character.name}</p>}
        </div>
        {streaming && (
          <span className="badge badge--gen">
            <span className="dot" aria-hidden="true" />
            Writing…
          </span>
        )}
      </div>

      <article style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s6)' }}>
        {pages.map((p) => (
          <div key={p.pageNumber}>
            <p className="t-body-lg">{p.text}</p>
            <div
              className="card"
              style={{
                marginTop: 'var(--s4)',
                aspectRatio: '16/9',
                overflow: 'hidden',
                background: 'var(--bg-deep)',
                padding: 0,
              }}
            >
              {p.illustrationUrl ? (
                <img
                  src={p.illustrationUrl}
                  alt={`Illustration for paragraph ${p.pageNumber}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : p.illustrationPending ? (
                <div className="skel" style={{ width: '100%', height: '100%' }} />
              ) : (
                <div className="center muted" style={{ width: '100%', height: '100%' }}>
                  —
                </div>
              )}
            </div>
          </div>
        ))}
      </article>

      {done && (
        <div className="row-wrap" style={{ justifyContent: 'center', marginTop: 'var(--s7)' }}>
          <button className="btn" onClick={() => router.push('/create')}>
            Write another story
          </button>
          <button className="btn btn--secondary" onClick={() => router.push('/characters')}>
            Characters
          </button>
        </div>
      )}
    </div>
  );
}
