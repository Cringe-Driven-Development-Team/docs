import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import matter from "gray-matter";
import { DEFAULT_CONFIG, parseTrack, personLoad } from "@wely6743/vitepress-module-graph";
import { loadModuleDir } from "@wely6743/vitepress-module-graph/node";

// Реальные данные сайта (site/modules) через пакет @wely6743/vitepress-module-graph.
const { config, people, modules } = loadModuleDir("site/modules");
const october = modules.find((m) => m.id === "2");

test("real site/modules is valid", () => {
  expect(october?.title).toBe("Модуль №2");
  expect(october?.tracks).toHaveLength(38);
  expect(october?.tracks.find((t) => t.id === "bff")?.pages.map((p) => p.title)).toEqual(["Монорепа BFF", "Контракт", "Добавление процедур BFF", "Клиент tRPC", "Авторизация и CSRF", "Сценарии авторизации BFF", "Сервис BFF", "Серверный bootstrap", "Сборка и запуск BFF", "Миграция на BFF", "Инфраструктура BFF", "Выкатка", "Откат"]);
  const load = Object.fromEntries(personLoad(october!, people).map((l) => [l.login, [l.doing, l.mentoring]]));
  expect(load).toEqual({
    YarikMix: [7, 9],
    blackHATred: [2, 4],
    ManInTheCoat: [11, 0],
    iRedTea: [12, 0],
    GrayMouse9: [5, 0],
    MrDuckVC: [3, 0],
  });
  const search = october?.tracks.find((t) => t.id === "file-search");
  expect([search?.area, search?.do, search?.mentors]).toEqual(["front", [{ login: "ManInTheCoat", side: "front" }], ["YarikMix"]]);
  expect(october?.tracks.some((t) => t.partOf === "file-search")).toBe(false);
});

test("Monaco: subtasks are linked to their frontend issues", () => {
  const monaco = october?.tracks.find((t) => t.id === "monaco");
  expect(monaco?.title).toBe("Редактор блокнота");
  expect(monaco?.partOf).toBe("file-exec");
  expect(monaco?.do).toEqual([{ login: "ManInTheCoat", side: "front" }]);
  expect(monaco?.mentors).toEqual(["blackHATred"]);
  const notebooks = october?.tracks.find((t) => t.id === "file-exec");
  expect(notebooks?.title).toBe("Блокноты: редактор и исполнение");
  expect(notebooks?.label).toBe("Блокноты");
  expect(notebooks?.pages.map((p) => p.title)).toEqual(["Сохранение и исполнение"]);
  expect(notebooks?.do).toEqual([{ login: "iRedTea", side: "front" }, { login: "GrayMouse9", side: "back" }]);
  expect(notebooks?.subtasks.map((s) => [s.title, s.issues])).toEqual([
    ["Исполнение на экране блокнота", ["frontend#51"]],
  ]);
  expect(monaco?.subtasks.map((s) => [s.title, s.issues])).toEqual([
    ["Редактирование и сохранение ячеек", ["frontend#37"]],
    ["Подсветка кода и просмотр Markdown", ["frontend#38"]],
  ]);
});

test("окружения — подтрек блокнотов с прежними исполнителями", () => {
  const env = october?.tracks.find(t => t.id === "notebook-vps");
  expect(env?.title).toBe("Окружения исполнения");
  expect(env?.label).toBe("Окружения");
  expect(env?.partOf).toBe("file-exec");
  expect(env?.do).toEqual([
    { login: "MrDuckVC", side: "back" },
    { login: "iRedTea", side: "devops" },
  ]);
  expect(env?.subtasks.map(s => s.title)).toEqual([
    "Окружения через API облака, без Pulumi",
    "Подготовка, контроль состояния и очистка окружений",
  ]);
  expect(october?.tracks.find(t => t.id === "runtime-grooming")?.related.map(r => r.track)).toContain("notebook-vps");
});

test("Денис: devops and BFF subtasks are linked to their issues", () => {
  const issues = (track: string, title: string) => october?.tracks.find((t) => t.id === track)?.subtasks.find((s) => s.title === title)?.issues;
  expect(issues("bff", "Turborepo + bun workspaces")).toEqual(["frontend#44"]);
  expect(issues("redis-sessions", "Redis в compose через Ansible")).toEqual(["infra#46"]);
  expect(issues("xss", "CSP и nosniff в Caddy")).toEqual(["infra#47"]);
});

