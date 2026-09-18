'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { fetchWithAuth, setTokens } from '@/lib/auth';

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');

    if (accessToken && refreshToken) {
      setTokens(accessToken, refreshToken);

      // Delete on read: the marker is one-shot, so an abandoned checkout can never
      // redirect a later, unrelated login into a payment page.
      const checkoutIntent = localStorage.getItem('sc_checkout_intent');
      localStorage.removeItem('sc_checkout_intent');

      if (checkoutIntent) {
        fetchWithAuth('/billing/checkout', { method: 'POST' })
          .then(async (res) => {
            if (!res.ok) throw new Error('checkout failed');
            const { url } = (await res.json()) as { url: string };
            window.location.href = url;
          })
          // The billing page is the recovery: its Subscribe button lets them retry.
          .catch(() => router.replace('/billing'));
        return;
      }

      router.replace('/characters');
    } else {
      router.replace('/login');
    }
  }, [searchParams, router]);

  return <p className="text-lg">Авторизация...</p>;
}

export default function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense fallback={<p className="text-lg">Загрузка...</p>}>
        <CallbackHandler />
      </Suspense>
    </div>
  );
}
