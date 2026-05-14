# Фаза 0 — Инфраструктура

## Структура проекта

```
storycraft/
├── docker-compose.yml          # PostgreSQL, Redis, MinIO
├── .gitignore
├── CLAUDE.md                   # Правила разработки
├── ROADMAP.md                  # План по фазам
├── DRAFT.md                    # Исходное описание проекта
├── docs/                       # Документация по фазам
├── backend/                    # Nest.js (API)
│   ├── Dockerfile              # Multi-stage build, node:20-alpine
│   ├── .env                    # DATABASE_URL, REDIS_HOST, REDIS_PORT
│   ├── prisma.config.ts        # Конфиг Prisma
│   ├── prisma/
│   │   └── schema.prisma       # Схема БД (PostgreSQL, prisma-client-js)
│   ├── nest-cli.json
│   ├── tsconfig.json
│   └── src/
│       ├── main.ts
│       ├── app.module.ts       # PrismaModule + BullMQ
│       ├── app.controller.ts
│       ├── app.service.ts
│       └── prisma/
│           ├── prisma.module.ts    # @Global модуль
│           └── prisma.service.ts   # PrismaClient wrapper
└── frontend/                   # Next.js (UI)
    ├── Dockerfile              # Multi-stage build, standalone output
    ├── next.config.ts          # output: "standalone"
    ├── tsconfig.json
    └── src/
        └── app/                # App Router
```

## Стек

| Компонент | Технология | Версия |
|-----------|-----------|--------|
| Backend | Nest.js | 11 |
| Frontend | Next.js | 16 |
| ORM | Prisma | 6 (prisma-client-js) |
| Очереди | BullMQ + @nestjs/bullmq | latest |
| БД | PostgreSQL | 16 (alpine) |
| Кэш/очереди | Redis | 7 (alpine) |
| S3-хранилище | MinIO | latest |

## Команды

### Docker-окружение

```bash
# Поднять всё окружение (PostgreSQL, Redis, MinIO)
docker-compose up -d

# Остановить
docker-compose down
```

### Backend

```bash
cd backend

# Установить зависимости
npm install

# Сгенерировать Prisma-клиент
npx prisma generate

# Запустить в dev-режиме
npm run start:dev

# Собрать для продакшена
npm run build

# Применить миграции (после создания схемы)
npx prisma migrate dev
```

### Frontend

```bash
cd frontend

# Установить зависимости
npm install

# Запустить в dev-режиме
npm run dev

# Собрать для продакшена
npm run build
```

## Переменные окружения (backend/.env)

```env
DATABASE_URL="postgresql://storycraft:storycraft@localhost:5432/storycraft?schema=public"
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Docker-сервисы

| Сервис | Порт | Креды |
|--------|------|-------|
| PostgreSQL | 5432 | storycraft / storycraft |
| Redis | 6379 | — |
| MinIO (API) | 9000 | minioadmin / minioadmin |
| MinIO (Console) | 9001 | minioadmin / minioadmin |

## Архитектурные решения

- **PrismaModule** — глобальный (`@Global`), доступен во всех модулях без повторного импорта
- **BullMQ** — подключён в AppModule через `BullModule.forRoot`, готов к регистрации очередей
- **Dockerfile** — multi-stage build для минимального размера образа
- **Frontend standalone** — `output: "standalone"` для оптимального Docker-деплоя

## Известные ограничения

- Локальный Node.js v20.6.1 — рекомендуется обновить до >=20.19 для совместимости с Prisma 7 и свежими пакетами
- В Docker используется node:20-alpine (свежая 20.x), проблемы нет
