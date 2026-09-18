'use client';

import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';
import './builder.css';

const STYLES = ['watercolor', 'cartoon', 'storybook', 'pixel'] as const;

const STEPS = [
  { n: 1, label: 'Basics' },
  { n: 2, label: 'Appearance' },
  { n: 3, label: 'Personality' },
  { n: 4, label: 'Review' },
] as const;

export default function NewCharacterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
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

  async function submit() {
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

  function next() {
    if (step === 1 && !name.trim()) {
      setError('Please add a name to continue.');
      return;
    }
    if (step === 2 && !appearance.trim()) {
      setError('Please add an appearance description to continue.');
      return;
    }
    if (step === 3 && !personality.trim()) {
      setError('Please add a personality description to continue.');
      return;
    }
    setError(null);
    if (step === 4) {
      void submit();
      return;
    }
    setStep((s) => s + 1);
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    next();
  }

  return (
    <div className="page-builder">
      <div className="wizhead">
        <div className="wsteps">
          {STEPS.map((s, i) => (
            <Fragment key={s.n}>
              <div className={`wstep${step === s.n ? ' is-active' : ''}${step > s.n ? ' is-done' : ''}`}>
                <span className="num">{s.n}</span>
                <span className="wlabel">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && <span className="wstep-bar" />}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="build-shell" style={{ marginTop: 'var(--s6)' }}>
        <div className="panel-main">
          <form onSubmit={handleSubmit}>
            <section className={`step${step === 1 ? ' is-active' : ''}`}>
              <h2>Let&apos;s start with the basics</h2>
              <p className="step-lead">Tell us about your character. You can change any of this later.</p>

              <div className="fieldset">
                <label className="label" htmlFor="name">Name</label>
                <input
                  className="input"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="What's your character's name?"
                  autoComplete="off"
                />
                {step === 1 && error && <p className="error-text">{error}</p>}
              </div>

              <div className="fieldset">
                <label className="label" htmlFor="catchphrase">
                  Catchphrase <span className="opt">(optional)</span>
                </label>
                <input
                  className="input"
                  id="catchphrase"
                  value={catchphrase}
                  onChange={(e) => setCatchphrase(e.target.value)}
                  placeholder="A memorable phrase your character is known for"
                />
              </div>
            </section>

            <section className={`step${step === 2 ? ' is-active' : ''}`}>
              <h2>Bring the character to life</h2>
              <p className="step-lead">Pick the art style your character will be illustrated in.</p>

              <div className="fieldset">
                <label className="label">Style</label>
                <div className="choice-grid style-choices">
                  {STYLES.map((s) => (
                    <label key={s} className="choice">
                      <input
                        type="radio"
                        name="style"
                        value={s}
                        checked={style === s}
                        onChange={() => setStyle(s)}
                      />
                      <span className="tick">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      <span className="choice-title" style={{ textTransform: 'capitalize' }}>{s}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="fieldset">
                <label className="label" htmlFor="appearance">Appearance description</label>
                <textarea
                  className="textarea"
                  id="appearance"
                  value={appearance}
                  onChange={(e) => setAppearance(e.target.value)}
                  placeholder="Describe their appearance, clothing and distinctive features"
                />
                {step === 2 && error && <p className="error-text">{error}</p>}
              </div>
            </section>

            <section className={`step${step === 3 ? ' is-active' : ''}`}>
              <h2>What makes them, them?</h2>
              <p className="step-lead">Give a detailed description of their personality traits, motivations, and backstory.</p>

              <div className="fieldset">
                <label className="label" htmlFor="personality">Personality</label>
                <textarea
                  className="textarea"
                  id="personality"
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  placeholder="Give a detailed description of their personality traits, motivations, and backstory"
                />
                {step === 3 && error && <p className="error-text">{error}</p>}
              </div>
            </section>

            <section className={`step${step === 4 ? ' is-active' : ''}`}>
              <h2>Ready to make some magic?</h2>
              <p className="step-lead">Here&apos;s everything we&apos;ll use to bring your character to life. Take a last look.</p>

              <div className="review-grid">
                <div className="review-item">
                  <div className="rk">Name</div>
                  <div className="rv">{name}</div>
                </div>
                {catchphrase.trim() && (
                  <div className="review-item">
                    <div className="rk">Catchphrase</div>
                    <div className="rv">{catchphrase}</div>
                  </div>
                )}
                <div className="review-item">
                  <div className="rk">Style</div>
                  <div className="rv" style={{ textTransform: 'capitalize' }}>{style}</div>
                </div>
                <div className="review-item">
                  <div className="rk">Appearance</div>
                  <div className="rv">{appearance}</div>
                </div>
                <div className="review-item">
                  <div className="rk">Personality</div>
                  <div className="rv">{personality}</div>
                </div>
              </div>
              {step === 4 && error && <p className="error-text">{error}</p>}
            </section>

            <div className="nav-bar">
              <button
                type="button"
                className="btn btn--ghost"
                style={{ visibility: step === 1 ? 'hidden' : 'visible' }}
                onClick={back}
              >
                ← Back
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {step === 4 ? (saving ? 'Creating...' : 'Create character') : 'Next →'}
              </button>
            </div>
          </form>
        </div>

        <aside className="panel-preview">
          <div className="preview-stage">
            <div className="pv-info">
              <div className="pv-name">{name.trim() || 'Your character'}</div>
              {catchphrase.trim() && <div className="pv-sub">{catchphrase}</div>}
              <div className="pv-traits">
                <span className="chip chip--static" style={{ textTransform: 'capitalize' }}>{style}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
