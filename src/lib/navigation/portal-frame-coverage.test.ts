// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const appRoot = path.resolve("src/app");
const publicScreens = new Set(["page.tsx", "privacidade/page.tsx", "recuperar/page.tsx", "recuperar/confirmar/page.tsx", "not-found.tsx"]);

function screens(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? screens(entryPath) : /^(page|not-found|error|loading)\.tsx$/.test(entry.name) ? [entryPath] : [];
  });
}

function frameCount(file: string) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ["PortalFrame", "DashboardFrame"].includes(node.tagName.getText(source))) count++;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return count;
}

it("mantém uma única moldura com navegação em cada tela do portal", () => {
  const failures: string[] = [];
  for (const screen of screens(appRoot)) {
    const relative = path.relative(appRoot, screen).replaceAll("\\", "/");
    let count = frameCount(screen);
    for (let dir = path.dirname(screen); dir.startsWith(appRoot); dir = path.dirname(dir)) {
      const layout = path.join(dir, "layout.tsx");
      if (existsSync(layout)) count += frameCount(layout);
      if (dir === appRoot) break;
    }
    const expected = publicScreens.has(relative) ? 0 : 1;
    if (count !== expected) failures.push(`${relative}: ${count} molduras, esperado ${expected}`);
  }
  expect(failures).toEqual([]);
});
