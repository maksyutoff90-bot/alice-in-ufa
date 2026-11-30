# Деплой сервера Alice in Ufa

Сервер нужен для онлайна, аккаунтов и друзей. GitHub Pages остаётся клиентом,
а `server.js` живёт на Node-хостинге с HTTPS/WSS.

После деплоя открой игру так:

```
https://maksyutoff90-bot.github.io/alice-in-ufa/?server=https://ТВОЙ-СЕРВЕР
```

Или в игре: Онлайн → кнопка **«Сервер»** → вставь адрес.

---

## Вариант 1. Render (проще всего)

1. Зайди на https://render.com и подключи GitHub.
2. New → Blueprint → выбери репозиторий `alice-in-ufa`.
3. Render прочитает `render.yaml` и создаст web-сервис.
4. Дождись деплоя и проверь:
   `https://ИМЯ.onrender.com/healthz` → `{"ok":true,...}`.
5. Открой игру с `?server=https://ИМЯ.onrender.com`.

Важно:

- На **free**-плане диск эфемерный: `accounts.json` обнулится при редеплое.
  Для сохранения аккаунтов нужен платный план + диск, см. закомментированный
  блок `disk` в `render.yaml` (mount `/data`, `DATA_DIR=/data`).
- Free-сервис засыпает после простоя; первый запрос может идти 30–60 секунд.
- WebSocket на Render работает без доп. настроек.
- Вместо диска можно подключить PostgreSQL: задай `DATABASE_URL` (и `PGSSL=disable`, если локальный Postgres без SSL). Сервер сам создаст таблицы `accounts` и `cloud_saves` и будет хранить там аккаунты и облачные сейвы.

Одной кнопкой: https://render.com/deploy?repo=https://github.com/maksyutoff90-bot/alice-in-ufa

---

## Вариант 2. Railway

1. https://railway.app → New Project → Deploy from GitHub repo.
2. Railway сам соберёт Node-проект (`railway.json`).
3. Variables:
   - `DATA_DIR=/data`
4. Добавь Volume и примонтируй в `/data` (иначе аккаунты не сохранятся).
5. Settings → Networking → Generate Domain.
6. Проверь `/healthz` и открой игру с `?server=https://...`.

---

## Вариант 3. Fly.io

```bash
fly launch --no-deploy --copy-config
fly volumes create alice_data --size 1
fly secrets set ALLOWED_EMAIL=maksyutoff90@gmail.com
fly deploy
```

`fly.toml` уже монтирует volume в `/data`, а `DATA_DIR=/data` задан.
После деплоя: `https://alice-in-ufa.fly.dev/healthz`.

---

## Вариант 4. Свой VPS

```bash
git clone https://github.com/maksyutoff90-bot/alice-in-ufa.git
cd alice-in-ufa
npm ci --omit=dev
DATA_DIR=/var/lib/alice PORT=8790 node server.js
```

Systemd-юнит `/etc/systemd/system/alice.service`:

```ini
[Unit]
Description=Alice in Ufa server
After=network.target

[Service]
WorkingDirectory=/opt/alice-in-ufa
Environment=PORT=8790
Environment=DATA_DIR=/var/lib/alice
ExecStart=/usr/bin/node server.js
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

Caddy `/etc/caddy/Caddyfile` (автоматический HTTPS и WebSocket):

```
alice.example.com {
    reverse_proxy 127.0.0.1:8790
}
```

Nginx:

```nginx
server {
    server_name alice.example.com;
    location / {
        proxy_pass http://127.0.0.1:8790;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## SMTP (письма-приглашения)

Добавь переменные на хостинге:

```
SMTP_HOST=smtp.yandex.ru
SMTP_PORT=465
SMTP_USER=твой@ящик
SMTP_PASS=пароль-приложения
SMTP_FROM=твой@ящик
ALLOWED_EMAIL=maksyutoff90@gmail.com
```

Проверка: `/api/health` покажет `"smtp": true`.
Без них игра работает, просто письма не отправляются.

---

## Проверка после деплоя

```bash
curl https://ТВОЙ-СЕРВЕР/healthz
curl https://ТВОЙ-СЕРВЕР/api/health
```

В игре:

1. Онлайн → «Сервер» → адрес.
2. Создать комнату.
3. Со второго устройства открыть игру с тем же `?server=` и войти по коду.

---

## CI

`.github/workflows/tests.yml` уже готов. Чтобы его запушить, нужен токен
GitHub со scope `workflow`:

```bash
gh auth refresh -s workflow
git add .github/workflows/tests.yml
git commit -m "Add CI"
git push
```

Без этого GitHub отклонит push файла workflow.
