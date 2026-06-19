'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';

interface Character {
  id: string;
  name: string;
  portraitUrl: string | null;
}

interface StoryType {
  id: string;
  title: string;
  description: string;
}

const LANGUAGES = [
  { value: 'ru', label: 'Russian' },
  { value: 'en', label: 'English' },
];

const AGE_RANGES = ['2-3', '4-6', '7-9', '10-12'];

const WRITING_STYLES = [
  { value: 'imaginative', label: 'Imaginative — creative and vivid' },
  { value: 'simple', label: 'Simple — clear and easy' },
  { value: 'poetic', label: 'Poetic — rhythmic and lyrical' },
];

export default function CreateStoryPage() {
  const router = useRouter();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [storyTypes, setStoryTypes] = useState<StoryType[]>([]);
  const [characterId, setCharacterId] = useState('');
  const [storyTypeId, setStoryTypeId] = useState('');
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('ru');
  const [ageRange, setAgeRange] = useState('4-6');
  const [writingStyle, setWritingStyle] = useState('imaginative');
  const [lengthParagraphs, setLengthParagraphs] = useState(10);
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    Promise.all([
      fetchWithAuth('/characters'),
      fetchWithAuth('/story-types'),
    ]).then(async ([charsRes, typesRes]) => {
      if (!charsRes.ok || !typesRes.ok) {
        clearTokens();
        router.replace('/login');
        return;
      }
      const chars: Character[] = await charsRes.json();
      const types: StoryType[] = await typesRes.json();
      setCharacters(chars);
      setStoryTypes(types);
      if (chars[0]) setCharacterId(chars[0].id);
      if (types[0]) setStoryTypeId(types[0].id);
    });
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || !characterId || !storyTypeId) return;
    setSubmitting(true);
    setError(null);
    const res = await fetchWithAuth('/books', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        characterId,
        storyTypeId,
        language,
        ageRange,
        writingStyle,
        lengthParagraphs,
      }),
    });
    if (res.ok) {
      const book = await res.json();
      router.push(`/stories/${book.id}`);
    } else {
      setError('Failed to create story');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        Create a new story
      </h1>
      <p className="mb-8 text-zinc-500">
        Every great story starts from a little idea.
      </p>

      <form onSubmit={submit} className="space-y-6">
        <div>
          <span className="mb-2 block text-sm font-medium">Character</span>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {characters.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCharacterId(c.id)}
                className={`rounded-xl border p-2 text-center transition-colors ${
                  characterId === c.id
                    ? 'border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100'
                    : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700'
                }`}
              >
                {c.portraitUrl ? (
                  <img
                    src={c.portraitUrl}
                    alt={c.name}
                    className="mb-2 aspect-square w-full rounded-lg bg-zinc-100 object-cover dark:bg-zinc-800"
                  />
                ) : (
                  <div className="mb-2 aspect-square w-full rounded-lg bg-zinc-100 dark:bg-zinc-800" />
                )}
                <span className="block truncate text-sm text-zinc-900 dark:text-zinc-100">
                  {c.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={6}
          placeholder="Describe your story idea..."
          className="w-full rounded-xl border border-zinc-300 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800"
        />

        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          className="text-sm text-zinc-500 hover:text-zinc-700"
        >
          {showOptions ? '− Hide options' : '+ More options'}
        </button>

        {showOptions && (
          <div className="space-y-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">Story type</span>
              <select
                value={storyTypeId}
                onChange={(e) => setStoryTypeId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              >
                {storyTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} — {t.description}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">Reader age</span>
              <select
                value={ageRange}
                onChange={(e) => setAgeRange(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              >
                {AGE_RANGES.map((a) => (
                  <option key={a} value={a}>{a} years</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">Writing style</span>
              <select
                value={writingStyle}
                onChange={(e) => setWritingStyle(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
              >
                {WRITING_STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 flex justify-between text-sm font-medium">
                <span>Story length</span>
                <span className="text-zinc-500">{lengthParagraphs} paragraphs</span>
              </span>
              <input
                type="range"
                min={3}
                max={20}
                value={lengthParagraphs}
                onChange={(e) => setLengthParagraphs(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </label>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !prompt.trim() || !characterId || !storyTypeId}
          className="w-full rounded-xl bg-zinc-900 px-8 py-4 text-lg font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {submitting ? 'Starting...' : 'Generate story'}
        </button>
      </form>
    </div>
  );
}
