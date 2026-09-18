'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens, readJson } from '@/lib/auth';
import './billing.css';

interface Subscription {
  status: string;
  currentPeriodEnd: string | null;
}

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  invoiceUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/** Returns null rather than a formatted invalid value when the input cannot parse. */
function formatDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return dateFormat.format(parsed);
}

function formatAmount(minorUnits: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(minorUnits / 100);
}

function BillingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [subscriptionError, setSubscriptionError] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsError, setPaymentsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }

    let cancelled = false;
    // The session_id parameter is what triggers the backend return-sync, so no
    // polling or separate verification request is needed.
    const subPath = sessionId
      ? `/billing/subscription?session_id=${encodeURIComponent(sessionId)}`
      : '/billing/subscription';

    Promise.all([
      fetchWithAuth(subPath).catch(() => null),
      fetchWithAuth('/billing/payments').catch(() => null),
    ]).then(async ([subRes, payRes]) => {
      if (cancelled) return;

      // Only a 401 logs the user out; a billing read failure never does.
      if (subRes?.status === 401 || payRes?.status === 401) {
        clearTokens();
        router.replace('/login');
        return;
      }

      if (subRes?.ok) {
        const data = await readJson<Subscription>(subRes);
        if (!cancelled) setSubscription(data?.status ? data : null);
      } else if (!cancelled) {
        setSubscriptionError(true);
      }

      if (payRes?.ok) {
        const data = await readJson<Payment[]>(payRes);
        if (!cancelled) setPayments(data ?? []);
      } else if (!cancelled) {
        setPaymentsError(true);
      }

      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [router, sessionId]);

  const isActive = subscription?.status === 'active';

  async function goToStripe(path: string) {
    setPending(true);
    setActionError(null);
    try {
      // Empty body on purpose: the server reads the price and the customer from
      // its own records, never from the request.
      const res = await fetchWithAuth(path, { method: 'POST' });
      if (!res.ok) throw new Error('request failed');
      const body = await readJson<{ url: string }>(res);
      if (!body?.url) throw new Error('no url');
      const { url } = body;
      // Full navigation, not a router push — the destination is another origin.
      window.location.href = url;
    } catch {
      setPending(false);
      setActionError("Couldn't reach Stripe. Try again.");
    }
  }

  if (loading) {
    return (
      <div className="wrap-narrow stack">
        <h1 className="t-h2">Billing</h1>
        <div className="card card--pad-lg stack">
          <div className="skel" style={{ height: 15, width: '30%', borderRadius: 6 }} />
          <div className="skel" style={{ height: 24, width: '55%', borderRadius: 6 }} />
        </div>
        <h2 className="t-h4">Payment history</h2>
        <div className="stack">
          <div className="skel" style={{ height: 44, borderRadius: 10 }} />
          <div className="skel" style={{ height: 44, borderRadius: 10 }} />
          <div className="skel" style={{ height: 44, borderRadius: 10 }} />
        </div>
      </div>
    );
  }

  const periodEnd = formatDate(subscription?.currentPeriodEnd ?? null);

  return (
    <div className="wrap-narrow stack">
      <h1 className="t-h2">Billing</h1>

      <div className="card card--pad-lg stack">
        {subscriptionError ? (
          <p className="error-text">Couldn&apos;t load your subscription. Try refreshing.</p>
        ) : (
          <>
            <div className="between">
              <div>
                <span className="label">Status</span>
                <p className="t-h3">
                  {isActive
                    ? periodEnd
                      ? `Active until ${periodEnd}`
                      : 'Active'
                    : 'Not subscribed'}
                </p>
              </div>

              {isActive ? (
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={pending}
                  onClick={() => goToStripe('/billing/portal')}
                >
                  Manage subscription
                </button>
              ) : (
                <button
                  type="button"
                  className="btn"
                  disabled={pending}
                  onClick={() => goToStripe('/billing/checkout')}
                >
                  Subscribe — $5/mo
                </button>
              )}
            </div>

            {!isActive && (
              <p className="t-body muted">
                Subscribe to unlock unlimited story generation, AI illustrations, and
                reusable characters.
              </p>
            )}
          </>
        )}
      </div>

      {actionError && <p className="error-text">{actionError}</p>}

      <h2 className="t-h4">Payment history</h2>

      {paymentsError ? (
        <p className="error-text">Couldn&apos;t load your payment history.</p>
      ) : payments.length === 0 ? (
        <div className="empty">
          <h3>No payments yet</h3>
          <p className="t-body-lg muted">
            Your receipts will appear here after your first payment.
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="pay-table-wrap">
            <table className="pay-table">
              <caption className="sr-only">Payment history</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  // paidAt is null on failed rows, so the fallback is required.
                  const shown = formatDate(payment.paidAt ?? payment.createdAt);
                  return (
                    <tr key={payment.id}>
                      <td className="t-caption">{shown}</td>
                      <td>{formatAmount(payment.amount, payment.currency)}</td>
                      <td>
                        {payment.status === 'paid' ? (
                          <span className="badge badge--ready">Paid</span>
                        ) : (
                          <span
                            className="badge"
                            style={{
                              background: 'var(--danger-soft)',
                              color: 'var(--danger)',
                            }}
                          >
                            Failed
                          </span>
                        )}
                      </td>
                      <td>
                        {payment.invoiceUrl ? (
                          <a
                            href={payment.invoiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View invoice from ${shown ?? 'this payment'}`}
                          >
                            View invoice ↗
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BillingPageWrapper() {
  return (
    <Suspense fallback={null}>
      <BillingPage />
    </Suspense>
  );
}
