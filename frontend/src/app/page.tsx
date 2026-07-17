'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getTokens } from '@/lib/auth';
import './landing.css';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (getTokens()) {
      router.replace('/characters');
    }
  }, [router]);

  return (
    <div className="page-landing">
      {/* ============ NAV ============ */}
      <header className="topnav">
        <div className="wrap topnav-inner">
          <a className="brand" href="#top">
            <svg className="brand-mark" viewBox="0 0 120 120" aria-hidden="true">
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
            StoryCraft
          </a>
          <nav className="navlinks hide-mobile" aria-label="Main">
            <a href="#how">How it works</a>
            <a href="#gallery">Gallery</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <div className="row">
            <Link className="btn btn--ghost btn--sm hide-mobile" href="/login">
              Log in
            </Link>
            <Link className="btn btn--sm" href="/login">
              Create a book
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ============ HERO ============ */}
        <section id="top" className="hero deco-wrap">
          <div className="blob blob--coral" style={{ width: '340px', height: '340px', top: '-60px', left: '-80px' }} />
          <div className="blob blob--yellow" style={{ width: '240px', height: '240px', bottom: '-40px', right: '8%' }} />
          <span className="star" style={{ top: '18%', left: '46%', fontSize: '22px' }} aria-hidden="true">★</span>
          <span className="star" style={{ top: '62%', left: '6%', fontSize: '16px' }} aria-hidden="true">★</span>
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <span className="badge badge--new" style={{ marginBottom: 'var(--s4)' }}>
                ✨ New · Bedtime story collection
              </span>
              <h1 className="balance">Turn your child into the hero of their own book</h1>
              <p className="t-body-lg muted pretty" style={{ maxWidth: '46ch' }}>
                Tell us a little about your little one, pick a story, and StoryCraft writes and
                illustrates a one-of-a-kind picture book — ready to print and treasure forever.
              </p>
              <div className="hero-cta row-wrap">
                <Link className="btn btn--lg" href="/login">
                  Create your book
                </Link>
                <a className="btn btn--ghost btn--lg" href="#gallery">
                  See examples
                </a>
              </div>
              <p className="hero-trust row" style={{ gap: '8px' }}>
                <span className="stars-gold" aria-hidden="true">★★★★★</span>
                Loved by 10,000+ families · No design skills needed
              </p>
            </div>

            <div className="hero-stage relative">
              <div
                className="mock-book floaty"
                style={{ background: 'linear-gradient(165deg,#FFB6A0,#FF8A65 60%,#FF7043)' }}
                role="img"
                aria-label="Sample storybook cover: Luna and the Sleepy Moon, starring Luna"
              >
                <span className="spine" />
                <span className="star mock-stars" style={{ top: '18%', left: '20%', fontSize: '18px', color: '#fff' }} aria-hidden="true">★</span>
                <span className="star mock-stars" style={{ top: '30%', right: '18%', fontSize: '13px', color: '#FFD166' }} aria-hidden="true">★</span>
                {/* little character */}
                <svg
                  viewBox="0 0 120 120"
                  width="120"
                  style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)' }}
                  aria-hidden="true"
                >
                  <ellipse cx="60" cy="74" rx="30" ry="28" fill="#FFF8F0" />
                  <circle cx="50" cy="70" r="4" fill="#3A2E2A" />
                  <circle cx="70" cy="70" r="4" fill="#3A2E2A" />
                  <circle cx="44" cy="80" r="3.5" fill="#FFD166" />
                  <circle cx="76" cy="80" r="3.5" fill="#FFD166" />
                  <path d="M53 80 q7 6 14 0" stroke="#3A2E2A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  <path d="M30 58 q30 -26 60 0" fill="#FF8A65" />
                </svg>
                <span className="mock-title">
                  Luna and the Sleepy Moon
                  <small className="mock-by">starring Luna</small>
                </span>
              </div>
              <span className="mock-chip top floaty" style={{ animationDelay: '.8s' }} aria-hidden="true">
                🪄 Personalized
              </span>
              <span className="mock-chip bot floaty" style={{ animationDelay: '1.6s' }}>
                <span className="badge badge--ready" style={{ padding: '2px 8px' }}>
                  PDF ready
                </span>
              </span>
            </div>
          </div>
        </section>

        {/* ============ SOCIAL PROOF ============ */}
        <section className="section" style={{ paddingBlock: 'var(--s6)' }}>
          <div className="wrap proof">
            <div className="row">
              <div className="avatar-stack" aria-hidden="true">
                <span className="avatar avatar--sm" style={{ background: 'linear-gradient(135deg,#6EC1E4,#49AAD4)' }}>EM</span>
                <span className="avatar avatar--sm" style={{ background: 'linear-gradient(135deg,#FFD166,#FF8A65)' }}>JK</span>
                <span className="avatar avatar--sm" style={{ background: 'linear-gradient(135deg,#7BC8A4,#6EC1E4)' }}>SR</span>
                <span className="avatar avatar--sm" style={{ background: 'linear-gradient(135deg,#FF8A65,#FF7043)' }}>AD</span>
                <span className="avatar avatar--sm" style={{ background: 'linear-gradient(135deg,#B99CE0,#6EC1E4)' }}>PT</span>
              </div>
              <strong style={{ fontFamily: 'var(--font-display)' }}>Loved by 10,000+ families</strong>
            </div>
            <div className="row">
              <span className="stars-gold" style={{ fontSize: '20px' }} aria-hidden="true">★★★★★</span>
              <span className="muted">4.9/5 from 2,300+ reviews — &ldquo;the bedtime favourite we read every night.&rdquo;</span>
            </div>
          </div>
        </section>

        {/* ============ HOW IT WORKS ============ */}
        <section className="section deco-wrap" id="how">
          <div className="blob blob--blue" style={{ width: '220px', height: '220px', top: '10%', right: '-60px' }} />
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2 className="balance">A finished book in four cozy steps</h2>
              <p className="t-body-lg muted pretty">No drawing, no writing, no fuss — we do the magic, you make the memories.</p>
            </div>

            <div className="grid steps-grid relative">
              <span className="steps-line" aria-hidden="true" />

              <div className="step">
                <span className="step-num">1</span>
                <div className="step-ico" style={{ background: 'var(--primary-soft)', color: 'var(--primary-ink)' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7" />
                  </svg>
                </div>
                <h3 className="t-h4">Tell us about your child</h3>
                <p className="muted t-caption">Name, age, hair and a few favourite things — it takes about a minute.</p>
              </div>

              <div className="step">
                <span className="step-num">2</span>
                <div className="step-ico" style={{ background: 'var(--secondary-soft)', color: '#1F6E8C' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 5h16v14H4z" />
                    <path d="M9 5v14" />
                    <path d="M13 9h4M13 13h4" />
                  </svg>
                </div>
                <h3 className="t-h4">Pick a story</h3>
                <p className="muted t-caption">Choose from adventures, bedtime tales, birthdays and more.</p>
              </div>

              <div className="step">
                <span className="step-num">3</span>
                <div className="step-ico" style={{ background: 'var(--accent-soft)', color: '#A6791A' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3l1.8 4.5L18 9l-4.2 1.5L12 15l-1.8-4.5L6 9l4.2-1.5z" />
                    <path d="M5 17l.8 2L8 20l-2.2.8L5 23l-.8-2.2L2 20l2.2-1z" />
                  </svg>
                </div>
                <h3 className="t-h4">AI writes &amp; illustrates</h3>
                <p className="muted t-caption">Our storyteller crafts the words and warm, hand-styled artwork.</p>
              </div>

              <div className="step">
                <span className="step-num">4</span>
                <div className="step-ico" style={{ background: 'var(--success-soft)', color: '#2E7D58' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v12" />
                    <path d="M8 11l4 4 4-4" />
                    <path d="M4 19h16" />
                  </svg>
                </div>
                <h3 className="t-h4">Download your PDF book</h3>
                <p className="muted t-caption">A print-ready keepsake to read on screen or print at home.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ============ GALLERY ============ */}
        <section className="section" id="gallery" style={{ background: 'var(--bg-deep)' }}>
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Sample books</p>
              <h2 className="balance">Peek inside a few of our favourites</h2>
              <p className="t-body-lg muted pretty">Every cover stars a real child — swipe through to see the range.</p>
            </div>
          </div>
          <div className="wrap">
            <div className="gallery-scroll" role="list" aria-label="Sample book covers">
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#DCF1F9,#6EC1E4)' }}>
                  <span className="spine" />
                  <span className="star" style={{ top: '14%', left: '18%', color: '#fff' }} aria-hidden="true">★</span>
                  <svg width="70" height="70" viewBox="0 0 24 24" fill="#fff" opacity=".95" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <circle cx="9" cy="11" r="1.3" fill="#3A2E2A" />
                    <circle cx="15" cy="11" r="1.3" fill="#3A2E2A" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Luna and the Sleepy Moon</span>
                  <span className="book-meta">Bedtime · ages 2–5</span>
                </div>
              </article>
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#FFE3D6,#FF8A65)' }}>
                  <span className="spine" />
                  <svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" aria-hidden="true">
                    <path d="M3 16l9-12 9 12z" fill="#fff" />
                    <path d="M3 16h18l-2 4H5z" fill="#FFF8F0" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Captain Theo&apos;s Deep-Sea Quest</span>
                  <span className="book-meta">Adventure · ages 4–8</span>
                </div>
              </article>
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#FFF1CC,#FFD166)' }}>
                  <span className="spine" />
                  <span className="star" style={{ top: '20%', right: '18%', color: '#fff' }} aria-hidden="true">★</span>
                  <svg width="70" height="70" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                    <path d="M12 2l2.5 6L21 9l-5 4 1.5 7L12 16l-5.5 4L8 13 3 9l6.5-1z" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Maya&apos;s Birthday Balloon Ride</span>
                  <span className="book-meta">Celebration · ages 3–6</span>
                </div>
              </article>
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#DEF2E8,#7BC8A4)' }}>
                  <span className="spine" />
                  <svg width="66" height="66" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                    <path d="M12 3c4 0 7 3 7 7 0 5-7 11-7 11S5 15 5 10c0-4 3-7 7-7z" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Olly and the Whispering Woods</span>
                  <span className="book-meta">Nature · ages 4–7</span>
                </div>
              </article>
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#E8DBF2,#B99CE0)' }}>
                  <span className="spine" />
                  <span className="star" style={{ bottom: '18%', left: '22%', color: '#fff' }} aria-hidden="true">★</span>
                  <svg width="68" height="68" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                    <path d="M12 2l9 5v6c0 5-4 8-9 9-5-1-9-4-9-9V7z" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Sir Amara and the Kind Dragon</span>
                  <span className="book-meta">Fairytale · ages 5–9</span>
                </div>
              </article>
              <article className="book-card" role="listitem">
                <div className="book-cover" style={{ background: 'linear-gradient(160deg,#FFE3D6,#FFD166)' }}>
                  <span className="spine" />
                  <svg width="70" height="70" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
                  </svg>
                </div>
                <div className="book-body">
                  <span className="book-title">Noah Counts the Stars</span>
                  <span className="book-meta">Bedtime · ages 2–5</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ============ FEATURES ============ */}
        <section className="section" id="features">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Why parents love it</p>
              <h2 className="balance">Made personal, made beautiful, made to keep</h2>
            </div>

            {/* (a) personalized character */}
            <div className="feat-row">
              <div className="feat-art" style={{ background: 'linear-gradient(150deg,var(--primary-soft),var(--accent-soft))' }}>
                <svg viewBox="0 0 120 120" width="150" className="floaty" aria-hidden="true">
                  <ellipse cx="60" cy="74" rx="34" ry="32" fill="#FF8A65" />
                  <ellipse cx="60" cy="80" rx="20" ry="18" fill="#FFF8F0" />
                  <circle cx="49" cy="68" r="5" fill="#3A2E2A" />
                  <circle cx="71" cy="68" r="5" fill="#3A2E2A" />
                  <circle cx="44" cy="78" r="4" fill="#FFB6A0" />
                  <circle cx="76" cy="78" r="4" fill="#FFB6A0" />
                  <path d="M53 79 q7 6 14 0" stroke="#3A2E2A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  <path d="M60 14 l5 12 13 1 -10 9 3 13 -11-7 -11 7 3-13 -10-9 13-1z" fill="#FFD166" />
                </svg>
              </div>
              <div>
                <span className="chip chip--static">🧸 Personalized character</span>
                <h3 style={{ margin: 'var(--s4) 0 var(--s3)' }}>A hero who looks just like them</h3>
                <p className="t-body-lg muted pretty">
                  Choose hair, skin tone, eyes and a name, and your child becomes the star on every
                  page — woven right into the story, not pasted on top.
                </p>
                <p className="tag-note" style={{ marginTop: 'var(--s4)' }}>
                  <span aria-hidden="true">✓</span> Up to 4 characters per book — siblings welcome
                </p>
              </div>
            </div>

            {/* (b) AI illustrations catalog */}
            <div className="feat-row flip">
              <div className="feat-art" style={{ background: 'linear-gradient(150deg,var(--secondary-soft),var(--success-soft))' }}>
                <div className="row-wrap center" style={{ maxWidth: '260px' }}>
                  <span className="tile" style={{ width: '78px', borderColor: '#fff' }}>
                    <span className="tile-art" style={{ background: '#FFE3D6' }}>🎨</span>
                  </span>
                  <span className="tile" style={{ width: '78px', borderColor: '#fff' }}>
                    <span className="tile-art" style={{ background: '#DCF1F9' }}>🌙</span>
                  </span>
                  <span className="tile" style={{ width: '78px', borderColor: '#fff' }}>
                    <span className="tile-art" style={{ background: '#DEF2E8' }}>🐉</span>
                  </span>
                  <span className="tile" style={{ width: '78px', borderColor: '#fff' }}>
                    <span className="tile-art" style={{ background: '#FFF1CC' }}>🚀</span>
                  </span>
                </div>
              </div>
              <div>
                <span className="chip chip--static">🖼️ Illustration styles</span>
                <h3 style={{ margin: 'var(--s4) 0 var(--s3)' }}>Pick the art style you love</h3>
                <p className="t-body-lg muted pretty">
                  Browse a curated catalog of warm, hand-styled looks — from soft watercolour to
                  cosy storybook — and preview your pages before you commit.
                </p>
                <p className="tag-note" style={{ marginTop: 'var(--s4)' }}>
                  <span aria-hidden="true">✓</span> Regenerate any page until it feels just right
                </p>
              </div>
            </div>

            {/* (c) print-ready PDF */}
            <div className="feat-row">
              <div className="feat-art" style={{ background: 'linear-gradient(150deg,var(--accent-soft),var(--primary-soft))' }}>
                <div className="card" style={{ transform: 'rotate(-3deg)', width: '170px', textAlign: 'center' }}>
                  <div className="badge badge--ready" style={{ marginBottom: 'var(--s3)' }}>
                    <span className="dot" /> Print-ready
                  </div>
                  <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="var(--primary-ink)" strokeWidth="1.8" style={{ margin: '0 auto' }} aria-hidden="true">
                    <path d="M6 2h9l3 3v17H6z" />
                    <path d="M15 2v4h4" />
                    <path d="M9 13h6M9 17h6" />
                  </svg>
                  <p className="t-caption muted" style={{ margin: 'var(--s3) 0 0' }}>28 pages · 300 dpi · A4 &amp; Letter</p>
                </div>
              </div>
              <div>
                <span className="chip chip--static">📖 Print-ready PDF</span>
                <h3 style={{ margin: 'var(--s4) 0 var(--s3)' }}>A real book, ready to print</h3>
                <p className="t-body-lg muted pretty">
                  Download a high-resolution PDF formatted for home printing or your favourite
                  photo-book service — sized for both A4 and Letter, with a cover that holds up.
                </p>
                <p className="tag-note" style={{ marginTop: 'var(--s4)' }}>
                  <span aria-hidden="true">✓</span> Yours forever — re-download any time
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============ PRICING ============ */}
        <section className="section deco-wrap" id="pricing" style={{ background: 'var(--bg-deep)' }}>
          <div className="blob blob--mint" style={{ width: '220px', height: '220px', bottom: '-40px', left: '-50px' }} />
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Pricing</p>
              <h2 className="balance">Simple pricing, no surprises</h2>
              <p className="t-body-lg muted pretty">Start free and only pay when you love your book.</p>
            </div>

            <div className="grid price-grid">
              {/* Free Trial */}
              <article className="card price-card">
                <h3 className="t-h4">Free Trial</h3>
                <p className="muted t-caption" style={{ margin: '4px 0 var(--s4)' }}>See the magic before you commit.</p>
                <div className="price-amt">$0</div>
                <ul className="feat-list">
                  <li><span className="ck" aria-hidden="true">✓</span> Build a full personalized character</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Preview the first 5 pages</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Try any illustration style</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Watermarked preview PDF</li>
                </ul>
                <Link className="btn btn--ghost btn--block" href="/login" style={{ marginTop: 'auto' }}>
                  Start for free
                </Link>
              </article>

              {/* Family (popular) */}
              <article className="card card--float price-card popular">
                <div className="between">
                  <h3 className="t-h4">Family</h3>
                  <span className="badge badge--tier">Most popular</span>
                </div>
                <p className="muted t-caption" style={{ margin: '4px 0 var(--s4)' }}>Best for regular bedtime makers.</p>
                <div className="price-amt">$12<small>/mo</small></div>
                <p className="t-caption muted" style={{ marginTop: '4px' }}>or $19 per single book</p>
                <ul className="feat-list">
                  <li><span className="ck" aria-hidden="true">✓</span> Unlimited full books, no watermark</li>
                  <li><span className="ck" aria-hidden="true">✓</span> High-resolution print-ready PDFs</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Up to 4 characters per book</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Regenerate pages anytime</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Re-download forever</li>
                </ul>
                <Link className="btn btn--block" href="/login" style={{ marginTop: 'auto' }}>
                  Create your book
                </Link>
              </article>

              {/* Gift */}
              <article className="card price-card">
                <h3 className="t-h4">Gift</h3>
                <p className="muted t-caption" style={{ margin: '4px 0 var(--s4)' }}>One special book, beautifully boxed.</p>
                <div className="price-amt">$29</div>
                <ul className="feat-list">
                  <li><span className="ck" aria-hidden="true">✓</span> One personalized print-ready book</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Premium hardcover-style PDF cover</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Add a printed dedication page</li>
                  <li><span className="ck" aria-hidden="true">✓</span> Send as a gift link</li>
                </ul>
                <Link className="btn btn--secondary btn--block" href="/login" style={{ marginTop: 'auto' }}>
                  Gift a book
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* ============ TESTIMONIALS ============ */}
        <section className="section" id="reviews">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Happy families</p>
              <h2 className="balance">The story that gets read again and again</h2>
            </div>
            <div className="grid tcards">
              <article className="card">
                <span className="stars-gold" aria-hidden="true">★★★★★</span>
                <p className="t-body-lg pretty" style={{ margin: 'var(--s3) 0 var(--s5)' }}>
                  &ldquo;My daughter gasped when she saw herself on the cover. We&apos;ve read it
                  every single night since — it&apos;s become her favourite thing in the world.&rdquo;
                </p>
                <div className="row">
                  <span className="avatar" style={{ background: 'linear-gradient(135deg,#FFD166,#FF8A65)' }}>EM</span>
                  <div>
                    <strong>Emily M.</strong>
                    <div className="t-caption muted">mom of 2</div>
                  </div>
                </div>
              </article>
              <article className="card">
                <span className="stars-gold" aria-hidden="true">★★★★★</span>
                <p className="t-body-lg pretty" style={{ margin: 'var(--s3) 0 var(--s5)' }}>
                  &ldquo;I&apos;m not crafty at all, and I made something that looks professionally
                  illustrated in ten minutes. The print quality genuinely surprised me.&rdquo;
                </p>
                <div className="row">
                  <span className="avatar" style={{ background: 'linear-gradient(135deg,#6EC1E4,#49AAD4)' }}>SR</span>
                  <div>
                    <strong>Sofia R.</strong>
                    <div className="t-caption muted">mom of 1</div>
                  </div>
                </div>
              </article>
              <article className="card">
                <span className="stars-gold" aria-hidden="true">★★★★★</span>
                <p className="t-body-lg pretty" style={{ margin: 'var(--s3) 0 var(--s5)' }}>
                  &ldquo;I gifted one to my nephew for his birthday with both cousins in the story.
                  My sister cried. Easily the best present I&apos;ve ever given.&rdquo;
                </p>
                <div className="row">
                  <span className="avatar" style={{ background: 'linear-gradient(135deg,#7BC8A4,#6EC1E4)' }}>AD</span>
                  <div>
                    <strong>Aisha D.</strong>
                    <div className="t-caption muted">aunt of 2</div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section className="section" id="faq" style={{ background: 'var(--bg-deep)' }}>
          <div className="wrap-narrow">
            <div className="section-head">
              <p className="eyebrow">Questions</p>
              <h2 className="balance">Everything you might be wondering</h2>
            </div>

            <details className="acc">
              <summary>
                Is my child&apos;s photo safe? <span className="plus" aria-hidden="true">+</span>
              </summary>
              <div className="acc-body">
                You don&apos;t need to upload a photo at all — you build your child&apos;s character
                from simple choices like hair, eyes and skin tone. If you ever do add a reference
                image, it&apos;s encrypted, used only to create your book, and you can delete it any
                time. We never sell or share your family&apos;s data.
              </div>
            </details>

            <details className="acc">
              <summary>
                How long does it take? <span className="plus" aria-hidden="true">+</span>
              </summary>
              <div className="acc-body">
                Setting up your character and choosing a story takes about a minute. Writing and
                illustrating your full book usually finishes in just a few minutes — you can watch
                the pages appear, then download the moment it&apos;s ready.
              </div>
            </details>

            <details className="acc">
              <summary>
                Can I edit the story? <span className="plus" aria-hidden="true">+</span>
              </summary>
              <div className="acc-body">
                Absolutely. You can tweak names and wording, swap a scene, or regenerate any page or
                illustration until it feels just right. Nothing is locked in — it&apos;s your book.
              </div>
            </details>

            <details className="acc">
              <summary>
                What&apos;s the print quality like? <span className="plus" aria-hidden="true">+</span>
              </summary>
              <div className="acc-body">
                Every paid book exports as a high-resolution 300 dpi PDF, formatted for both A4 and
                Letter. It prints beautifully at home and works perfectly with photo-book and
                print-on-demand services for a proper bound keepsake.
              </div>
            </details>

            <details className="acc">
              <summary>
                Can I gift it? <span className="plus" aria-hidden="true">+</span>
              </summary>
              <div className="acc-body">
                Yes — our Gift plan creates one special book with a premium cover and an optional
                printed dedication page. You can send it as a gift link, or download and print it to
                wrap up yourself.
              </div>
            </details>
          </div>
        </section>

        {/* ============ FINAL CTA ============ */}
        <section className="section">
          <div className="wrap">
            <div className="finalcta deco-wrap">
              <span className="star" style={{ top: '18%', left: '14%', fontSize: '20px' }} aria-hidden="true">★</span>
              <span className="star" style={{ top: '26%', right: '16%', fontSize: '15px' }} aria-hidden="true">★</span>
              <svg className="mascot floaty" viewBox="0 0 120 120" aria-hidden="true">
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
              <h2 className="balance" style={{ maxWidth: '18ch', marginInline: 'auto' }}>Ready to make a little magic?</h2>
              <p className="t-body-lg muted pretty" style={{ maxWidth: '46ch', margin: 'var(--s3) auto var(--s6)' }}>
                Your child&apos;s first storybook starring them is just a minute away. Start free —
                no card needed.
              </p>
              <Link className="btn btn--lg" href="/login">
                Create your book
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ============ FOOTER ============ */}
      <footer className="section" style={{ paddingBottom: 'var(--s6)' }}>
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <a className="brand" href="#top">
                <svg className="brand-mark" viewBox="0 0 120 120" aria-hidden="true">
                  <ellipse cx="60" cy="74" rx="34" ry="32" fill="#FF8A65" />
                  <ellipse cx="60" cy="80" rx="20" ry="18" fill="#FFF8F0" />
                  <circle cx="49" cy="68" r="5" fill="#3A2E2A" />
                  <circle cx="71" cy="68" r="5" fill="#3A2E2A" />
                  <circle cx="44" cy="78" r="4" fill="#FFB6A0" />
                  <circle cx="76" cy="78" r="4" fill="#FFB6A0" />
                  <path d="M53 79 q7 6 14 0" stroke="#3A2E2A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  <path d="M60 14 l5 12 13 1 -10 9 3 13 -11-7 -11 7 3-13 -10-9 13-1z" fill="#FFD166" />
                </svg>
                StoryCraft
              </a>
              <p className="muted t-caption pretty" style={{ marginTop: 'var(--s3)', maxWidth: '32ch' }}>
                Personalized, illustrated children&apos;s books that make your little one the hero —
                printable keepsakes made in minutes.
              </p>
            </div>
            <div className="foot-col">
              <h4>Product</h4>
              <a href="#how">How it works</a>
              <a href="#gallery">Sample books</a>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
            </div>
            <div className="foot-col">
              <h4>Support</h4>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
            </div>
          </div>
          <hr className="divider" style={{ margin: 'var(--s6) 0 var(--s4)' }} />
          <div className="between">
            <p className="t-caption muted" style={{ margin: 0 }}>© 2026 StoryCraft. Made with warmth for little readers.</p>
            <p className="t-caption muted" style={{ margin: 0 }}>Pip the book sprite says hello 👋</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
