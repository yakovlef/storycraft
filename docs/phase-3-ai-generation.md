# Фаза 3 — Генерация контента (AI)

## AiService

Глобальный сервис (`AiModule`, `@Global`) с двумя методами:

### generateText(textPrompt, childName, style?)
- Модель: `gpt-4o-mini`
- Системный промпт: детский писатель, русский язык, стиль из параметра
- max_tokens: 500, temperature: 0.8
- Возвращает: текст страницы

### generateImage(imagePrompt, childName, style?)
- Модель: `dall-e-3`
- Размер: 1024x1024
- Формат: base64 → Buffer
- Промпт включает имя ребёнка, стиль, пометку "safe for children"
- Возвращает: Buffer (PNG)

## BullMQ очередь «generation»

### Процессор (GenerationProcessor)
1. Загружает книгу с шаблоном и страницами
2. Устанавливает статус `GENERATING`
3. Для каждой страницы:
   - Генерирует текст через `AiService.generateText`
   - Если есть `imagePrompt` — генерирует иллюстрацию через `AiService.generateImage`
   - Загружает иллюстрацию в S3 (папка `illustrations/`)
   - Обновляет `BookPage.text` и `BookPage.imageUrl`
   - Обновляет прогресс job-а (0–100%)
4. При успехе: статус → `READY`
5. При ошибке: статус → `FAILED`, ошибка логируется

### GenerationService
- `startGeneration(bookId, userId)` — проверяет владельца, добавляет job в очередь
- `getJobStatus(jobId)` — возвращает state и progress job-а

## Backend API (новые эндпоинты)

| Метод | Путь | Guard | Описание |
|-------|------|-------|----------|
| POST | /books/:id/generate | JwtAuthGuard | Запустить генерацию книги |
| GET | /books/jobs/:jobId | JwtAuthGuard | Статус и прогресс job-а |

## Backend-структура (новые файлы)

```
backend/src/
├── ai/
│   ├── ai.module.ts         # @Global модуль
│   └── ai.service.ts        # generateText, generateImage
└── generation/
    ├── generation.module.ts     # BullModule.registerQueue('generation')
    ├── generation.service.ts    # startGeneration, getJobStatus
    ├── generation.controller.ts # POST /books/:id/generate, GET /books/jobs/:jobId
    └── generation.processor.ts  # @Processor('generation') — обработка job-ов
```

## Frontend

### /books/[id] — обновлённая страница книги

- Кнопка «Сгенерировать контент» (видна для статусов DRAFT и FAILED)
- Прогресс-бар с процентами во время генерации
- Поллинг статуса job-а каждые 3 секунды
- Автообновление книги после завершения генерации

## Переменные окружения (новые)

### backend/.env
```env
OPENAI_API_KEY=your-openai-api-key
```

## Флоу генерации

1. Пользователь на странице книги нажимает «Сгенерировать контент»
2. POST `/books/:id/generate` → job добавляется в BullMQ
3. Frontend получает `jobId`, начинает поллинг GET `/books/jobs/:jobId`
4. Процессор последовательно генерирует текст и иллюстрации для каждой страницы
5. Frontend показывает прогресс-бар (0–100%)
6. По завершении — книга перезагружается, отображается готовый контент
