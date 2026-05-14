# Фаза 2 — Шаблоны и книги

## Prisma-схема (новые модели)

### Template
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| title | String | Название шаблона |
| description | String? | Описание |
| coverImage | String? | S3-ключ обложки |
| style | String? | Стиль по умолчанию |
| pageCount | Int | Кол-во страниц (default 10) |
| isPublished | Boolean | Опубликован для пользователей |
| pages | TemplatePage[] | Страницы шаблона |

### TemplatePage
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| pageNumber | Int | Номер страницы (unique в рамках template) |
| textPrompt | String | Промпт для генерации текста |
| imagePrompt | String? | Промпт для генерации иллюстрации |
| layout | String | Макет страницы (default "text-left") |

### Book
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| childName | String | Имя ребёнка в книге |
| style | String? | Стиль книги |
| status | BookStatus | DRAFT / GENERATING / READY / FAILED |
| pdfUrl | String? | S3-ключ готового PDF |
| userId | FK → User | Владелец |
| templateId | FK → Template | Шаблон-основа |
| pages | BookPage[] | Страницы книги |

### BookPage
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| pageNumber | Int | Номер (unique в рамках book) |
| text | String? | Сгенерированный текст |
| imageUrl | String? | S3-ключ иллюстрации |

## Backend API

### Templates (публичные)

| Метод | Путь | Guard | Описание |
|-------|------|-------|----------|
| GET | /templates | — | Список опубликованных шаблонов |
| GET | /templates/:id | — | Детали шаблона со страницами |

### Templates (админ)

| Метод | Путь | Guard | Описание |
|-------|------|-------|----------|
| GET | /templates/admin | JWT + ADMIN | Все шаблоны (вкл. неопубликованные) |
| POST | /templates | JWT + ADMIN | Создать шаблон |
| PATCH | /templates/:id | JWT + ADMIN | Обновить шаблон |
| DELETE | /templates/:id | JWT + ADMIN | Удалить шаблон |
| POST | /templates/:id/cover | JWT + ADMIN | Загрузить обложку (multipart) |
| POST | /templates/:id/pages | JWT + ADMIN | Добавить страницу |
| PATCH | /templates/pages/:pageId | JWT + ADMIN | Обновить страницу |
| DELETE | /templates/pages/:pageId | JWT + ADMIN | Удалить страницу |

### Books (пользователь, все под JwtAuthGuard)

| Метод | Путь | Описание |
|-------|------|----------|
| GET | /books | Список книг пользователя |
| GET | /books/:id | Детали книги со страницами |
| POST | /books | Создать: { templateId, childName, style? } |
| DELETE | /books/:id | Удалить книгу |

## Backend-структура (новые файлы)

```
backend/src/
├── s3/
│   ├── s3.module.ts         # @Global модуль
│   └── s3.service.ts        # upload, getSignedUrl, delete
├── templates/
│   ├── templates.module.ts
│   ├── templates.service.ts
│   └── templates.controller.ts
├── books/
│   ├── books.module.ts
│   ├── books.service.ts
│   └── books.controller.ts
└── auth/guards/
    └── roles.guard.ts       # RolesGuard + @Roles() decorator
```

## Frontend-структура (новые файлы)

```
frontend/src/app/
├── templates/
│   ├── page.tsx             # Каталог шаблонов (карточки)
│   └── [id]/
│       └── page.tsx         # Детали + форма создания книги
└── books/
    └── [id]/
        └── page.tsx         # Страница книги (статус, страницы)
```

## Переменные окружения (новые)

### backend/.env
```env
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=storycraft
S3_REGION=us-east-1
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
```

## S3-модуль

- Глобальный (`@Global`), доступен во всех модулях
- Использует `@aws-sdk/client-s3` — совместим с MinIO и любым S3
- `forcePathStyle: true` — для MinIO
- Файлы хранятся по ключу `{folder}/{uuid}`

## Флоу создания книги

1. Пользователь выбирает шаблон в `/templates`
2. На странице `/templates/:id` вводит имя ребёнка и стиль
3. POST `/books` → создаётся Book со статусом DRAFT
4. Автоматически создаются BookPage по структуре TemplatePage (пустые text/imageUrl)
5. Redirect на `/books/:id` — отображается книга в статусе «Черновик»
6. Генерация контента (Фаза 3) заполнит text и imageUrl