test("Redis sessions: backend issue is linked to its subtask", () => {
  const redis = october?.tracks.find((t) => t.id === "redis-sessions");
  expect(redis?.subtasks.find((s) => s.title === "Refresh-сессии в Redis вместо refresh_sessions")?.issues).toEqual(["backend#17"]);
});

test("UI Kit: modals and snackbars are subtracks linked to React Portal API", () => {
  const byId = new Map(october!.tracks.map((t) => [t.id, t]));
  expect(byId.get("react")?.subtasks.map((s) => s.title)).toEqual(["refs", "Поддержка SVG"]);
  expect(byId.get("react")?.subtasks.map((s) => s.issues)).toEqual([["react#15"], ["react#3"]]);
  expect(byId.get("react-portal")?.partOf).toBe("react");
  for (const id of ["ui-kit-modals", "ui-kit-snackbars"]) {
    expect(byId.get(id)?.partOf, id).toBe("ui-kit");
    expect(byId.get(id)?.related.map((r) => r.track), id).toEqual(["react-portal"]);
  }
  for (const id of ["ui-kit"]) {
    expect(byId.get(id)?.do.map((d) => d.login), id).toEqual(["ManInTheCoat"]);
    expect(byId.get(id)?.mentors, id).toEqual(["YarikMix"]);
  }
});

test("Orval stays in module 2, CJM joins HTTP libraries in module 3", () => {
  const byId = new Map(october!.tracks.map((t) => [t.id, t]));
  expect(byId.get("bff")?.subtasks.map((s) => s.title)).toEqual(["tRPC (server)", "Turborepo + bun workspaces"]);
  expect(byId.get("bff-orval")?.partOf).toBe("bff");
  expect(byId.has("zod")).toBe(false);
  expect(byId.has("react-hook-form")).toBe(false);
  const third = modules.find((m) => m.id === "3");
  expect(third?.title).toBe("Модуль №3");
  expect(third?.sprints).toEqual(["Sprint 9", "Sprint 10", "Sprint 11", "Sprint 12"]);
  const tracks = new Map(third!.tracks.map((t) => [t.id, t]));
  expect([...tracks.keys()].sort()).toEqual(["cjm", "http-libraries"]);
  expect(tracks.get("http-libraries")?.mentors).toEqual(["YarikMix"]);
  const cjm = tracks.get("cjm");
  expect(cjm?.title).toBe("CJM и FigJam");
  expect(cjm?.area).toBe("front");
  expect(cjm?.do).toEqual([
    { login: "YarikMix", side: "front" },
    { login: "ManInTheCoat", side: "front" },
  ]);
  expect(cjm?.mentors).toEqual([]);
  expect(cjm?.subtasks.map((s) => s.title)).toEqual(["Первый CJM-флоу", "Остальные CJM-флоу"]);
});

test("Figma: screens of profile and notebook are subtasks linked to their tracks", () => {
  const figma = october!.tracks.find((t) => t.id === "figma");
  expect(figma?.do.map((d) => d.login)).toEqual(["ManInTheCoat"]);
  expect(figma?.subtasks.map((s) => s.title)).toEqual([
    "Экран профиля",
    "Экран блокнота: импорт и исполнение файла, поиск по файлу",
  ]);
  expect(figma?.subtasks.map((s) => s.issues)).toEqual([["figma#5"], ["figma#6"]]);
  expect(figma?.related.map((r) => r.track)).toEqual(["profile", "file-exec", "file-search"]);
});

test("real october module has four sprints", () => {
  expect(october?.sprints).toEqual(["Sprint 5", "Sprint 6", "Sprint 7", "Sprint 8"]);
});

test("module-graph.yaml: board set, the rest equals the defaults", () => {
  expect(config.board).toEqual({ owner: "Cringe-Driven-Development-Team", project: 1, field: "Трек" });
  expect(config.areas).toEqual(DEFAULT_CONFIG.areas);
  expect(config.sides).toEqual(DEFAULT_CONFIG.sides);
  expect(config.route).toBe(DEFAULT_CONFIG.route);
  expect(config.sprint).toBe(DEFAULT_CONFIG.sprint);
});

