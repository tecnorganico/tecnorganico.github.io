const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const site = require('../content/site.json');
const { base,chooseSocialImage } = require('../scripts/seo');

test.use({ javaScriptEnabled: false });

test('serves readable content and public links without JavaScript', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-conversation]')).toContainText(site.curatedVisual.homeIntro);
  await expect(page.locator('[data-conversation]')).toContainText('vulnerabilidade digital');
  await page.locator('[data-choices]').getByRole('link', {name:'sobre e portfólio',exact:true}).click();
  await expect(page).toHaveURL(/\/portfolio\/$/);
  const entries = site.paths.find(s=>s.id==='projetos').timeline;
  await expect(page.locator(".portfolio-archive")).not.toHaveAttribute("open","");
  await page.locator(".portfolio-archive > summary").click();
  await expect(page.locator('.timeline article')).toHaveCount(entries.length);
  for(const entry of entries) await expect(page.locator('.timeline').getByRole('heading',{name:entry.title,exact:true})).toHaveCount(1);
  const imgs=page.locator('.timeline img');
  for(const img of await imgs.all()) {
    const result=await page.request.get(await img.getAttribute('src'));
    expect(result.ok()).toBe(true);
  }
});

test('provides canonical URLs, social photo and parseable authorship on every public page', async ({ page }) => {
  const pages=['','rumos-e-habilidades/','portfolio/','contato/','posts/','pesquisas/','ensaios/','publicacoes-academicas/','ensino/','caderno-de-pesquisa/','na-midia/'];
  const titles=[];
  for(const route of pages) {
    await page.goto('/'+route);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',base+route);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content',base+route);
    const share=chooseSocialImage(site,route);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',share.url);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content',share.url);
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content',share.type);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content',String(share.width));
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content',String(share.height));
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    expect((await page.locator('meta[name="description"]').getAttribute('content')).length).toBeGreaterThan(30);
    const graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
    expect(graph.find(n=>n['@type']==='Person').name).toBe(site.identity.name);
    expect(graph.find(n=>n['@type']==='Person').knowsAbout).toContain('educação digital crítica');
    expect(graph.find(n=>n['@id']===base+route+'#pagina')).toBeTruthy();
    titles.push(await page.title());
  }
  expect(new Set(titles).size).toBe(pages.length);
});

test('sitemap and llms directory omit drafts and empty writings; error page is not indexable', async ({ request, page }) => {
  const posts=require('../scripts/build-posts').publicPosts();
  const sitemap=await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(base+'portfolio/');
  expect(sitemap).not.toContain('#');
  expect(sitemap).not.toContain('fixture');
  expect(sitemap.includes(base+'posts/')).toBe(posts.length>0);
  const llms=await (await request.get('/llms.txt')).text();
  expect(llms).toContain('vulnerabilidade digital');
  expect(llms).toContain(base+'portfolio/');
  expect(llms).not.toContain('fixture');
  const robots=await (await request.get('/robots.txt')).text();
  expect(robots).toContain('User-agent: OAI-SearchBot\nAllow: /');
  expect(robots).toContain('User-agent: GPTBot\nDisallow: /');
  await page.goto('/404.html');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
});

test('new articles receive their own SEO and public author without exposing draft fixtures', async ({}, testInfo) => {
  const output=testInfo.outputPath('seo-posts-fixtures');
  execFileSync(process.execPath,['scripts/build-posts.js'],{env:{...process.env,POSTS_SOURCE:path.resolve('tests/fixtures/posts'),POSTS_OUTPUT:output}});
  const html=fs.readFileSync(path.join(output,'fixture-publicada.html'),'utf8');
  expect(html).toContain('https://tecnorganico.github.io/posts/fixture-publicada.html');
  expect(html).toContain('BlogPosting');
  expect(html).toContain('property="og:type" content="article"');
  expect(fs.existsSync(path.join(output,'fixture-rascunho.html'))).toBe(false);
  const markdown=fs.readFileSync(path.join(output,'downloads','fixture-publicada.md'));
  expect(markdown.equals(fs.readFileSync(path.resolve('tests/fixtures/posts/published-fixture.md')))).toBe(true);
  const offline=fs.readFileSync(path.join(output,'downloads','fixture-publicada.html'),'utf8');
  expect(offline).toContain('Como citar este texto');
  expect(offline).toContain('Versão leve para leitura offline');
  expect(offline).not.toMatch(/<script\b|<img\b|<iframe\b|<link\b[^>]*rel="stylesheet"/i);
  expect(offline).toContain('name="robots" content="noindex,follow"');
  expect(fs.existsSync(path.join(output,'downloads','fixture-rascunho.md'))).toBe(false);
  expect(fs.existsSync(path.join(output,'downloads','fixture-rascunho.html'))).toBe(false);
});

