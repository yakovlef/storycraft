'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchWithAuth, getTokens, clearTokens, readJson } from '@/lib/auth';
import './shell.css';

interface Me {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Code-point-safe initials: never index a string by UTF-16 code unit, which
 * returns half a surrogate pair for characters outside the BMP. */
function getInitials(identity: string): string {
  const [firstWord, secondWord] = identity.trim().split(/\s+/).filter(Boolean);
  if (!firstWord) return '';
  const [firstChar] = Array.from(firstWord);
  if (!secondWord) return firstChar ?? '';
  const [secondChar] = Array.from(secondWord);
  return `${firstChar ?? ''}${secondChar ?? ''}`;
}

function BrandIcon() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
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
  );
}

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v15l-7-3-7 3z" />
      <path d="M18 3h2a1 1 0 0 1 1 1v15" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconPeople() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M16 6a3 3 0 0 1 0 6" />
      <path d="M17 14.5a5 5 0 0 1 3.5 4.5" />
    </svg>
  );
}

function IconGear() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 13.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.3l-.1.1A2 2 0 1 1 4.1 15.5l.1-.1a1.7 1.7 0 0 0-1.2-2.9H2.8a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.3-2.9l-.1-.1A2 2 0 1 1 6.9 2.7l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

function IconCard() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 9.5h19" />
    </svg>
  );
}

const NAV_LINKS = [
  { href: '/stories', label: 'My Books', icon: <IconBook /> },
  { href: '/create', label: 'Create New Book', icon: <IconPlus /> },
  { href: '/characters', label: 'My Characters', icon: <IconPeople /> },
  { href: '/billing', label: 'Billing', icon: <IconCard /> },
  { href: '/settings', label: 'Settings', icon: <IconGear /> },
];

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchWithAuth('/auth/me'),
      // A billing read must never log the user out, so its failure is absorbed here.
      fetchWithAuth('/billing/subscription').catch(() => null),
    ]).then(async ([meRes, subRes]) => {
      if (cancelled) return;
      if (!meRes.ok) {
        clearTokens();
        router.replace('/login');
        return;
      }
      const data = await readJson<Me>(meRes);

      let subscribed = false;
      if (subRes?.ok) {
        const sub = await readJson<{ status?: string }>(subRes);
        subscribed = sub?.status === 'active';
      }

      if (cancelled) return;
      setMe(data);
      setIsSubscribed(subscribed);
      setReady(true);
    })
      // Never leave the shell unrendered: a thrown read still paints the chrome.
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready) return null;

  const [emailLocalPart] = me?.email ? me.email.split('@') : [''];
  const identity = me?.name || emailLocalPart;
  const currentLabel = NAV_LINKS.find((link) => isActive(pathname, link.href))?.label ?? '';

  return (
    <>
      <div className="app">
        <a href="#main" className="sr-only">
          Skip to main content
        </a>

        <aside className="sidebar app-sidebar">
          <Link className="brand side-brand" href="/stories" aria-label="StoryCraft home">
            <BrandIcon />
            <span>StoryCraft</span>
          </Link>

          <nav className="side-nav" aria-label="Main">
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`side-link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.icon}
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="app-main">
          <header className="app-topbar">
            <div className="topbar-inner">
              <nav className="crumbs" aria-label="Breadcrumb">
                <span className="here">{currentLabel}</span>
              </nav>
              <div className="topbar-right">
                {isSubscribed && (
                  <span className="badge badge--tier hide-mobile">Subscribed</span>
                )}
                <div className="avatar" title={identity || undefined} aria-label={identity || undefined}>
                  {identity ? getInitials(identity) : null}
                </div>
              </div>
            </div>
          </header>

          <main className="app-content" id="main">
            {children}
          </main>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Main mobile">
        {(() => {
          const booksActive = isActive(pathname, '/stories');
          const charactersActive = isActive(pathname, '/characters');
          const billingActive = isActive(pathname, '/billing');
          const settingsActive = isActive(pathname, '/settings');
          return (
            <>
              <Link href="/stories" className={booksActive ? 'is-active' : undefined} aria-current={booksActive ? 'page' : undefined}>
                <IconBook />
                Books
              </Link>
              <Link href="/characters" className={charactersActive ? 'is-active' : undefined} aria-current={charactersActive ? 'page' : undefined}>
                <IconPeople />
                Characters
              </Link>
              <Link href="/create" className="btn mobile-fab" aria-label="Create a new book">
                <span aria-hidden="true">＋</span>
              </Link>
              <Link href="/billing" className={billingActive ? 'is-active' : undefined} aria-current={billingActive ? 'page' : undefined}>
                <IconCard />
                Billing
              </Link>
              <Link href="/settings" className={settingsActive ? 'is-active' : undefined} aria-current={settingsActive ? 'page' : undefined}>
                <IconGear />
                Settings
              </Link>
            </>
          );
        })()}
      </nav>
    </>
  );
}
