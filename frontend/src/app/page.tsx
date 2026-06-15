'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getTokens } from '@/lib/auth';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (getTokens()) {
      router.replace('/characters');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return null;
}