test.describe('static page accessibility', () => {
  test.use({javaScriptEnabled:true});
  test('keeps every section accessible and within the viewport', async ({page}) => {
    const AxeBuilder=require('@axe-core/playwright').default;
    for(const route of ['rumos-e-habilidades/','portfolio/','contato/','pesquisas/','ensaios/','publicacoes-academicas/','ensino/','caderno-de-pesquisa/','na-midia/']) {
      await page.goto('/'+route);
      expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
      expect(await page.locator('body').evaluate(b=>b.scrollWidth<=b.clientWidth)).toBe(true);
    }
  });
});


test('exposes downloadable copies and machine-readable descriptions without Javascript', async ({page,request}) => {
  const posts=require('../scripts/build-posts').publicPosts();
  const post=posts[0];
  if(!post)return;
  await page.goto('/posts/'+post.slug+'.html');
  await expect(page.getByRole('link',{name:'Baixar texto em Markdown'})).toHaveAttribute('download','');
  await expect(page.getByRole('link',{name:'Baixar HTML leve para leitura offline'})).toHaveAttribute('download','');
  const graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  const article=graph.find(n=>n['@type']==='BlogPosting');
  expect(article.description).toBeTruthy();
  expect(article.encoding.map(e=>e.encodingFormat)).toEqual(['text/markdown','text/html']);
  expect((await request.get('/posts/downloads/'+post.slug+'.html')).ok()).toBe(true);
  expect((await request.get('/posts/downloads/'+post.slug+'.md')).ok()).toBe(true);
  const llms=await (await request.get('/llms.txt')).text();
  expect(llms).toContain(post.summary);
  expect(llms).toContain(base+'posts/downloads/'+post.slug+'.md');
});

test('share previews are complete in raw HTML for every public article and route',async({request})=>{
  const posts=require('../scripts/build-posts').publicPosts();
  const routes=['','rumos-e-habilidades/','portfolio/','contato/','posts/','pesquisas/','ensaios/','publicacoes-academicas/','ensino/','caderno-de-pesquisa/','na-midia/',...posts.map(p=>'posts/'+p.slug+'.html')];
  for(const route of routes){
    const response=await request.get('/'+route,{headers:{'User-Agent':'WhatsApp/2.24.5.74 A'}});
    expect(response.ok()).toBe(true);
    const html=await response.text(),head=html.slice(0,html.indexOf('</head>'));
    for(const prop of ['og:title','og:description','og:url','og:image','og:image:type','og:image:width','og:image:height','og:image:alt']){
      const tags=[...head.matchAll(new RegExp('<meta property="'+prop+'" content="([^"]+)"','g'))];
      expect(tags,route+' '+prop).toHaveLength(1);
    }
    const article=posts.find(p=>route==='posts/'+p.slug+'.html'),share=chooseSocialImage(site,route,article);
    const image=await request.get(new URL(share.url).pathname);
    expect(image.ok()).toBe(true);
    expect(image.headers()['content-type']).toContain(share.type);
    expect((await image.body()).length).toBeLessThanOrEqual(300000);
    expect(share.width).toBeGreaterThanOrEqual(300);
    expect(share.height).toBeGreaterThanOrEqual(200);
  }
  const robots=await(await request.get('/robots.txt')).text();
  expect(robots).toMatch(/User-agent: WhatsApp\s+Allow: \//);
  expect(robots).toMatch(/User-agent: facebookexternalhit\s+Allow: \//);
});
