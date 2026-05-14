'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';

interface TemplatePage {
  id: string;
  pageNumber: number;
  textPrompt: string;
  imagePrompt: string | null;
  layout: string;
}

interface Template {
  id: string;
  title: string;
  description: string | null;
  style: string | null;
  pageCount: number;
  pages: TemplatePage[];
}

export default function TemplateDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [template, setTemplate] = useState<Template | null>(null);
  const [childName, setChildName] = useState('');
  const [style, setStyle] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    fetchWithAuth(`/templates/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        setTemplate(data);
        setStyle(data.style || '');
      });
  }, [params.id, router]);

  async function createBook() {
    if (!childName.trim()) return;
    setCreating(true);
    const res = await fetchWithAuth('/books', {
      method: 'POST',
      body: JSON.stringify({
        templateId: template!.id,
        childName,
        style: style || undefined,
      }),
    });
    if (res.ok) {
      const book = await res.json();
      router.push(`/books/${book.id}`);
    }
    setCreating(false);
  }

  if (!template) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <button
        onClick={() => router.push('/templates')}
        className="mb-6 text-sm text-zinc-500 hover:text-zinc-700"
      >
        &larr; Все шаблоны
      </button>

      <h1 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        {template.title}
      </h1>
      {template.description && (
        <p className="mb-6 text-zinc-500">{template.description}</p>
      )}

      <div className="mb-8 rounded-xl border border-zinc-200 p-6 dark:border-zinc-700">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Создать книгу
        </h2>
        <div className="mb-4 space-y-3">
          <input
            type="text"
            placeholder="Имя ребёнка"
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          />
          <input
            type="text"
            placeholder="Стиль (необязательно)"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>
        <button
          onClick={createBook}
          disabled={creating || !childName.trim()}
          className="w-full rounded-lg bg-zinc-900 px-6 py-3 text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {creating ? 'Создание...' : 'Создать книгу'}
        </button>
      </div>

      <h3 className="mb-3 text-sm font-medium text-zinc-500">
        Структура ({template.pages.length} стр.)
      </h3>
      <ul className="space-y-2">
        {template.pages.map((page) => (
          <li
            key={page.id}
            className="rounded-lg border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-700"
          >
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              Стр. {page.pageNumber}
            </span>
            <span className="ml-2 text-zinc-500">{page.textPrompt}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
