# Фаза 1 — Пользователи и авторизация

## Prisma-схема

### User
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| email | String | unique |
| name | String? | Имя из Google |
| avatar | String? | Аватар из Google |
| googleId | String | unique, ID из Google OAuth |
| refreshToken | String? | Текущий refresh token |
| role | Role (USER/ADMIN) | По умолчанию USER |
| children | Child[] | Связь один-ко-многим |

### Child
| Поле | Тип | Описание |
|------|-----|----------|
| id | UUID | PK |
| name | String | Имя ребёнка |
| age | Int? | Возраст |
| gender | String? | Пол |
| interests | String[] | Интересы |
| userId | String | FK → User, cascade delete |

## Backend API

### Auth endpoints

| Метод | Путь | Guard | Описание |
|-------|------|-------|----------|
| GET | /auth/google | GoogleAuthGuard | Редирект на Google OAuth |
| GET | /auth/google/callback | GoogleAuthGuard | Callback → upsert user → redirect на frontend с токенами |
| POST | /auth/refresh | — | Body: { userId, refreshToken } → новая пара токенов |
| POST | /auth/logout | JwtAuthGuard | Очистить refreshToken в БД |
| GET | /auth/me | JwtAuthGuard | Текущий пользователь |

### Children endpoints (все под JwtAuthGuard)

| Метод | Путь | Описание |
|-------|------|----------|
| GET | /children | Список детей текущего пользователя |
| GET | /children/:id | Один ребёнок (только свой) |
| POST | /children | Создать: { name, age?, gender?, interests? } |
| PATCH | /children/:id | Обновить |
| DELETE | /children/:id | Удалить |

## Backend-структура (новые файлы)

```
backend/src/
├── auth/
│   ├── auth.module.ts
│   ├── auth.service.ts          # validateGoogleUser, generateTokens, refreshTokens, logout
│   ├── auth.controller.ts       # google, callback, refresh, logout, me
│   ├── guards/
│   │   ├── google-auth.guard.ts
│   │   └── jwt-auth.guard.ts
│   └── strategies/
│       ├── google.strategy.ts   # Passport Google OAuth20
│       └── jwt.strategy.ts      # Passport JWT
└── children/
    ├── children.module.ts
    ├── children.service.ts
    └── children.controller.ts
```

## Frontend-структура (новые файлы)

```
frontend/src/
├── lib/
│   └── auth.ts                  # getTokens, setTokens, clearTokens, fetchWithAuth, getGoogleLoginUrl
└── app/
    ├── page.tsx                 # Redirect → /profile или /login
    ├── login/
    │   └── page.tsx             # Кнопка "Войти через Google"
    ├── auth/
    │   └── callback/
    │       └── page.tsx         # Сохраняет токены, redirect → /profile
    └── profile/
        └── page.tsx             # Профиль + CRUD детей
```

## Переменные окружения (новые)

### backend/.env
```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
JWT_SECRET=your-jwt-secret-change-me
JWT_REFRESH_SECRET=your-jwt-refresh-secret-change-me
FRONTEND_URL=http://localhost:3001
```

### frontend/.env.local
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## JWT-токены

- **Access token** — 15 минут, передаётся в `Authorization: Bearer <token>`
- **Refresh token** — 7 дней, хранится в БД (поле User.refreshToken) и localStorage

## Флоу авторизации

1. Пользователь нажимает "Войти через Google" → redirect на `/auth/google`
2. Google OAuth → callback на `/auth/google/callback`
3. Backend upsert-ит пользователя, генерирует JWT-пару
4. Redirect на `FRONTEND_URL/auth/callback?accessToken=...&refreshToken=...`
5. Frontend сохраняет токены в localStorage, redirect на `/profile`

## Известные ограничения

- Refresh-токен хранится plain text в БД (для MVP достаточно, позже можно хешировать)
- Node обновлён до v22.22.3 через nvm — проблема с версией решена
