const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const entries = require("../content/site.json").paths.find((section) => section.id === "projetos").timeline;

test("hides writings without public posts and safely handles their old URL", async ({ page }) => {
  await page.route("**/posts/manifest.json", (route) => route.fulfill({ json: [] }));
  await page.goto("/#escritos");
  await expect(page.getByRole("button", { name: "sobre e portfólio", exact: true })).toBeVisible();
  await page.getByRole("button",{name:"textos e pesquisas"}).click();
  await expect(page.getByRole("button", { name: "acervo completo", exact: true })).toHaveCount(0);
});

test("restores writings automatically after the first published post", async ({ page }) => {
  await page.route("**/posts/manifest.json", (route) => route.fulfill({ json: [{ slug: "exemplo", title: "exemplo" }] }));
  await page.goto("/");
  await page.getByRole("button",{name:"textos e pesquisas"}).click();
  await expect(page.getByRole("button", { name: "acervo completo", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "acervo completo", exact: true }).click();
  await expect(page.locator('[data-nav="pesquisas"]')).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "ler os textos" })).toHaveAttribute("href", "posts/index.html");
});

test("offers the eleven confirmed kinds of work without internal notes", async ({ page }) => {
  await page.goto("/#trajetoria");
  await expect(page.locator(".reading-panel li")).toHaveCount(11);
  await expect(page.locator(".reading-panel")).toContainText("uso de assistentes de IA na produção educacional, com revisão humana");
  await expect(page.locator("[data-conversation]")).not.toContainText("undefined");
  await expect(page.locator("[data-conversation]")).not.toContainText("revisão editorial");
});

test("presents an accessible timeline with real photographs and a video link", async ({ page }, testInfo) => {
  await page.goto("/#projetos");
  const timeline = page.locator(".timeline");
  await expect(page.locator(".portfolio-archive")).not.toHaveAttribute("open","");
  await page.locator(".portfolio-archive > summary").click();
  await expect(timeline.locator("article")).toHaveCount(entries.length);
  for (const time of await timeline.locator("time").all()) {
    expect(await time.textContent()).toMatch(/^\d{4}(?:–\d{4})?$/);
    expect(await time.getAttribute("datetime")).toMatch(/^\d{4}$/);
  }
  for (const entry of entries) {
    await expect(timeline.getByRole("heading", { name: entry.title, exact: true })).toHaveCount(1);
  }
  for (const img of await timeline.locator("img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveJSProperty("complete", true);
    expect(await img.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    expect(await img.getAttribute("alt")).toBeTruthy();
  }
  await expect(timeline.getByRole("link", { name: "assistir à gravação no YouTube" })).toHaveAttribute("href", /YKuAiRSScMs/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", await page.locator("body").evaluate((body) => body.clientWidth));
  await page.screenshot({ path: testInfo.outputPath("portfolio.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "voltar ao início", exact: true }).click();
  await expect(timeline).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("inicio.png"), fullPage: true, scale: "css" });
});


test("shows full public identity and a correctly labelled citation for a clipping", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-site-name]")).toHaveText("Rafael Ramires Baptista");
  await page.goto("/posts/midia-afro-tv-novembro-negro-ia.html");
  await expect(page.getByRole("heading", {name:"Como citar este registro"})).toBeVisible();
  await expect(page.locator("[data-citation]")).toContainText("BAPTISTA, Rafael Ramires.");
  await expect(page.locator("[data-citation]")).toContainText("https://tecnorganico.github.io/posts/midia-afro-tv-novembro-negro-ia.html");
  await expect(page.getByRole("button", {name:"Copiar referência"})).toBeVisible();
  await expect(page.locator(".article-citation")).toContainText("não a publicação de origem");
});

test("curated portfolio highlights and archive stay consistent with static route", async ({page})=>{
  const site=require("../content/site.json");
  await page.goto("/");
  await page.getByRole("button",{name:"sobre e portfólio"}).click();
  for(const route of ["dynamic","static"]){
    if(route==="static")await page.goto("/portfolio/");
    await expect(page.locator(".portfolio-paper")).toBeVisible();
    await expect(page.locator(".portfolio-highlight")).toHaveCount(3);
    await expect(page.locator(".portfolio-paper")).toContainText(site.curatedVisual.aboutTitle);
    await expect(page.locator(".about-photo")).toHaveAttribute("alt",site.curatedVisual.aboutPhoto.alt);
    await expect(page.locator(".portfolio-archive")).not.toHaveAttribute("open","");
    await expect(page.locator(".timeline article")).toHaveCount(entries.length);
    await expect(page.getByRole("link",{name:"Ver currículo completo"})).toBeVisible();
    await expect(page.getByRole("link",{name:"Fale comigo",exact:true}).first()).toBeVisible();
  }
});
