'use client';

import { useEffect, useState } from 'react';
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
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-8 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        Your characters
      </h1>

      <div className="mb-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {characters.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700"
          >
            {c.portraitUrl && (
              <img
                src={c.portraitUrl}
                alt={c.name}
                className="mb-3 aspect-square w-full rounded-xl bg-zinc-100 object-cover dark:bg-zinc-800"
              />
            )}
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {c.name}
            </h2>
            <p className="text-sm text-zinc-500">{c.style}</p>
            <button
              onClick={() => handleDelete(c.id)}
              className="mt-3 text-sm text-red-600 transition-colors hover:text-red-700"
            >
              Delete
            </button>
          </div>
        ))}

        <button
          onClick={() => router.push('/characters/new')}
          className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-700"
        >
          + Add another
        </button>
      </div>

      <div className="flex justify-center">
        <button
          onClick={() => router.push('/create')}
          className="rounded-xl bg-zinc-900 px-8 py-4 text-lg font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Create a story
        </button>
      </div>
    </div>
  );
}
