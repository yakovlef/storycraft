'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';

const STYLES = ['watercolor', 'cartoon', 'storybook', 'pixel'] as const;

export default function NewCharacterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [personality, setPersonality] = useState('');
  const [catchphrase, setCatchphrase] = useState('');
  const [style, setStyle] = useState<(typeof STYLES)[number]>('watercolor');
  const [appearance, setAppearance] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getTokens()) router.replace('/login');
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !personality.trim() || !appearance.trim()) return;
    setSaving(true);
    setError(null);
    const res = await fetchWithAuth('/characters', {
      method: 'POST',
      body: JSON.stringify({
        name,
        personality,
        catchphrase: catchphrase || undefined,
        style,
        appearance,
      }),
    });
    if (res.ok) {
      router.push('/characters');
    } else {
      setError('Failed to create character');
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        Create your character
      </h1>
      <p className="mb-10 text-zinc-500">
        Dive deeper into your stories by adding intricate details to your
        characters.
      </p>

      <form onSubmit={submit} className="space-y-10">
        <section>
          <h2 className="mb-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Character details
          </h2>
          <p className="mb-4 text-sm text-zinc-500">
            Define your character&rsquo;s name and personality traits.
          </p>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What's your character's name?"
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">Personality</span>
              <textarea
                value={personality}
                onChange={(e) => setPersonality(e.target.value)}
                rows={4}
                placeholder="Give a detailed description of their personality traits, motivations, and backstory"
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">Catchphrase</span>
              <input
                value={catchphrase}
                onChange={(e) => setCatchphrase(e.target.value)}
                placeholder="A memorable phrase your character is known for"
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Character appearance
          </h2>
          <p className="mb-4 text-sm text-zinc-500">
            This will be how they are presented in stories.
          </p>

          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStyle(s)}
                className={`rounded-lg border px-3 py-3 text-sm capitalize transition-colors ${
                  style === s
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-300 text-zinc-700 hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              Appearance description
            </span>
            <textarea
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              rows={4}
              placeholder="Describe their appearance, clothing and distinctive features"
              className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </label>
        </section>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={saving || !name.trim() || !personality.trim() || !appearance.trim()}
          className="w-full rounded-xl bg-zinc-900 px-8 py-4 text-lg font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {saving ? 'Creating...' : 'Create character'}
        </button>
      </form>
    </div>
  );
}
