# StoryCraft — пользовательский флоу

## 1. Лендинг после авторизации

**Welcome to Your Magical Storytelling Journey!**

You're about to unlock a world of personalized bedtime stories that will captivate your child's imagination and create lasting memories together.

→ **Create Your First Character** ←

Социальное доказательство:
- Join over 80,000 families creating magical memories every night
- 4.8/5 rating from our families

После нажатия на кнопку — переход на страницу создания персонажа.

---

## 2. Создание персонажа

**Create your character**

Dive deeper into your stories by adding intricate details to your characters, shaping your adventures uniquely and personally.

### 2.1. Character Details
Define your character's name and personality traits.

- **Name** — input
  *What's your character's name?*
- **Personality** — textarea
  *Give a detailed description of their personality traits, motivations, and backstory*
- **Catchphrase** — input
  *A memorable phrase or quote your character is known for*

### 2.2. Character Appearance
Create your character's visual appearance. This will be how they are presented in stories.

- Выбор из **4 стилей**
- **Appearance Description** — описание внешности, одежды и отличительных черт

### 2.3. Сохранение
Кнопка «Создать персонажа» → после генерации сохраняем.

После сохранения попадаем на страницу персонажей: показан созданный персонаж и кнопка «Добавить ещё». Внизу — кнопка «Создать историю».

---

## 3. Создание истории — `/create`

**Create a new story** — *Every great story starts from a little idea*

- Большое поле для описания идеи истории
- Подсказка: *Use @ to include characters* — упоминание персонажей через `@`
- Кнопки: **Make it super** (улучшить промт) и **Generate story**
- Индикатор лимита: *You have N free stories remaining. Subscribe…*

### More options
- **Language** — English / …
- **Story type** — Bedtime Story: A classic… / …
- **Reader age** — 4–6 years / …
- **Writing style** — Imaginative: Creative… / …
- **Story length** — слайдер (например, 10 paragraphs ~500 words)

После генерации — переход на `/streamingStory?s=<id>`.

---

## 4. Стриминг истории — `/streamingStory`

Лейаут с левым сайдбаром:
- **Create**: Stories, Characters
- **Discover**: Browse, Top picks
- **My profile**: Library, Adventures
- Внизу: **Upgrade to PRO**, профиль пользователя

В центре — текст истории, который генерируется параграф за параграфом. Между блоками текста — плейсхолдер иллюстрации с прогрессом (*Illustrating ~ 21.0s*), который заменяется готовой картинкой.

---

## 5. Финал истории и обнаружение новых персонажей

### New characters discovered!
*Just click accept to add them to your world and use them in future stories.*

Карточки новых персонажей, появившихся в тексте (имя, описание, кнопка **Add to world**).

### Поздравительное сообщение
*You've published your first children's story!! We hope you enjoyed it. You can tailor your stories by adding more detail to your prompt. For example, if you'd like a certain ending just tell the AI and it will magically do it!*

### Действия с историей
- **Edit story** — *Tailor your story with our AI-powered editor!*
- **Write another story**
- **Share story**
- **Delete story**

### Реакции
Like, Dislike, Share, Bookmark, Print, Report.

Подпись автора и дата публикации.
