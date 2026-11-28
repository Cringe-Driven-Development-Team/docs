# Маршрутизация OnlineConf

На `cellestial.ru` работают две SPA: продукт и админка OnlineConf. При прямом переходе выбор делает BFF, а не роутер продукта. Вот что происходит при открытии `/onlineconf/keys`:

1. **При сборке** [Vite админки](https://github.com/Cringe-Driven-Development-Team/frontend/blob/main/apps/onlineconf-admin/vite.config.ts) создаёт `onlineconf.html` рядом с продуктовым `index.html` в `apps/client/dist`. [Dockerfile](https://github.com/Cringe-Driven-Development-Team/frontend/blob/main/apps/bff/Dockerfile) включает оба файла в один образ BFF.
2. **При запросе страницы** [Caddy](https://github.com/Cringe-Driven-Development-Team/infra/blob/main/ansible/roles/caddy/templates/Caddyfile.j2) передаёт запрос в `bff:3000`. [Обработчик HTML](https://github.com/Cringe-Driven-Development-Team/frontend/blob/main/apps/bff/src/html.ts) распознаёт `/onlineconf` и вложенные пути через `isAdminPage(pathname)`. Только после проверки права администратора BFF отдаёт `onlineconf.html`. Остальные страницы обслуживает продуктовая SPA.
3. **В браузере** [роутер админки](https://github.com/Cringe-Driven-Development-Team/frontend/blob/main/apps/onlineconf-admin/src/main.tsx) использует `basepath: '/onlineconf'` и открывает список ключей. Обновление страницы снова проходит через BFF: пользователь с правом администратора получает HTML админки, а не продукта.

![Исходная схема: сборка двух HTML, выбор приложения в BFF и переход к списку ключей в роутере OnlineConf.](./onlineconf-routing.webp)
