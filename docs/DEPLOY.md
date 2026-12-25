# Деплой Alik Frame — этап 1 (без реальных видео)

Цель этапа: развернуть сайт и проверить регистрацию, подтверждение email, вход, админку, курсы, заявки, доступ к урокам.
Реальные видео загружаются позже, после подключения приватного S3-хранилища.

## Схема

| Часть | Сервис | Тариф |
|---|---|---|
| Всё Next.js-приложение (страницы, API, админка, стриминг) | Render — Web Service | Free |
| PostgreSQL | Neon | Free (0.5 ГБ) |
| Почта | Brevo SMTP | Free (300 писем/день) |

Vercel не используется: Hobby только для некоммерческих проектов, лимит запроса 4.5 МБ, нет постоянного диска.

## Ограничения этапа
- **Файлы на диске Render Free временные.** Загруженные тестовые видео и обложки курсов исчезнут при деплое, перезапуске и после «сна» сервиса. Сайт при этом не ломается: такой файл отдаёт 404, плеер показывает ошибку. Записи в базе остаются.
- Сервис засыпает после 15 минут без запросов; первое открытие — до ~1 минуты.
- Neon засыпает после ~5 минут простоя; первое подключение — около секунды (учтено `connect_timeout=15`).
- Письма с адреса без своего домена (например, Gmail) через Brevo могут попадать в спам. Для продакшена нужен свой домен с DKIM.

## 1. Neon (PostgreSQL)
1. https://neon.tech → Sign up → **Create project**.
2. Name: `alik-frame`, Postgres 17, Region: **AWS Europe Central 1 (Frankfurt)**.
3. Dashboard → **Connect** → выключить **Connection pooling** → скопировать строку вида
   `postgresql://USER:PASSWORD@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`
4. Дописать в конец `&connect_timeout=15`. Это `DATABASE_URL`. Никому не пересылать.

## 2. Brevo (SMTP)
1. https://www.brevo.com → Sign up (Free).
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender**: имя `Alik Frame Academy`, ваш email → подтвердить письмом.
3. **SMTP & API → SMTP**: создать **SMTP key**. На странице видны:
   - SMTP Server `smtp-relay.brevo.com`, Port `587`
   - Login (вида `xxxxxx@smtp-brevo.com`) → `SMTP_USER`
   - SMTP key → `SMTP_PASSWORD` (показывается один раз)
4. `SMTP_FROM` = `Alik Frame Academy <подтверждённый-email>`.
5. Новые аккаунты Brevo иногда проходят ручную активацию отправки — если письма не уходят, проверьте уведомления в кабинете Brevo.

## 3. GitHub
1. https://github.com/new → имя `alik-frame` → **Private** → без README/.gitignore → Create.
2. Код отправляется в репозиторий из папки проекта (`.env`, `storage/`, `.next/`, `node_modules/` исключены `.gitignore`).

## 4. Схема базы (вручную, только после подтверждения)
Из папки проекта, с DATABASE_URL от Neon:
```
DATABASE_URL="<строка Neon>" npx prisma migrate deploy
```
Создаёт пустые таблицы. Локальные тестовые данные не переносятся.

## 5. Render
1. https://render.com → Sign up через GitHub → разрешить доступ к репозиторию `alik-frame`.
2. **New → Blueprint** → выбрать репозиторий → Render прочитает `render.yaml` (сервис `alik-frame`, Free, Frankfurt).
3. Заполнить:
   | Переменная | Значение |
   |---|---|
   | `DATABASE_URL` | строка Neon из шага 1 |
   | `APP_URL` | `https://alik-frame.onrender.com` (точный адрес смотрите после создания сервиса) |
   | `SMTP_USER` | Login из Brevo |
   | `SMTP_PASSWORD` | SMTP key из Brevo |
   | `SMTP_FROM` | `Alik Frame Academy <подтверждённый-email>` |

   `VIDEO_SIGNING_SECRET` Render сгенерирует сам. **Не добавляйте `NODE_ENV`.**
4. **Apply** → сборка 5–10 минут.
5. Если адрес сервиса отличается от `APP_URL` → исправить `APP_URL` → **Manual Deploy → Deploy latest commit**.

## 6. Первый администратор
1. Зарегистрироваться на сайте и подтвердить email из письма.
2. Из папки проекта:
   ```
   DATABASE_URL="<строка Neon>" npm run make-admin -- <ваш email>
   ```
3. Выйти и войти снова → доступна `/admin`.

## 7. Что проверить
- Регистрация → письмо → подтверждение → вход → выход → сброс пароля.
- Админка: курс, урок, пароль урока, заявка на покупку и её подтверждение, выдача/отзыв доступа, блокировка с причиной.
- Ученик: закрытые уроки не открываются, после подтверждения покупки и ввода пароля урок доступен.

## Перед загрузкой реальных видео
Подключить приватное S3-хранилище (Backblaze B2 / Cloudflare R2) через адаптер `PrivateStorage` — защита видео (сессия, проверка доступа на каждый запрос, временные ссылки, водяной знак) сохраняется.
