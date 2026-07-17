'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';

interface Book {
  id: string;
  prompt: string;
  status: 'DRAFT' | 'GENERATING' | 'READY' | 'FAILED';
  character: { name: string } | null;
  storyType: { title: string } | null;
}

const STATUS_STYLES: Record<Book['status'], string> = {
  DRAFT: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
  GENERATING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  READY: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  FAILED: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

export default function StoriesPage() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[] | null>(null);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth('/books').then(async (res) => {
      if (!res.ok) {
        clearTokens();
        router.replace('/login');
        return;
      }
      setBooks(await res.json());
    });
  }, [router]);

  if (!books) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-8 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        Your stories
      </h1>

      {books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
          <p className="mb-4 text-zinc-500">You haven&apos;t created any stories yet.</p>
          <button
            onClick={() => router.push('/create')}
            className="rounded-xl bg-zinc-900 px-6 py-3 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Create a story
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {books.map((b) => (
            <button
              key={b.id}
              onClick={() => router.push(`/stories/${b.id}`)}
              className="flex flex-col rounded-2xl border border-zinc-200 p-4 text-left transition-colors hover:border-zinc-400 dark:border-zinc-700"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {b.storyType?.title ?? 'Story'}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLES[b.status]}`}
                >
                  {b.status}
                </span>
              </div>
              <p className="mb-3 line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">
                {b.prompt}
              </p>
              {b.character && (
                <p className="mt-auto text-sm text-zinc-500">with {b.character.name}</p>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
