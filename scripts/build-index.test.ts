import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { HIDDEN_FOLDERS, LEGACY_FOLDERS, ROOT_NAMES } from "../site/.vitepress/diagram-names.ts";
import { diagramNames, indexNames, MODULE_MOVES, moduleRedirects, PAGE_REDIRECTS, pngSize, pngSizes, renderPageRedirect, renderRedirect, writePageRedirects } from "./build-index.ts";

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("diagramNames: names of *.json relative to the dir without extension, subfolders with /, sorted", async () => {
  const dir = mkdtempSync(join(tmpdir(), "index-"));
  tempDirs.push(dir);
  await Bun.write(join(dir, "cd.json"), "{}");
  await Bun.write(join(dir, "ci.json"), "{}");
  await Bun.write(join(dir, "README.md"), "");
  await Bun.write(join(dir, "frozen-k3s", "ci.json"), "{}");
  expect(diagramNames(dir)).toEqual(["cd", "ci", "frozen-k3s/ci"]);
});

test("indexNames drops diagrams of modules/2", () => {
  expect(indexNames(["ci", "modules/2/bff-contract", "other/ci"])).toEqual(["ci", "other/ci"]);
});

test('тематические схемы security не дублируются в архитектурном индексе', () => {
  expect(indexNames(['ci', 'security/csrf-client', 'modules/2/bff-contract'])).toEqual(['ci']);
});

test("indexNames: drops configured module plans, keeps other folders", () => {
  expect(indexNames(["cd", "modules/2/x", "bff-next/ci", "other/ci"])).toEqual(["cd", "bff-next/ci", "other/ci"]);
});

// Минимальный заголовок PNG: сигнатура, длина и тип чанка IHDR, ширина, высота.
function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

test("pngSize: width and height from the IHDR chunk", async () => {
  const dir = mkdtempSync(join(tmpdir(), "index-"));
  tempDirs.push(dir);
  await Bun.write(join(dir, "ci.png"), pngHeader(3744, 3064));
  expect(await pngSize(join(dir, "ci.png"))).toEqual({ width: 3744, height: 3064 });
});

test("pngSize: undefined for a missing file, a short file and a non-PNG", async () => {
  const dir = mkdtempSync(join(tmpdir(), "index-"));
  tempDirs.push(dir);
  await Bun.write(join(dir, "short.png"), pngHeader(1, 1).slice(0, 20));
  await Bun.write(join(dir, "text.png"), "not a png at all, just some text");
  await Bun.write(join(dir, "empty.png"), "");
  expect(await pngSize(join(dir, "missing.png"))).toBeUndefined();
  expect(await pngSize(join(dir, "short.png"))).toBeUndefined();
  expect(await pngSize(join(dir, "text.png"))).toBeUndefined();
  expect(await pngSize(join(dir, "empty.png"))).toBeUndefined();
});

test("pngSizes: sizes only for diagrams whose PNG exists, subfolder names keep the slash", async () => {
  const dir = mkdtempSync(join(tmpdir(), "index-"));
  tempDirs.push(dir);
  await Bun.write(join(dir, "ci.png"), pngHeader(10, 20));
  await Bun.write(join(dir, "frozen-k3s", "cd.png"), pngHeader(30, 40));
  expect(await pngSizes(["ci", "frozen-k3s/cd", "contract"], dir)).toEqual({
    ci: { width: 10, height: 20 },
    "frozen-k3s/cd": { width: 30, height: 40 },
  });
});

test("ROOT_NAMES matches the root diagrams", () => {
  expect([...ROOT_NAMES]).toEqual(indexNames(diagramNames()));
});

// Выполняет встроенный скрипт переадресации с подставным location и возвращает адрес replace.
function followRedirect(html: string, hash: string): string | undefined {
  const script = html.slice(html.indexOf("<script>") + "<script>".length, html.indexOf("</script>"));
  let target: string | undefined;
  new Function("location", script)({ hash, replace: (url: string) => (target = url) });
  return target;
}

test("renderRedirect: noindex, link to architecture/ and a script that follows diagramTarget", () => {
  const html = renderRedirect(["ci", "contract"]);
  expect(html).toMatch(/^<!doctype html>/i);
  expect(html).toContain('<meta name="robots" content="noindex">');
  expect(html).toContain('<a href="../documentation/architecture/">');
  expect(html).toContain('["ci","contract"]');
  expect(followRedirect(html, "#ci")).toBe("../documentation/architecture/#ci");
  expect(followRedirect(html, "#bff/ci")).toBe("../bff/ci.html");
  expect(followRedirect(html, "#frozen-k3s/ci")).toBe("../frozen-k3s/ci.html");
  expect(followRedirect(html, "#frozen-k3s/cd")).toBe("../frozen-k3s/cd.html");
  expect(followRedirect(html, "")).toBe("../documentation/architecture/");
  expect(followRedirect(html, "#nope")).toBe("../documentation/architecture/");
});

