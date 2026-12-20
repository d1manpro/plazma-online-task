# Кабинет покупателя Plasma-Online

Frontend-прототип обработки заявки №853933. Покупатель видит этап заявки, результаты подбора, стоимость и состояние оплаты. Счёт скачивается на этапе ожидания оплаты.

Демо — https://plazma-online-task.d1man.pro/

Репозиторий — https://github.com/d1manpro/plazma-online-task

[![CI](https://github.com/d1manpro/plazma-online-task/actions/workflows/ci.yml/badge.svg)](https://github.com/d1manpro/plazma-online-task/actions/workflows/ci.yml)

## Возможности

- Шкала обработки с четырьмя сценариями и отдельный прогресс подбора.
- Светлая и тёмная темы. Тёмная включена по умолчанию, выбор сохраняется в браузере.
- Адаптивный список с исходными запросами покупателя, предложениями, ценами и сроками отгрузки. Фильтры и сортировка меняют представление, общая стоимость считается по всей заявке.
- Реквизиты покупателя и оригинальный PDF-счёт. Прочерк обозначает отсутствующее значение.
- Асинхронная загрузка с отменой устаревших запросов, обработкой ошибок и повтором. Выпадающие списки работают с клавиатуры и учитывают `prefers-reduced-motion`.

## Стек и архитектура

React и TypeScript в строгом режиме разделяют представление, доменные правила и загрузку данных. Vite собирает frontend и статические артефакты Mock API. Tailwind CSS, CSS-токены и Lucide React задают единый стиль. Vitest покрывает доменные правила и позиционирование выпадающих списков. ESLint и GitHub Actions проверяют проект. Docker Compose и Nginx обеспечивают воспроизводимое размещение без отдельного процесса backend.

| Путь | Назначение |
| --- | --- |
| `src/components/`, `src/styles/` | Экраны, общие UI-компоненты и адаптивные стили |
| `src/domain/` | Этапы, денежные расчёты, фильтрация и сортировка |
| `src/api/`, `src/hooks/` | Fetch-клиент, проверка ответов и состояние загрузки |
| `mock-api/` | Демонстрационные снимки и интеграция с Vite |
| `docs/` | Исходное задание, JSON, CSV и оригинальный PDF |
| `deploy/`, `Dockerfile`, `docker-compose.yml` | Внутренний Nginx, шаблоны reverse proxy, сборка и эксплуатация |

## Жизненный цикл заявки

| Этап | Подбор и стоимость | Счёт и оплата |
| --- | --- | --- |
| Создана | Заявка принята, предложения ещё не подобраны. Стоимость отсутствует. | Счёт не выставлен. Оплата после подбора. |
| В работе | Подобрано 9 из 10. Предварительная стоимость 131 786 ₽. | Счёт не выставлен. Оплата после подбора. |
| Ожидает оплаты | Подбор завершён. Девять согласованных позиций стоят 131 786 ₽. | Доступен оригинальный PDF. Ожидается оплата. |
| Завершена | Состав и итог совпадают с выставленным счётом. | Оплата подтверждена. Кнопка скачивания скрыта. |

По умолчанию открыт этап «В работе», соответствующий исходной заявке из задания. Дополнительные состояния демонстрационные. Десятая позиция в рабочем сценарии ожидает подбора, в финальных сценариях получает статус «Не подобрана» и видна через фильтры «Все» и «Не подобраны». Она исключена из счёта и итоговой стоимости. Денежные расчёты выполняются в копейках.

## Mock API и документы

Клиент через Fetch загружает отдельные JSON-файлы с того же origin. Все перечисленные HTTP GET-ресурсы размещены под `/api/orders/853933/`.

| Ресурс | Данные |
| --- | --- |
| `order.json` | Номер заявки и реквизиты покупателя |
| `scenarios.json` | Доступные сценарии |
| `scenarios/created.json` | Создана |
| `scenarios/in_progress.json` | В работе |
| `scenarios/awaiting_payment.json` | Ожидает оплаты |
| `scenarios/completed.json` | Завершена |

Vite формирует статические ответы из `docs/order.json`. Dev-сервер отвечает через middleware, preview и production читают артефакты из `dist/`. Неизвестный API-ресурс возвращает JSON с HTTP 404. При смене сценария предыдущий снимок остаётся на экране до завершения запроса.

Vite копирует `docs/invoice-demo.pdf` без изменений. Nginx отдаёт его по `/documents/invoice-demo.pdf`. Документ содержит девять согласованных позиций на 131 786 ₽. Встроенное предупреждение об учебном характере счёта сохранено.

## Локальный запуск и проверка

Требуется Node.js 22.13+ из ветки 22 и npm.

```bash
git clone https://github.com/d1manpro/plazma-online-task.git
cd plazma-online-task
npm ci
npm run dev
```

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

CI повторяет проверки, сверяет PDF с оригиналом и собирает Docker-образ.

## Развёртывание

На Debian 12 установите Docker Engine с плагином Compose, Git, Nginx и Certbot. Направьте домен на сервер и откройте входящие порты 80 и 443. [Установка Docker Engine](https://docs.docker.com/engine/install/debian/).

Из корня клонированного репозитория запустите приложение. При необходимости измените `APP_PORT` в `.env`. Порт доступен только на loopback.

```bash
cp .env.example .env
docker compose up -d --wait --build
docker compose ps
```

Установите временный HTTP-конфиг для ACME и получите сертификат. Укажите свой домен и порт из `.env`.

```bash
domain=example.com
app_port=8080
sudo install -d /var/www/letsencrypt
sed "s/example\.com/$domain/g" deploy/nginx/bootstrap.conf |
  sudo tee /etc/nginx/sites-available/buyer-dashboard.conf
sudo ln -sfn /etc/nginx/sites-available/buyer-dashboard.conf /etc/nginx/sites-enabled/buyer-dashboard.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/letsencrypt --cert-name "$domain" -d "$domain"
```

Замените временный конфиг шаблоном HTTPS с reverse proxy. Для продления настройте перезагрузку Nginx после успешного обновления сертификата. [Certbot Webroot и продление](https://eff-certbot.readthedocs.io/en/stable/using.html).

```bash
sed -e "s/example\.com/$domain/g" -e "s/127\.0\.0\.1:8080/127.0.0.1:$app_port/" deploy/nginx/site.conf |
  sudo tee /etc/nginx/sites-available/buyer-dashboard.conf
sudo nginx -t && sudo systemctl reload nginx
sudo install -d /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nsystemctl reload nginx\n' |
  sudo tee /etc/letsencrypt/renewal-hooks/deploy/50-reload-nginx
sudo chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/50-reload-nginx
sudo systemctl enable --now certbot.timer
sudo certbot renew --dry-run
curl -fsS "https://$domain/healthz"
```

Для обновления подтяните изменения отслеживаемой ветки и пересоберите сервис.

```bash
git pull --ff-only
docker compose up -d --wait --build
docker compose logs --tail=100 app
```

## Ограничения

Прототип показывает одну учебную заявку. JSON и PDF публичны, запись на сервер и платёжные операции отсутствуют. Production-конфигурация рассчитана на корень домена или поддомена.

## Возможная серверная архитектура

Go REST API может проверять сессию и доступ к заявке при каждом запросе. PostgreSQL хранит заявки, позиции, счета и историю переходов с указанием инициатора. Переходы этапов проверяются на сервере и обновляются транзакционно. PDF хранится в закрытом объектном хранилище и выдаётся через авторизованный endpoint или короткоживущую ссылку после проверки доступа.

## Использование AI

При разработке проекта использовался OpenAI Codex.