test("README track example is a valid track", () => {
  const readme = readFileSync("README.md", "utf8");
  const block = /```yaml\n(  ---\n  title: Multi-branch[\s\S]*?)  ```/.exec(readme)?.[1];
  expect(block).toBeDefined();
  const source = (block ?? "").replace(/^ {2}/gm, "");
  const { data, content } = matter(source);
  const track = parseTrack("README.md", "2", "multibranch", data, content, { config, people, prefix: "modules" });
  expect(track.mentors).toEqual(["YarikMix", "blackHATred"]);
});


test("tRPC: official client stays in module 2, HTTP migration replaces own libraries in module 3", () => {
  const second = october!.tracks.find((t) => t.id === "trpc-client");
  expect(second?.title).toBe("tRPC (client): подключение официального клиента");
  expect(second?.label).toBe("tRPC (client)");
  expect(second?.partOf).toBe("bff");
  expect(second?.do).toEqual([{ login: "iRedTea", side: "front" }]);
  expect(second?.related).toEqual([]);
  expect(readFileSync("site/modules/2/tracks/trpc-client.md", "utf8")).toContain("frontend/issues/46");

  const third = modules.find((m) => m.id === "3")!;
  expect(third.tracks).toHaveLength(2);
  const http = third.tracks.find((t) => t.id === "http-libraries");
  expect(http).toBeDefined();
  expect(http?.title).toBe("HTTP API и свои библиотеки");
  expect(http?.label).toBe("HTTP API и свои библиотеки");
  expect(http?.area).toBe("front");
  expect(http?.do).toEqual([{ login: "iRedTea", side: "front" }, { login: "ManInTheCoat", side: "front" }]);
  expect(http?.mentors).toEqual(["YarikMix"]);
  expect(http?.partOf).toBeUndefined();
  expect(http?.subtasks.map((s) => [s.title, s.issues])).toEqual([
    ["HTTP-клиент и типы Go", ["frontend#253"]],
    ["Удаление tRPC", ["frontend#254"]],
    ["Свой Hono", ["frontend#255"]],
    ["Сериализатор", ["frontend#256"]],
    ["Завершение миграции", ["frontend#210"]],
    ["Перенос и выпуск", ["frontend-packages#67"]],
  ]);
  const load = Object.fromEntries(personLoad(third, people).map((l) => [l.login, [l.doing, l.mentoring]]));
  expect(load).toEqual({ YarikMix: [1, 1], blackHATred: [0, 0], ManInTheCoat: [2, 0], iRedTea: [1, 0], GrayMouse9: [0, 0], MrDuckVC: [0, 0] });
});

test("module 4 tracks frontend errors from collection to Telegram in Sprint 13", () => {
  const fourth = modules.find(m => m.id === "4")!;
  expect(fourth?.title).toBe("Модуль №4");
  expect(fourth.sprints).toEqual(["Sprint 13", "Sprint 14"]);
  expect(fourth.tracks.map(t => t.id)).toEqual(["figma", "frontend-monitoring", "notebook-events", "notebook-export"]);
  const track = fourth.tracks.find(t => t.id === "frontend-monitoring")!;
  expect(track.title).toBe("Мониторинг ошибок фронтенда");
  expect(track.mentors).toContain("YarikMix");
  expect(track.area).toBe("front");
  expect(track.do).toEqual([{ login: "iRedTea", side: "front" }]);
  expect(track.subtasks.map(s => [s.title, s.issues])).toEqual([
    ["Сбор ошибок в браузере", ["frontend-packages#75", "frontend-packages#74", "frontend#289"]],
    ["Приём и расшифровка стека", ["infra#183", "frontend#289"]],
    ["Дашборд и правило", ["infra#239"]],
    ["Доставка в Telegram", [".github#92", "infra#239"]],
  ]);
  const page = readFileSync("site/modules/4/tracks/frontend-monitoring.md", "utf8");
  expect(page).toContain('<Diagram name="modules/4/frontend-monitoring" />');
  expect(page).toContain("frontend/issues/342");
  const issues = new Set(track.subtasks.flatMap(s => s.issues));
  for (const ref of issues) {
    const [repo, number] = ref.split("#");
    expect(page).toContain(`https://github.com/Cringe-Driven-Development-Team/${repo}/issues/${number}`);
  }
  expect(page).toContain("Sprint 13");
  expect(page).toContain("13 декабря");
});

