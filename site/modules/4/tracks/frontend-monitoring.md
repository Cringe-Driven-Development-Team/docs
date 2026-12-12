---
title: Мониторинг ошибок фронтенда
area: front
do:
  iRedTea: front
mentors: [YarikMix]
subtasks:
  - title: Сбор ошибок в браузере
    issues: [frontend-packages#75, frontend-packages#74, frontend#289]
  - title: Приём и расшифровка стека
    issues: [infra#183, frontend#289]
  - title: Дашборд и правило
    issues: [infra#239]
  - title: Доставка в Telegram
    issues: [".github#92", infra#239]
---

Денис ведёт трек, Ерофей участвует в доработке React. Цель — к концу Sprint 13, **13 декабря**, пройти путь от ошибки в браузере до сообщения в Telegram. Sprint 14 (14–20 декабря) остаётся на исправления перед РК. [Эпик фронтового мониторинга](https://github.com/Cringe-Driven-Development-Team/frontend/issues/342).

## От ошибки в браузере до Telegram

Faro отправит стек и SHA релиза через Caddy в Alloy. По SHA и имени JS-файла Alloy найдёт на CDN нужную карту исходного кода и запишет расшифрованный стек в Loki.

<Diagram name="modules/4/frontend-monitoring" />

Чтобы посмотреть ошибки, откроем [grafana.cellestial.ru](https://grafana.cellestial.ru) в браузере. [Caddy на VPS4](https://github.com/Cringe-Driven-Development-Team/infra/blob/1d9961c4cf4f0d3fc289f54d0169fcc89dc2dc47/ansible/roles/monitoring_caddy/templates/Caddyfile.j2#L9-L12) передаст запрос в Grafana. Дашборд и правило Grafana будут читать ошибки из Loki.

Встроенный Alertmanager передаст уведомления о срабатывании и восстановлении в `webhook-alerts` на VPS3. Шлюз отправит их в Telegram через прокси.

## Как проверим результат

1. **Сбор ошибок в браузере.** Вызовем исключение в минифицированной сборке и проверим, что клиент передал стек и SHA релиза. [SDK Faro](https://github.com/Cringe-Driven-Development-Team/frontend-packages/issues/75) · [Ошибки эффектов React](https://github.com/Cringe-Driven-Development-Team/frontend-packages/issues/74) · [Подключение клиента](https://github.com/Cringe-Driven-Development-Team/frontend/issues/289).
2. **Приём и расшифровка стека.** Alloy восстановит исходную строку по sourcemap нужного релиза и передаст событие в Loki. В Grafana Explore сверим имя файла и номер строки с местом исключения. [Alloy и Loki](https://github.com/Cringe-Driven-Development-Team/infra/issues/183).
3. **Дашборд и правило.** Найдём ошибку на дашборде по SHA и перейдём к её стеку. Одного исключения в production достаточно для срабатывания правила. [Дашборд и алерт](https://github.com/Cringe-Driven-Development-Team/infra/issues/239).
4. **Доставка в Telegram.** Проверим, что через шлюз на VPS3 в тему «Мониторинг» пришло сообщение со ссылкой на дашборд. После пяти минут без новых ошибок туда же должно прийти уведомление о восстановлении. [Обработчик вебхука](https://github.com/Cringe-Driven-Development-Team/.github/issues/92).
