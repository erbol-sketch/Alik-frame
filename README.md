# Alik Frame Academy

Закрытая платформа для продажи авторских видеоуроков по мобильной съёмке и монтажу.
Регистрация, ручное подтверждение покупок, пароли на уроки, защищённый видеоплеер и админ-панель.

**Стек:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 6 · Zod · Argon2id.

---

## Быстрый старт (локально)

```bash
npm install

# 1. База данных: локальный Postgres от Prisma (ничего ставить не нужно).
#    Команда выведет DATABASE_URL — скопируйте его в .env и оставьте терминал открытым.
npm run db:dev

# 2. Переменные окружения
cp .env.example .env        # заполните DATABASE_URL и VIDEO_SIGNING_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"   # → VIDEO_SIGNING_SECRET

# 3. Таблицы
npm run db:migrate -- --name init

# 4. Запуск
npm run dev                  # http://localhost:3000
```

### Первый администратор

1. Зарегистрируйтесь на сайте обычным способом.
2. Выдайте себе роль из консоли сервера (через сайт роль повысить невозможно):

```bash
npm run make-admin -- you@example.com
```

3. Перезайдите: откроется `/admin`.

### Проверки

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # unit-тесты: политика доступа, подписанные ссылки, Range
npm run build       # production-сборка
```

---

## Как устроен доступ к урокам

1. Ученик регистрируется и подтверждает email.
2. Оплачивает курс напрямую автору, затем в кабинете нажимает «Я оплатил — отправить заявку».
3. Автор видит заявку в `/admin/requests` и подтверждает её. Ученику открывается курс.
4. На урок с паролем ученик вводит пароль, полученный от автора. Число попыток ограничено.
5. Плеер получает с сервера временную подписанную ссылку и воспроизводит видео.

Решение принимается в одном месте: функция `decideLessonAccess` (`src/services/access-policy.ts`), покрыта тестами.
Приоритет правил: урок закрыт автором → индивидуальный запрет → покупка, пробный урок или индивидуальное разрешение → подтверждённый email → пароль урока.

---

## Внешние сервисы и ENV

| Что | Зачем | Переменные |
|---|---|---|
| **PostgreSQL** | данные | `DATABASE_URL`. Локально `npm run db:dev`; в продакшене Neon, Supabase, Railway или свой сервер |
| **Секрет подписи** | временные ссылки на видео | `VIDEO_SIGNING_SECRET` (не короче 32 символов) |
| **Хранилище видео** | приватные файлы | `VIDEO_STORAGE_DRIVER=local`, `STORAGE_DIR` (папка вне `public/`, нужен постоянный диск) |
| **SMTP** | подтверждение email и восстановление пароля | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` (Resend, Postmark, Mailgun, Яндекс 360, Gmail Workspace) |
| **APP_URL** | ссылки в письмах | `APP_URL=https://your-domain` |

Без SMTP в режиме разработки письма печатаются в консоль сервера. В продакшене SMTP обязателен.

**Хостинг.** Драйвер `local` хранит видео на диске сервера. Нужен Node-хостинг с постоянным диском: VPS, Railway с volume, Render disk, Fly volume.
Serverless-хостинг (Vercel) для видео не подходит. Для него подключите управляемое видеохранилище, см. `docs/SECURITY.md`.

---

## Структура

```
prisma/schema.prisma          модели: User, Session, Course, Lesson, Enrollment, LessonAccess, LessonUnlock,
                              LessonProgress, ActivityLog, RateLimit, AppSettings
src/
  app/
    (public)/page.tsx         лендинг
    (auth)/…                  вход, регистрация, восстановление и сброс пароля, подтверждение email
    dashboard/…               кабинет ученика: обзор, курсы, урок с плеером, настройки
    admin/…                   админ-панель: обзор, заявки, пользователи, курсы и уроки, журнал, настройки
    api/lessons/[id]/playback выдача временной ссылки после проверки прав
    api/stream/[token]        потоковая отдача видео (проверка на каждом Range-запросе)
    api/lessons/[id]/progress прогресс просмотра
    api/admin/lessons/[id]/video  потоковая загрузка видео в приватное хранилище
    api/security/report       сигналы плеера о вмешательстве
    media/covers/[file]       обложки
  actions/                    Server Actions (auth, profile, lessons, admin/*)
  services/                   бизнес-логика: access-policy, access, student, settings
  lib/auth/                   пароли (Argon2id), сессии, guards (RBAC), одноразовые токены
  lib/security/               rate limit (в БД), crypto, origin-check, IP/UA
  lib/video/                  приватное хранилище, подписанные токены, Range
  lib/validation/             Zod-схемы
  lib/mail/                   SMTP и шаблоны писем
  components/                 ui, landing, auth, dashboard, player, admin
  content/landing.ts          тексты лендинга (редактируются без кода)
  proxy.ts                    быстрый редирект без cookie (настоящая проверка на сервере)
scripts/make-admin.ts         выдача роли ADMIN из консоли
tests/                        unit-тесты
docs/SECURITY.md              модель угроз и защита видео
```

Тексты лендинга, контакты и примеры работ лежат в `src/content/landing.ts`.
Программа обучения на главной строится из опубликованного курса в базе.
