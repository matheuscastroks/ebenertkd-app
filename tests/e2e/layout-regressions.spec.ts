import { expect, test, type Page } from "@playwright/test";
import { testPersonas } from "../../scripts/appwrite/test-personas";

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const local = endpoint && ["localhost", "127.0.0.1"].includes(new URL(endpoint).hostname);
const configured = Boolean(local && process.env.TEST_ADMIN_PASSWORD && process.env.E2E_BASE_URL);
test.use({ trace: "off", video: "off" });

async function login(page: Page, personaIndex = 0) {
  const admin = testPersonas()[personaIndex];
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByLabel("E-mail", { exact: true }).fill(admin.email);
  await page.getByLabel("Senha", { exact: true }).fill(admin.password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(url => url.pathname === admin.route, { waitUntil: "domcontentloaded" });
}

test.describe("@authenticated @readonly espaçamento e limites dos formulários", () => {
  test.skip(!configured, "Exige servidor e contas de desenvolvimento locais; não altera configurações.");
  test.setTimeout(180_000);
  test.beforeEach(async ({ page, baseURL }) => {
    expect(["localhost", "127.0.0.1"]).toContain(new URL(baseURL!).hostname);
    await login(page);
  });

  test("grade de turmas e submenus funcionam sem estourar o conteúdo", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/admin/turmas");
    const table = page.getByRole("table", { name: "Grade de turmas" });
    await expect(table.getByRole("columnheader", { name: "Horário" })).toBeVisible();
    await expect(table.getByRole("link", { name: "Fazer chamada" }).first()).toBeVisible();

    const sidebar = page.locator('[data-sidebar="content"]');
    const classes = sidebar.getByRole("button", { name: "Turmas", exact: true });
    const students = sidebar.getByRole("button", { name: /^Alunos/ });
    await expect(classes).toHaveAttribute("aria-expanded", "false");
    await expect(students).toHaveAttribute("aria-expanded", "false");
    await classes.focus();
    await page.keyboard.press("Enter");
    await expect(sidebar.getByRole("link", { name: "Grade" })).toHaveAttribute("aria-current", "page");
    await students.click();
    await expect(classes).toHaveAttribute("aria-expanded", "false");
    await expect(sidebar.getByRole("link", { name: "Fichas" })).toHaveAttribute("href", "/admin/matriculas");

    await page.setViewportSize({ width: 320, height: 780 });
    await expect(table).toBeVisible();
    const scroll = await table.evaluate((element) => {
      const container = element.parentElement!;
      return { pageFits: document.documentElement.scrollWidth <= innerWidth, tableScrolls: container.scrollWidth > container.clientWidth };
    });
    expect(scroll).toEqual({ pageFits: true, tableScrolls: true });
  });

  test("tema claro e escuro prevalecem sobre o sistema e persistem", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/configuracoes?tab=preferences");
    const appearance = page.getByRole("group", { name: "Tema do aplicativo" });
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "light");
    await appearance.getByText("Escuro", { exact: true }).click();
    await expect(root).toHaveCSS("color-scheme", "dark");
    await page.reload();
    await expect(appearance.getByRole("radio", { name: "Escuro" })).toBeChecked();
    await page.emulateMedia({ colorScheme: "dark" });
    await appearance.getByText("Claro", { exact: true }).click();
    await expect(root).toHaveCSS("color-scheme", "light");
    await appearance.getByText("Sistema", { exact: true }).click();
    await expect(root).toHaveCSS("color-scheme", "dark");
  });

  test("ficha de matrícula usa o mosaico disponível e empilha no celular", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin/matriculas");
    const firstEnrollment = page.locator('main a[href^="/admin/matriculas/"]:visible')
      .filter({ hasText: /ficha|análise|docs|renovar|ver contrato/i }).first();
    await firstEnrollment.click();
    const identity = page.locator("#dados");
    await expect(identity).toBeVisible();
    const grid = identity.locator("..");
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(12);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(1);
    expect(await grid.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("imagens e textos dos próximos eventos mantêm espaços separados", async ({ page }) => {
    await page.goto("/admin/eventos");
    const cards = page.getByRole("region", { name: "Próximos", exact: true }).locator(":scope > ul > li");
    await expect(cards.first()).toBeVisible();

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await cards.evaluateAll((items) => items.every((item) => {
        const image = item.querySelector("img")?.parentElement?.getBoundingClientRect();
        const title = item.querySelector("h3")?.getBoundingClientRect();
        return image && title && (image.right <= title.left || image.bottom <= title.top);
      }))).toBe(true);
    }
  });

  test("os vencimentos cabem no cartão inclusive em colunas estreitas", async ({ page }) => {
    await page.goto("/admin/academia/financeiro", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Salvar política financeira", exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const fieldset = page.getByRole("group", { name: "Dias de vencimento oferecidos", exact: true });
    for (const width of [320, 390, 768, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await fieldset.evaluate(group => {
        const content = group.closest("[data-slot=card-content]")!;
        const bounds = content.getBoundingClientRect();
        const style = getComputedStyle(content);
        const left = bounds.left + parseFloat(style.paddingLeft);
        const right = bounds.right - parseFloat(style.paddingRight);
        const tiles = Array.from(group.children).filter(child => child.tagName !== "LEGEND");
        const overflowingTiles = tiles.filter(tile => {
          const tileBounds = tile.getBoundingClientRect();
          const tileStyle = getComputedStyle(tile);
          const min = tileBounds.left + parseFloat(tileStyle.paddingLeft);
          const max = tileBounds.right - parseFloat(tileStyle.paddingRight);
          return Array.from(tile.querySelectorAll("label, button[role=checkbox]")).some(control => {
            const range = document.createRange();
            range.selectNodeContents(control);
            const rect = control.tagName === "LABEL" ? range.getBoundingClientRect() : control.getBoundingClientRect();
            return rect.left < min - 1 || rect.right > max + 1;
          });
        }).length;
        return overflowingTiles + [group, ...tiles].filter(child => {
          const rect = child.getBoundingClientRect();
          return rect.left < left - 1 || rect.right > right + 1;
        }).length;
      });
      expect(overflow, `Vencimentos ultrapassam o cartão em ${width}px`).toBe(0);
      const action = await page.getByRole("button", { name: "Salvar política financeira", exact: true }).boundingBox();
      expect(action).not.toBeNull();
      expect(action!.x).toBeGreaterThanOrEqual(0);
      expect(action!.x + action!.width).toBeLessThanOrEqual(width);
      const preview = await page.getByRole("button", { name: "Ver quantos alunos seriam bloqueados hoje", exact: true }).boundingBox();
      expect(preview!.x + preview!.width).toBeLessThanOrEqual(width);
    }
  });

  test("as ações das regras têm separação do cartão em todas as abas", async ({ page }) => {
    await page.goto("/admin/academia/regras", { waitUntil: "domcontentloaded" });
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const name of ["Retenção", "Documentos", "Lembretes", "Conquistas"]) {
        await page.getByRole("tab", { name, exact: true }).click();
        const panel = page.getByRole("tabpanel");
        await expect(panel.getByRole("button", { name: /^Salvar/ })).toBeVisible();
        const action = await panel.getByRole("button", { name: /^Salvar/ }).boundingBox();
        expect(action!.x).toBeGreaterThanOrEqual(0);
        expect(action!.x + action!.width).toBeLessThanOrEqual(width);
        if (name === "Retenção") {
          const preview = await panel.getByRole("button", { name: "Ver a nova contagem por nível de risco", exact: true }).boundingBox();
          expect(preview!.x + preview!.width).toBeLessThanOrEqual(width);
        }
        const gap = await panel.locator("form").first().evaluate(form => {
          const card = form.querySelector("[data-slot=card]");
          const action = Array.from(form.children).find(child => child !== card && child.querySelector("[data-confirmation-trigger]"));
          return card && action ? action.getBoundingClientRect().top - card.getBoundingClientRect().bottom : -1;
        });
        expect(gap, `${name} em ${width}px`).toBeGreaterThanOrEqual(16);
      }
    }
  });

  test("as ações das matrículas cabem nos cartões do celular", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/admin/matriculas", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main [data-slot=dropdown-menu-trigger]:visible").first()).toBeVisible();
    const overflowing = await page.locator("main button").evaluateAll(buttons => buttons.filter(button => {
      const box = button.getBoundingClientRect();
      return box.width > 0 && (box.left < 0 || box.right > innerWidth);
    }).length);
    expect(overflowing).toBe(0);
  });

  test("a ação final fica acima da navegação móvel e a confirmação pode ser cancelada", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/admin/academia/financeiro", { waitUntil: "domcontentloaded" });
    const action = page.getByRole("button", { name: "Salvar regra de acesso", exact: true });
    await expect(action).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const actionBox = await action.boundingBox();
    const navigationBox = await page.getByRole("navigation", { name: "Navegação móvel principal", exact: true }).boundingBox();
    expect(actionBox!.y + actionBox!.height).toBeLessThanOrEqual(navigationBox!.y);
    await action.click();
    const confirmation = page.getByRole("alertdialog");
    await expect(confirmation.getByRole("heading", { name: "Salvar regra de acesso?", exact: true })).toBeVisible();
    await confirmation.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(confirmation).toHaveCount(0);
    await page.getByRole("button", { name: "Abrir menu completo", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test("@authenticated @readonly a agenda cabe em telas estreitas e permite selecionar o dia", async ({ page, baseURL }) => {
  test.skip(!configured, "Exige servidor e contas de desenvolvimento locais.");
  test.setTimeout(180_000);
  expect(["localhost", "127.0.0.1"]).toContain(new URL(baseURL!).hostname);
  await login(page, 1);
  await page.goto("/aluno/calendario", { waitUntil: "domcontentloaded" });
  const calendar = page.locator("[data-slot=calendar]");
  await expect(calendar).toBeVisible();
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const measurements = await calendar.evaluate(root => {
      const bounds = root.getBoundingClientRect();
      const days = Array.from(root.querySelectorAll<HTMLButtonElement>("button[data-date]"));
      return {
        count: days.length,
        overflow: document.documentElement.scrollWidth > innerWidth + 1 || days.some(day => {
          const box = day.getBoundingClientRect();
          return box.left < bounds.left - 1 || box.right > bounds.right + 1;
        }),
        targets: days.every(day => {
          const box = day.getBoundingClientRect();
          return box.width >= 24 && box.height >= 44;
        })
      };
    });
    expect(measurements.count).toBeGreaterThanOrEqual(28);
    expect(measurements.overflow, `Agenda ultrapassa os limites em ${width}px`).toBe(false);
    expect(measurements.targets, `Dias pequenos demais em ${width}px`).toBe(true);
  }
  await calendar.locator("button[data-date]:not([disabled])").first().click();
  await expect(page.getByRole("button", { name: "Visão do mês", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Visão do mês", exact: true }).click();
  await expect(page.getByRole("button", { name: "Visão do mês", exact: true })).toHaveCount(0);
});

test("@authenticated @readonly menus e avisos compartilham a transição e respeitam movimento reduzido", async ({ page, baseURL }) => {
  test.skip(!configured, "Exige servidor e contas de desenvolvimento locais.");
  test.setTimeout(60_000);
  expect(["localhost", "127.0.0.1"]).toContain(new URL(baseURL!).hostname);
  await page.setViewportSize({ width: 1280, height: 900 });
  await login(page, 1);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const account = page.locator("[data-slot=dropdown-menu-trigger]").filter({ hasText: testPersonas()[1].name });
  const menu = page.locator("[data-slot=dropdown-menu-content]");
  await account.press("Enter");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("animation-name", "t-surface-in");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(account).toBeFocused();

  const notifications = page.getByRole("button", { name: /^Avisos(?:,|$)/ });
  const popover = page.locator("[data-slot=popover-content]");
  await notifications.click();
  await expect(popover).toBeVisible();
  await expect(popover).toHaveCSS("animation-name", "t-surface-in");
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await notifications.click();
  await expect(popover).toBeVisible();
  await expect(popover).toHaveCSS("animation-name", "none");
});
