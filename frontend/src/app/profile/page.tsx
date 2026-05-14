'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens, clearTokens } from '@/lib/auth';

interface Child {
  id: string;
  name: string;
  age: number | null;
  gender: string | null;
  interests: string[];
}

interface User {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [children, setChildren] = useState<Child[]>([]);
  const [newChild, setNewChild] = useState({ name: '', age: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getTokens()) {
      router.replace('/login');
      return;
    }
    loadData();
  }, [router]);

  async function loadData() {
    const [userRes, childrenRes] = await Promise.all([
      fetchWithAuth('/auth/me'),
      fetchWithAuth('/children'),
    ]);

    if (!userRes.ok) {
      clearTokens();
      router.replace('/login');
      return;
    }

    setUser(await userRes.json());
    setChildren(await childrenRes.json());
    setLoading(false);
  }

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    if (!newChild.name.trim()) return;

    await fetchWithAuth('/children', {
      method: 'POST',
      body: JSON.stringify({
        name: newChild.name,
        age: newChild.age ? parseInt(newChild.age) : undefined,
      }),
    });
    setNewChild({ name: '', age: '' });
    loadData();
  }

  async function deleteChild(id: string) {
    await fetchWithAuth(`/children/${id}`, { method: 'DELETE' });
    loadData();
  }

  async function logout() {
    await fetchWithAuth('/auth/logout', { method: 'POST' });
    clearTokens();
    router.replace('/login');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {user?.name || user?.email}
          </h1>
          <p className="text-zinc-500">{user?.email}</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Выйти
        </button>
      </div>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Дети
        </h2>

        {children.length === 0 && (
          <p className="mb-4 text-zinc-500">Пока нет добавленных детей</p>
        )}

        <ul className="mb-6 space-y-3">
          {children.map((child) => (
            <li
              key={child.id}
              className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
            >
              <div>
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {child.name}
                </span>
                {child.age && (
                  <span className="ml-2 text-zinc-500">
                    {child.age} лет
                  </span>
                )}
              </div>
              <button
                onClick={() => deleteChild(child.id)}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Удалить
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={addChild} className="flex gap-3">
          <input
            type="text"
            placeholder="Имя ребёнка"
            value={newChild.name}
            onChange={(e) => setNewChild({ ...newChild, name: e.target.value })}
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          />
          <input
            type="number"
            placeholder="Возраст"
            value={newChild.age}
            onChange={(e) => setNewChild({ ...newChild, age: e.target.value })}
            className="w-24 rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          />
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-6 py-2 text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Добавить
          </button>
        </form>
      </section>
    </div>
  );
}
