# Маршрутизация OnlineConf

На `cellestial.ru` работают две SPA: продукт и админка OnlineConf. При прямом переходе выбор делает BFF, а не роутер продукта. Вот что происходит при открытии `/onlineconf/keys`:

1. **При сборке** [Vite админки](https://github.com/Cringe-Driven-Development-Team/frontend/blob/c118c133030df71d887b2a9631d0111ca9652a5f/apps/onlineconf-admin/vite.config.ts#L4-L34) создаёт `onlineconf.html` рядом с продуктовым `index.html` в `apps/client/dist`. [Dockerfile](https://github.com/Cringe-Driven-Development-Team/frontend/blob/c118c133030df71d887b2a9631d0111ca9652a5f/apps/bff/Dockerfile#L9-L10) включает оба файла в один образ BFF.
2. **При запросе страницы** [Caddy](https://github.com/Cringe-Driven-Development-Team/infra/blob/b8f6d2d81410f70ec5af642cb486d37b0b0f5412/ansible/roles/caddy/templates/Caddyfile.j2#L69-L74) передаёт запрос в BFF. [Обработчик HTML](https://github.com/Cringe-Driven-Development-Team/frontend/blob/c118c133030df71d887b2a9631d0111ca9652a5f/apps/bff/src/html.ts#L117-L129) распознаёт `/onlineconf` и вложенные пути через `isAdminPage(pathname)`. Только после [проверки права администратора](https://github.com/Cringe-Driven-Development-Team/frontend/blob/c118c133030df71d887b2a9631d0111ca9652a5f/apps/bff/src/html.ts#L64-L89) BFF отдаёт `onlineconf.html`. Остальные страницы обслуживает продуктовая SPA.
3. **В браузере** [роутер админки](https://github.com/Cringe-Driven-Development-Team/frontend/blob/c118c133030df71d887b2a9631d0111ca9652a5f/apps/onlineconf-admin/src/main.tsx#L29-L47) использует `basepath: '/onlineconf'` и открывает список ключей. Обновление страницы снова проходит через BFF: пользователь с правом администратора получает HTML админки, а не продукта.

<Diagram name="onlineconf-routing" />

Схема сверена с кодом выпуска `c118c133`: [выкладка фронтенда](https://api.github.com/repos/Cringe-Driven-Development-Team/frontend/deployments/8130402452/statuses) завершилась 28.11.2026 в 13:52:19 UTC. Вход под администратором и обновление страницы на проде для этой схемы не проверялись.
