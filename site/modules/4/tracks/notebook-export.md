---
title: Экспорт блокнота
area: fullstack
do:
  ManInTheCoat: front
  GrayMouse9: back
subtasks:
  - title: Скачать блокнот с результатами в IPYNB и PDF через меню
    issues: [frontend#351]
  - title: Сформировать PDF из сохранённых ячеек и результатов
    issues: [backend#198]
related:
  - track: figma
    why: В треке «Макеты» подготовлены состояния меню экспорта для компьютера и телефона.
---

В Sprint 13 владелец блокнота и читатель с доступом смогут скачать сохранённые ячейки вместе с результатами, даже когда окружение остановлено. Файл `.ipynb` можно будет открыть в Jupyter и продолжить работу, а PDF — прочитать или распечатать.

Ерофей добавит в меню блокнота действия «Скачать .ipynb» и «Скачать PDF» и подключит их к BFF. Даша реализует в Workspace сборку PDF из сохранённого текста, кода и вывода ячеек. [Задача Ерофея](https://github.com/Cringe-Driven-Development-Team/frontend/issues/351) · [Задача Даши](https://github.com/Cringe-Driven-Development-Team/backend/issues/198)

В Figma показано, как выглядит меню во время сохранения, при подготовке PDF и при ошибке скачивания. [Макеты экспорта](https://www.figma.com/design/7iaVDGiwzQk2vZIB5ogVlq/Cellestial?node-id=2708-64843&m=dev)
