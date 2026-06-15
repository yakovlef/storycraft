'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';
import { streamSse } from '@/lib/sse';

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
        if (!ac.signal.aborted) setError(String(e));
      } finally {
        setStreaming(false);
      }
    })();

    return () => ac.abort();
  }, [book, bookId]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            {book.storyType?.title ?? 'Story'}
          </h1>
          {book.character && (
            <p className="text-sm text-zinc-500">with {book.character.name}</p>
          )}
        </div>
        {streaming && (
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Writing...
          </span>
        )}
      </div>

      <article className="space-y-8">
        {pages.map((p) => (
          <div key={p.pageNumber}>
            <p className="text-base leading-relaxed text-zinc-800 dark:text-zinc-200">
              {p.text}
            </p>
            <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
              {p.illustrationUrl ? (
                <img
                  src={p.illustrationUrl}
                  alt={`Illustration for paragraph ${p.pageNumber}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
                  {p.illustrationPending ? 'Illustrating…' : '—'}
                </div>
              )}
            </div>
          </div>
        ))}
      </article>

      {done && (
        <div className="mt-12 flex justify-center gap-3">
          <button
            onClick={() => router.push('/create')}
            className="rounded-xl bg-zinc-900 px-6 py-3 text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Write another story
          </button>
          <button
            onClick={() => router.push('/characters')}
            className="rounded-xl border border-zinc-300 px-6 py-3 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Characters
          </button>
        </div>
      )}
    </div>
  );
}
