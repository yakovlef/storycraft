# StoryCraft — Roadmap (MVP)

## Фаза 0 — Инфраструктура [DONE]
- [x] Монорепо: `backend/` (Nest.js), `frontend/` (Next.js)
- [x] `docker-compose.yml` — PostgreSQL, Redis, MinIO (S3)
- [x] Dockerfile для backend и frontend (деплой через Dokploy)
- [x] Prisma — инициализация, подключение к PostgreSQL
- [x] BullMQ — подключение через Redis

---

## Фаза 1 — Пользователи и авторизация [DONE]
- [x] Prisma-схема: User, Child (один ко многим)
- [x] Google OAuth через Passport.js (Nest.js)
- [x] JWT-сессии (access + refresh token)
- [x] CRUD Children — привязка детей к пользователю
- [x] Frontend: логин, базовый layout, профиль с детьми

---

## Фаза 2 — Шаблоны и книги [DONE]
- [x] Prisma-схема: Template, TemplatePage, Book, BookPage
- [x] S3/MinIO модуль для загрузки файлов
- [x] Админка: CRUD шаблонов (структура, страницы, обложка) с RolesGuard
- [x] Пользовательский флоу: выбор шаблона → кастомизация (имя, стилистика) → создание Book
- [x] Frontend: каталог шаблонов, экран кастомизации, страница книги

---

## Фаза 3 — Генерация контента (AI) [DONE]
- [x] AiService: OpenAI (gpt-4o-mini) — генерация текста под ребёнка
- [x] AiService: DALL-E 3 — генерация иллюстраций по промптам
- [x] BullMQ-очередь «generation» — асинхронная генерация с прогрессом
- [x] GenerationController: POST /books/:id/generate, GET /books/jobs/:jobId
- [x] Frontend: кнопка генерации, прогресс-бар, поллинг статуса

---

## Фаза 4 — PDF-генерация
- [ ] Puppeteer — рендер страниц книги в PDF
- [ ] BullMQ-job для генерации PDF
- [ ] Сохранение PDF в S3, ссылка на скачивание
- [ ] Frontend: кнопка «Скачать PDF», превью

**Проверка:** книга рендерится в PDF, файл скачивается корректно.

---

## Фаза 5 — Подписки и оплата (Stripe)
- [ ] Stripe интеграция (test mode)
- [ ] Prisma-схема: Subscription (план, статус, даты)
- [ ] Ограничение доступа — генерация/скачивание по подписке
- [ ] Webhook-обработка платежей
- [ ] Frontend: выбор плана, оплата

**Проверка:** оформление подписки → доступ к генерации.

---

## После MVP
- [ ] Рейтинги книг/шаблонов
- [ ] Реферальная программа
- [ ] Paddle как альтернативный платёжный провайдер
