'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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

function CheckTick() {
  return (
    <span className="tick">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </span>
  );
}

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
  const [blocked, setBlocked] = useState(false);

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
      let code: string | undefined;
      try {
        const body = (await res.json()) as { code?: string };
        code = body?.code;
      } catch {
        code = undefined;
      }

      if (res.status === 402 && code === 'SUBSCRIPTION_REQUIRED') {
        setBlocked(true);
        setSubmitting(false);
        return;
      }

      setError('Failed to create story');
      setSubmitting(false);
    }
  }

  return (
    <div className="wrap-narrow">
      <h2>Create a new book</h2>
      <p className="t-body-lg muted" style={{ margin: '6px 0 var(--s6)' }}>
        Every great story starts from a little idea.
      </p>

      {blocked ? (
        <div className="empty">
          <h3>Subscription required</h3>
          <p className="t-body-lg muted">
            You need an active subscription to create and generate stories.
          </p>
          <Link className="btn btn--lg" href="/billing" style={{ marginTop: 'var(--s5)' }}>
            Go to Billing
          </Link>
        </div>
      ) : (
      <form onSubmit={submit} className="stack">
        <div className="field">
          <span className="label">Character</span>
          {characters.length === 0 ? (
            <div className="empty">
              <p className="t-body-lg muted">You don&apos;t have any characters yet.</p>
              <Link className="btn btn--lg" href="/characters/new" style={{ marginTop: 'var(--s4)' }}>
                <span aria-hidden="true">＋</span> Create a character
              </Link>
            </div>
          ) : (
            <div
              className="choice-grid"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}
            >
              {characters.map((c) => (
                <label key={c.id} className="choice">
                  <input
                    type="radio"
                    name="character"
                    checked={characterId === c.id}
                    onChange={() => setCharacterId(c.id)}
                  />
                  <CheckTick />
                  {c.portraitUrl ? (
                    <img
                      src={c.portraitUrl}
                      alt=""
                      style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', flex: 'none' }}
                    />
                  ) : (
                    <div className="avatar avatar--sm" aria-hidden="true">
                      {getInitials(c.name)}
                    </div>
                  )}
                  <span className="choice-title">{c.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <span className="label">Story type</span>
          <div
            className="choice-grid"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
          >
            {storyTypes.map((t) => (
              <label key={t.id} className="choice">
                <input
                  type="radio"
                  name="storyType"
                  checked={storyTypeId === t.id}
                  onChange={() => setStoryTypeId(t.id)}
                />
                <CheckTick />
                <span>
                  <span className="choice-title">{t.title}</span>
                  <br />
                  <span className="choice-sub">{t.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="prompt">Your idea</label>
          <textarea
            id="prompt"
            className="textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={6}
            placeholder="Describe your story idea..."
          />
          <p className="helper">The more detail you give, the more personal the story.</p>
        </div>

        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => setShowOptions((v) => !v)}
        >
          {showOptions ? '− Hide options' : '+ More options'}
        </button>

        {showOptions && (
          <div
            className="card card--flat"
            style={{ padding: 'var(--s4)', display: 'flex', flexDirection: 'column', gap: 'var(--s4)' }}
          >
            <div className="field">
              <label className="label" htmlFor="language">Language</label>
              <select
                id="language"
                className="select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="ageRange">Reader age</label>
              <select
                id="ageRange"
                className="select"
                value={ageRange}
                onChange={(e) => setAgeRange(e.target.value)}
              >
                {AGE_RANGES.map((a) => (
                  <option key={a} value={a}>{a} years</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="writingStyle">Writing style</label>
              <select
                id="writingStyle"
                className="select"
                value={writingStyle}
                onChange={(e) => setWritingStyle(e.target.value)}
              >
                {WRITING_STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label
                className="label"
                htmlFor="lengthParagraphs"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Story length</span>
                <span className="muted">{lengthParagraphs} paragraphs</span>
              </label>
              <input
                id="lengthParagraphs"
                type="range"
                min={3}
                max={20}
                value={lengthParagraphs}
                onChange={(e) => setLengthParagraphs(parseInt(e.target.value, 10))}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        )}

        {error && <p className="error-text">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !prompt.trim() || !characterId || !storyTypeId}
          className={`btn btn--lg btn--block${submitting ? ' btn--loading' : ''}`}
        >
          {submitting ? 'Starting...' : 'Generate story'}
        </button>
      </form>
      )}
    </div>
  );
}
