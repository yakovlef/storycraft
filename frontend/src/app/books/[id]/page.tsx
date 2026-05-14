'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';

interface Illustration {
  id: string;
  imageUrl: string;
  prompt: string;
}

interface BookIllustration {
  id: string;
  illustration: Illustration;
}

interface BookPage {
  id: string;
  pageNumber: number;
  text: string | null;
  bookIllustrations: BookIllustration[];
}

interface Book {
  id: string;
  childName: string;
  style: string | null;
  status: string;
  pdfUrl: string | null;
  template: { title: string };
  pages: BookPage[];
}

export default function BookDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [book, setBook] = useState<Book | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [generating, setGenerating] = useState(false);

  const loadBook = useCallback(async () => {
    const res = await fetchWithAuth(`/books/${params.id}`);
    if (res.ok) setBook(await res.json());
  }, [params.id]);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    loadBook();
  }, [router, loadBook]);

  useEffect(() => {
    if (!jobId || !generating) return;

    const interval = setInterval(async () => {
      const res = await fetchWithAuth(`/books/jobs/${jobId}`);
      if (!res.ok) return;
      const data = await res.json();
      setProgress(data.progress ?? 0);

      if (data.state === 'completed' || data.state === 'failed') {
        setGenerating(false);
        setJobId(null);
        loadBook();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [jobId, generating, loadBook]);

  async function startGeneration() {
    setGenerating(true);
    setProgress(0);
    const res = await fetchWithAuth(`/books/${params.id}/generate`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      setJobId(data.jobId);
      setBook((prev) => (prev ? { ...prev, status: 'GENERATING' } : prev));
    } else {
      setGenerating(false);
    }
  }

  if (!book) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Загрузка...</p>
      </div>
    );
  }

  const statusLabels: Record<string, string> = {
    DRAFT: 'Черновик',
    GENERATING: 'Генерация...',
    READY: 'Готова',
    FAILED: 'Ошибка',
  };

  const canGenerate = book.status === 'DRAFT' || book.status === 'FAILED';

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <button
        onClick={() => router.push('/templates')}
        className="mb-6 text-sm text-zinc-500 hover:text-zinc-700"
      >
        &larr; Шаблоны
      </button>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {book.template.title}
          </h1>
          <p className="text-zinc-500">для {book.childName}</p>
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm dark:bg-zinc-800">
          {statusLabels[book.status] || book.status}
        </span>
      </div>

      {canGenerate && (
        <button
          onClick={startGeneration}
          disabled={generating}
          className="mb-6 w-full rounded-lg bg-zinc-900 px-6 py-3 text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {generating ? 'Запуск...' : 'Сгенерировать контент'}
        </button>
      )}

      {generating && (
        <div className="mb-6">
          <div className="mb-2 flex justify-between text-sm text-zinc-500">
            <span>Генерация контента...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-2 rounded-full bg-zinc-900 transition-all dark:bg-zinc-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div className="space-y-3">
        {book.pages.map((page) => (
          <div
            key={page.id}
            className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
          >
            <div className="mb-2 text-xs font-medium text-zinc-400">
              Страница {page.pageNumber}
            </div>
            {page.text ? (
              <p className="text-sm text-zinc-700 dark:text-zinc-300">{page.text}</p>
            ) : (
              <p className="text-sm italic text-zinc-400">Текст будет сгенерирован</p>
            )}
            {page.bookIllustrations.length > 0 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {page.bookIllustrations.map((bi) => (
                  <img
                    key={bi.id}
                    src={bi.illustration.imageUrl}
                    alt={bi.illustration.prompt}
                    className="h-32 w-32 rounded-lg object-cover"
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