test("module 4 notebook events connect all three platforms to their issues", () => {
  const fourth = modules.find(m => m.id === "4")!;
  const track = fourth.tracks.find(t => t.id === "notebook-events");
  expect(track?.title).toBe("События блокнота через WebSocket и SSE");
  expect(track?.mentors).toContain("YarikMix");
  expect(track?.area).toBe("fullstack");
  expect(track?.do).toEqual([
    { login: "iRedTea", side: "front" },
    { login: "MrDuckVC", side: "back" },
  ]);
  expect(track?.subtasks.map(s => [s.title, s.issues])).toEqual([
    ["Публикация событий Workspace по SSE", ["backend#196"]],
    ["Доставка событий из BFF во вкладку по WebSocket", ["frontend#344"]],
    ["Обновление открытой страницы блокнота по событиям", ["frontend#343"]],
  ]);
  const load = Object.fromEntries(personLoad(fourth, people).map(l => [l.login, [l.doing, l.mentoring]]));
  expect(load).toEqual({
    YarikMix: [0, 3],
    blackHATred: [0, 0],
    ManInTheCoat: [2, 0],
    iRedTea: [2, 0],
    GrayMouse9: [1, 0],
    MrDuckVC: [1, 0],
  });

  expect(track?.pages.map(p => p.id)).toEqual(["frontend", "bff", "workspace"]);
  const path = "site/modules/4/tracks/notebook-events";
  const overview = readFileSync(`${path}.md`, "utf8");
  for (const [page, repo, issue] of [
    ["frontend", "frontend", 343],
    ["bff", "frontend", 344],
    ["workspace", "backend", 196],
  ]) {
    expect(overview).toContain(`](./notebook-events/${page})`);
    expect(readFileSync(`${path}/${page}.md`, "utf8")).toContain(
      `](https://github.com/Cringe-Driven-Development-Team/${repo}/issues/${issue})`,
    );
  }
});

test("module 4 design subtasks share figma#24", () => {
  const track = modules.find(m => m.id === "4")?.tracks.find(t => t.id === "figma");
  expect(track?.mentors).toContain("YarikMix");
  expect(track?.title).toBe("Макеты");
  expect(track?.area).toBe("front");
  expect(track?.do).toEqual([{ login: "ManInTheCoat", side: "front" }]);
  expect(track?.subtasks.map(s => [s.title, s.issues])).toEqual([
    ["Статистика по квоте исполнения и использованию ресурсов", ["figma#24"]],
    ["Покупка подписок с квотой", ["figma#24"]],
    ["Экспорт блокнота .ipynb после исполнения", ["figma#24"]],
    ["Исправление лимита импорта блокнота на 128 МБ", ["figma#24"]],
    ["Саджесты и автодополнение в редакторе кода блокнота", ["figma#24"]],
    ["Подсветка одинаковых идентификаторов в Python-ячейке", ["figma#24"]],
  ]);
});

test("module 4 notebook export links both implementations and the design", () => {
  const track = modules.find(m => m.id === "4")!.tracks.find(t => t.id === "notebook-export");
  expect(track?.title).toBe("Экспорт блокнота");
  expect(track?.area).toBe("fullstack");
  expect(track?.do).toEqual([
    { login: "ManInTheCoat", side: "front" },
    { login: "GrayMouse9", side: "back" },
  ]);
  expect(track?.subtasks.map(s => [s.title, s.issues])).toEqual([
    ["Скачать блокнот с результатами в IPYNB и PDF через меню", ["frontend#351"]],
    ["Сформировать PDF из сохранённых ячеек и результатов", ["backend#198"]],
  ]);
  expect(track?.related.map(r => r.track)).toEqual(["figma"]);
  expect(readFileSync("site/modules/4/tracks/notebook-export.md", "utf8")).toContain("node-id=2708-64843");
});
