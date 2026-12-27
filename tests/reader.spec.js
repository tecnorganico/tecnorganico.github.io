const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { execFileSync } = require("child_process");
const { test, expect } = require("@playwright/test");

test("Markdown produces headings, a navigable outline, and safe rich text", async () => {
  const {renderDocument} = require("../scripts/markdown");
  const out=renderDocument("## Árvore\n\n### Ramo\n\n## Árvore\n\n## Árvore 2\n\n[fonte](https://example.org)\n\n<script>bad()</script>\n\n![foto](/assets/media/foto.jpg)\n\n![externa](https://example.org/track.png)");
  expect(out.headings.map(h=>h.id)).toEqual(["sec-arvore","sec-ramo","sec-arvore-2","sec-arvore-2-2"]);
  expect(out.html).toContain('href="https://example.org"');
  expect(out.html).not.toContain("<script>");
  expect(out.html).toContain("ver imagem externa");
  expect(out.assets).toEqual(["assets/media/foto.jpg"]);
});

test("reader supports a visible, collapsible toolbar and remembered text settings", async ({page}, testInfo) => {
  const root=path.resolve(__dirname,"..");
  const dir=testInfo.outputPath("reader");
  fs.mkdirSync(dir,{recursive:true});
  for (const file of ["style.css","reader.css","reader.js","portal.css","portal.js"]) fs.copyFileSync(path.join(root,file),path.join(dir,file));
  execFileSync(process.execPath,[path.join(root,"scripts/build-posts.js")],{env:{...process.env,POSTS_SOURCE:path.join(__dirname,"fixtures/posts"),POSTS_OUTPUT:path.join(dir,"posts")}});
  await page.goto(pathToFileURL(path.join(dir,"posts/fixture-publicada.html")).href);
  await expect(page.getByRole("navigation",{name:"Sumário"})).toBeVisible();
  await page.getByRole("link",{name:"Um subtítulo"}).click();
  await expect(page).toHaveURL(/#sec-um-subtitulo$/);
  await expect(page.locator(".reader-settings")).toHaveAttribute("open","");
  await page.getByRole("button",{name:"Aumentar tamanho do texto"}).click();
  await expect(page.locator("#reader-size")).toHaveText("110%");
  await page.getByLabel("Fundo").selectOption("dark");
  await expect(page.locator("body")).toHaveAttribute("data-reader-theme","dark");
  await page.locator(".reader-settings summary").click();
  await expect(page.locator(".reader-settings")).not.toHaveAttribute("open","");
  await page.locator(".reader-settings summary").click();
  await page.getByLabel("Iniciar com menu recolhido nas próximas leituras").check();
  await page.reload();
  await expect(page.locator(".reader-settings")).not.toHaveAttribute("open","");
  await page.locator(".reader-settings summary").click();
  await expect(page.locator("#reader-size")).toHaveText("110%");
  await page.getByRole("button",{name:"Restaurar ajustes"}).click();
  await expect(page.locator("#reader-size")).toHaveText("100%");
  expect(fs.existsSync(path.join(dir,"posts/downloads/fixture-publicada.md"))).toBe(true);
  expect(fs.existsSync(path.join(dir,"posts/downloads/fixture-rascunho.md"))).toBe(false);
});

test("notes, bookmarks and export remain local",async({page},testInfo)=>{
  const root=path.resolve(__dirname,".."),dir=testInfo.outputPath("notes");
  fs.mkdirSync(dir,{recursive:true});
  for(const file of ["style.css","reader.css","reader.js","portal.css","portal.js"])fs.copyFileSync(path.join(root,file),path.join(dir,file));
  execFileSync(process.execPath,[path.join(root,"scripts/build-posts.js")],{env:{...process.env,POSTS_SOURCE:path.join(__dirname,"fixtures/posts"),POSTS_OUTPUT:path.join(dir,"posts")}});
  await page.goto(pathToFileURL(path.join(dir,"posts/fixture-publicada.html")).href);
  await page.locator(".reader-notes summary").click();
  await page.getByLabel("Nota de leitura").fill("Minha nota de teste");
  await page.getByRole("button",{name:"Salvar nota"}).click();
  await page.getByRole("button",{name:"Marcar posição atual"}).click();
  await expect(page.locator("[data-bookmarks] li")).toHaveCount(1);
  await page.reload();
  await page.locator(".reader-notes summary").click();
  await expect(page.getByLabel("Nota de leitura")).toHaveValue("Minha nota de teste");
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Exportar notas e marcadores (.md)"}).click();
  expect((await download).suggestedFilename()).toBe("fixture-publicada-anotacoes.md");
});
