import { expect, test } from "@playwright/test";
import { Account, Client } from "node-appwrite";
import { testPersonas } from "../../scripts/appwrite/test-personas";
import { APPWRITE_SESSION_COOKIE } from "../../src/lib/appwrite/ids";
import { readServerAppwriteConfig } from "../../src/lib/appwrite/config";

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const local = endpoint && ["localhost", "127.0.0.1"].includes(new URL(endpoint).hostname);
const configured = Boolean(local && process.env.TEST_ADMIN_PASSWORD && process.env.E2E_BASE_URL);

test.use({ trace: "off", video: "off" });
test.describe("@authenticated @readonly primeiros passos", () => {
  test.skip(!configured, "Exige servidor e contas de teste locais.");
  test.setTimeout(180_000);

  for (const { key, action, destination, hint } of [
    { key: "admin", action: "Abrir turmas", destination: "/admin/turmas", hint: /escolha a turma/i },
    { key: "guardian", action: "Abrir dependentes", destination: "/responsavel/dependentes", hint: /selecione um dependente/i }
  ] as const) {
    test(`mostra tarefas e ajuda contextual para ${key}`, async ({ page, context, baseURL }) => {
      expect(["localhost", "127.0.0.1"]).toContain(new URL(baseURL!).hostname);
      const persona = testPersonas().find((entry) => entry.key === key)!;
      const config = readServerAppwriteConfig();
      expect(["localhost", "127.0.0.1"]).toContain(new URL(config.endpoint).hostname);
      const client = () => new Client().setEndpoint(config.endpoint).setProject(config.projectId);
      const credentials = { email: persona.email, password: persona.password };
      const session = await new Account(client().setKey(config.apiKey)).createEmailPasswordSession(credentials);

      try {
        await context.addCookies([{ name: APPWRITE_SESSION_COOKIE, value: session.secret, url: baseURL!, httpOnly: true }]);
        await page.goto(persona.route, { waitUntil: "domcontentloaded" });
        await page.getByRole("button", { name: "Primeiros passos" }).click();
        const guide = page.getByRole("dialog", { name: "Orientação" });
        await expect(guide.getByRole("link")).toHaveCount(3);
        await expect(guide.getByRole("progressbar", { name: "Etapas concluídas" })).toBeVisible();
        await guide.getByRole("link", { name: action }).click();
        await page.waitForURL((url) => url.pathname === destination, { waitUntil: "domcontentloaded" });
        await page.getByRole("button", { name: "Ajuda nesta tela" }).click();
        await expect(guide.getByText(hint)).toBeVisible();
      } finally {
        await new Account(client().setSession(session.secret)).deleteSession({ sessionId: "current" });
      }
    });
  }
});
