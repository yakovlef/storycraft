'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';

interface Template {
  id: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  style: string | null;
  pageCount: number;
}

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth('/templates')
      .then((res) => res.json())
      .then((data) => {
        setTemplates(data);
        setLoading(false);
      });
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Загрузка шаблонов...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Шаблоны книжек
        </h1>
        <button
          onClick={() => router.push('/profile')}
          className="text-sm text-zinc-500 hover:text-zinc-700"
        >
          Профиль
        </button>
      </div>

      {templates.length === 0 && (
        <p className="text-zinc-500">Пока нет доступных шаблонов</p>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <div
            key={template.id}
            className="cursor-pointer rounded-2xl border border-zinc-200 p-6 transition-shadow hover:shadow-lg dark:border-zinc-700"
            onClick={() => router.push(`/templates/${template.id}`)}
          >
            {template.coverImage && (
              <div className="mb-4 h-40 rounded-lg bg-zinc-100 dark:bg-zinc-800" />
            )}
            <h2 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {template.title}
            </h2>
            {template.description && (
              <p className="mb-3 text-sm text-zinc-500">{template.description}</p>
            )}
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span>{template.pageCount} стр.</span>
              {template.style && <span>{template.style}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
