const {test,expect} = require("@playwright/test");
const {postMedia,renderCards} = require("../scripts/build-posts");
test("editorial sections have direct navigation and the original essay link",async({page})=>{
  await page.goto("/");
  for(const name of ["pesquisas","ensaios e divulgação","publicações acadêmicas","ensino e materiais","caderno de pesquisa"]) await expect(page.getByRole("button",{name,exact:true})).toBeVisible();
  await page.goto("/ensaios/");
  await expect(page.getByRole("heading",{level:1})).toContainText("ensaios");
  await expect(page.getByRole("link",{name:"ler ensaio no blogue original"})).toHaveAttribute("href",/ate-as-23h59/);
  await page.goto("/publicacoes-academicas/");
  await expect(page.getByRole("link",{name:"ver currículo Lattes"})).toBeVisible();
});
test("global preferences persist without a user account",async({page})=>{
  await page.goto("/");
  await page.locator(".global-settings summary").click();
  await page.getByLabel("Fonte do site").selectOption("hyperlegible");
  await page.getByLabel("Tema do site").selectOption("contrast");
  await page.getByRole("button",{name:"Aumentar texto do site"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-portal-font","hyperlegible");
  await page.goto("/ensino/");
  await expect(page.locator("html")).toHaveAttribute("data-theme","contrast");
  await expect(page.locator("html")).toHaveAttribute("data-portal-font","hyperlegible");
  await expect(page.locator("html")).toHaveCSS("font-size","17.6px");
});
test("media validation requires accessible equivalents and never accepts raw destinations",()=>{
  expect(()=>postMedia({slug:"x",media:[{kind:"audio",title:"Áudio",src:"/assets/media/a.mp3"}]})).toThrow(/transcrição/);
  expect(()=>postMedia({slug:"x",media:[{kind:"video",title:"Vídeo",src:"/assets/media/v.mp4"}]})).toThrow(/legendas/);
  expect(()=>postMedia({slug:"x",media:[{kind:"youtube",title:"Vídeo",src:"https://example.org/a"}]})).toThrow();
  expect(postMedia({slug:"x",media:[{kind:"audio",title:"Áudio",src:"/assets/media/a.mp3",transcript:"/assets/media/t.md"}]})).toHaveLength(1);
  expect(renderCards([{slug:"x",title:"Pesquisa",summary:"Resumo",body:"conteúdo específico",date:"2026-12-27"}])).toContain("conteúdo específico");
});