test("PAGE_REDIRECTS: old BFF pages to the track, removed bff diagrams to the current ones, relative targets", () => {
  expect(PAGE_REDIRECTS).toEqual([
    { file: "architecture/index.html", target: "../documentation/architecture/" },
    { file: "modules/3/tracks/trpc.html", target: "../../../modules/3/tracks/http-libraries" },
    { file: "modules/3/tracks/zod.html", target: "../../../modules/3/tracks/http-libraries" },
    { file: "modules/3/tracks/react-hook-form.html", target: "../" },
    { file: "modules/3/tracks/variable-inspection.html", target: "../" },
    { file: "modules/3/tracks/seo.html", target: "../" },
    { file: "project-context.html", target: "documentation/project-context" },
    { file: "security/csrf/index.html", target: "../../documentation/security/csrf" },
    { file: "security/csrf/scenarios.html", target: "../../documentation/security/csrf" },
    { file: "security/csrf/checks.html", target: "../../documentation/security/csrf" },
    { file: "documentation/csrf/index.html", target: "../security/csrf" },
    { file: "documentation/csrf/scenarios.html", target: "../security/csrf" },
    { file: "documentation/csrf/checks.html", target: "../security/csrf" },
    { file: "documentation/bff.html", target: "frontend/bff" },
    { file: "bff/index.html", target: "../modules/2/tracks/bff" },
    { file: "bff/contract.html", target: "../modules/2/tracks/bff/contract" },
    { file: "bff/auth.html", target: "../modules/2/tracks/bff/auth" },
    { file: "bff/deployment.html", target: "../deployment.html" },
    { file: "bff/ci.html", target: "../ci.html" },
    { file: "bff/cd.html", target: "../cd.html" },
    { file: "bff/infra.html", target: "../infra.html" },
    { file: "bff/frontend-monorepo.html", target: "../modules/2/frontend-monorepo.html" },
    { file: "frozen-k3s/deployment.html", target: "../deployment.html" },
    { file: "frozen-k3s/ci.html", target: "../ci.html" },
    { file: "frozen-k3s/cd.html", target: "../cd.html" },
    { file: "frozen-k3s/integrations.html", target: "../infra.html" },
    { file: "frozen-k3s/frontend-monorepo.html", target: "../frontend.html" },
    { file: "documentation/hackathon/support.html", target: "./" },
    { file: "documentation/hackathon/architecture.html", target: "./" },
    { file: "documentation/hackathon/demo.html", target: "./" },
    { file: "hackathon/journey.html", target: "../documentation/hackathon/" },
    { file: "hackathon/states.html", target: "../documentation/hackathon/" },
    { file: "hackathon/services.html", target: "../documentation/hackathon/" },
    { file: "hackathon/polling.html", target: "../documentation/hackathon/" },
    { file: "hackathon/upload.html", target: "../documentation/hackathon/" },
    { file: "hackathon/download.html", target: "../documentation/hackathon/" },
    { file: "hackathon/handoffs.html", target: "../documentation/hackathon/" },
  ]);
  for (const { target } of PAGE_REDIRECTS) expect(target.startsWith("/")).toBe(false);
});

test("PAGE_REDIRECTS: frozen bff diagrams lead to existing diagrams", () => {
  for (const { file, target } of PAGE_REDIRECTS.filter((r) => r.target.endsWith(".html"))) {
    expect(target.startsWith("/"), file).toBe(false);
    const name = target.replace(/^(\.\.\/)+/, "").replace(/\.html$/, "");
    expect(existsSync(`diagrams/${name}.json`), file).toBe(true);
  }
});

test("frozen bff folder is gone", () => {
  expect(HIDDEN_FOLDERS).not.toContain("bff");
  expect(existsSync("diagrams/bff")).toBe(false);
});

test("renderPageRedirect keeps the hash and is not indexed", () => {
  const html = renderPageRedirect("../modules/2026-10/tracks/bff/auth");
  expect(html).toMatch(/^<!doctype html>/i);
  expect(html).toContain('<meta name="robots" content="noindex">');
  expect(html).toContain('<a href="../modules/2026-10/tracks/bff/auth">');
  expect(html).not.toContain("decodeURIComponent");
  expect(followRedirect(html, "")).toBe("../modules/2026-10/tracks/bff/auth");
  expect(followRedirect(html, "#две-вкладки")).toBe("../modules/2026-10/tracks/bff/auth#две-вкладки");
  expect(followRedirect(html, "#%D0%B4%D0%B2%D0%B5")).toBe("../modules/2026-10/tracks/bff/auth#%D0%B4%D0%B2%D0%B5");
});

test("writePageRedirects writes every PAGE_REDIRECTS file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "redirects-"));
  tempDirs.push(dir);
  await writePageRedirects(dir);
  for (const { file, target } of PAGE_REDIRECTS) {
    expect(await Bun.file(join(dir, file)).text()).toBe(renderPageRedirect(target));
  }
});

