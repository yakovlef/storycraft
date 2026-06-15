'use client';

import { useRouter } from 'next/navigation';

export default function WelcomePage() {
  const router = useRouter();

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-10 text-center">
      <h1 className="mb-4 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
        Welcome to Your Magical Storytelling Journey!
      </h1>
      <p className="mb-10 text-lg text-zinc-600 dark:text-zinc-400">
        You&rsquo;re about to unlock a world of personalized bedtime stories that
        will captivate your child&rsquo;s imagination and create lasting memories
        together.
      </p>

      <button
        onClick={() => router.push('/characters/new')}
        className="mb-12 rounded-xl bg-zinc-900 px-8 py-4 text-lg font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        Create Your First Character
      </button>

      <div className="space-y-1 text-sm text-zinc-500">
        <p>Join over 80,000 families creating magical memories every night</p>
        <p>4.8/5 rating from our families</p>
      </div>
    </div>
  );
}