function moduleDist(): string {
  const dir = mkdtempSync(join(tmpdir(), "module-moves-"));
  tempDirs.push(dir);
  for (const file of ["modules/2/index.html", "modules/2/tracks/bff.html", "modules/2/tracks/bff/auth.html", "modules/2/tracks/search-index.html", "modules/index.html"]) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), "<html></html>");
  }
  return dir;
}

test("MODULE_MOVES: 2026-10 moved to 2", () => {
  expect(MODULE_MOVES).toEqual([{ from: "2026-10", to: "2" }]);
});

test("moduleRedirects: every built page of the new module gets its old address, relative targets", () => {
  expect(moduleRedirects(moduleDist())).toEqual([
    { file: "modules/2026-10/index.html", target: "../2/" },
    { file: "modules/2026-10/tracks/bff.html", target: "../../2/tracks/bff" },
    { file: "modules/2026-10/tracks/bff/auth.html", target: "../../../2/tracks/bff/auth" },
    { file: "modules/2026-10/tracks/search-index.html", target: "../../2/tracks/search-index" },
  ]);
  expect(moduleRedirects(mkdtempSync(join(tmpdir(), "module-moves-empty-")))).toEqual([]);
});

test("writePageRedirects writes old module pages too", async () => {
  const dir = moduleDist();
  await writePageRedirects(dir);
  expect(await Bun.file(join(dir, "modules/2026-10/tracks/bff/auth.html")).text()).toBe(renderPageRedirect("../../../2/tracks/bff/auth"));
  expect(await Bun.file(join(dir, "modules/2/tracks/bff.html")).text()).toBe("<html></html>");
});


test('k3s sources are gone', () => {
  expect(existsSync('diagrams/frozen-k3s')).toBe(false);
  expect(HIDDEN_FOLDERS).not.toContain('frozen-k3s');
  expect(LEGACY_FOLDERS).toContain('frozen-k3s');
});

test('k3s redirects preserve base and fragments', () => {
  const expected = [
    ['deployment', 'deployment'], ['ci', 'ci'], ['cd', 'cd'],
    ['integrations', 'infra'], ['frontend-monorepo', 'frontend'],
  ];
  for (const [old, current] of expected) {
    const entry = PAGE_REDIRECTS.find(r => r.file === `frozen-k3s/${old}.html`);
    expect(entry, old).toEqual({file:`frozen-k3s/${old}.html`,target:`../${current}.html`});
    if (!entry) throw new Error(`missing redirect for ${old}`);
    for (const base of ['https://site.invalid/', 'https://site.invalid/branches/architecture-check/']) {
      const oldIndex = new URL('diagrams/', base);
      const first = followRedirect(renderRedirect(ROOT_NAMES), `#frozen-k3s/${old}`)!;
      const intermediate = new URL(first, oldIndex);
      const second = followRedirect(renderPageRedirect(entry.target), '')!;
      expect(new URL(second, intermediate).href).toBe(`${base}${current}.html`);
      const direct = followRedirect(renderPageRedirect(entry.target), '#%D1%86')!;
      expect(new URL(direct, new URL(entry.file, base)).href).toBe(`${base}${current}.html#%D1%86`);
    }
  }
});

test('documentation redirects preserve base and hashes', () => {
  const moves = [
    ['documentation/bff.html', 'frontend/bff', 'documentation/frontend/bff'],
    ['architecture/index.html', '../documentation/architecture/', 'documentation/architecture/'],
    ['project-context.html', 'documentation/project-context', 'documentation/project-context'],
    ['security/csrf/index.html', '../../documentation/security/csrf', 'documentation/security/csrf'],
    ['security/csrf/scenarios.html', '../../documentation/security/csrf', 'documentation/security/csrf'],
    ['security/csrf/checks.html', '../../documentation/security/csrf', 'documentation/security/csrf'],
    ['documentation/csrf/index.html', '../security/csrf', 'documentation/security/csrf'],
    ['documentation/csrf/scenarios.html', '../security/csrf', 'documentation/security/csrf'],
    ['documentation/csrf/checks.html', '../security/csrf', 'documentation/security/csrf'],
  ] as const;
  for (const [file, target, canonical] of moves) {
    expect(PAGE_REDIRECTS).toContainEqual({file, target});
    for (const base of ['/', '/branches/docs-documentation-hierarchy/']) {
      for (const hash of ['', '#три-cookie', '#%D1%82%D1%80%D0%B8-cookie']) {
        const old = new URL(base + file, 'https://site.invalid');
        const actual = new URL(followRedirect(renderPageRedirect(target), hash)!, old);
        expect(actual.pathname).toBe(base + canonical);
        expect(actual.hash).toBe(new URL(hash || old.href, old).hash);
      }
    }
  }
});
