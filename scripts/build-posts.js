const fs = require("fs");
const path = require("path");
const { metadata } = require("./seo");
const yaml = require("js-yaml");
const { renderDocument } = require("./markdown");

const root = path.resolve(__dirname, "..");
const sourceDir = path.resolve(process.env.POSTS_SOURCE || path.join(root, "content/posts"));
const outputDir = path.resolve(process.env.POSTS_OUTPUT || path.join(root, "posts"));

function parsePost(filePath) {
  const source = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const match = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`Frontmatter ausente: ${filePath}`);
  const data = yaml.load(match[1], {schema: yaml.JSON_SCHEMA});
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`Frontmatter inválido: ${filePath}`);
  if (data.draft !== true) {
    for (const field of ["title", "slug", "date", "summary"]) {
      if (typeof data[field] !== "string" || !data[field].trim()) throw new Error(`Campo obrigatório ${field}: ${filePath}`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) throw new Error(`Slug inválido: ${filePath}`);
    if (data.categories != null && (!Array.isArray(data.categories) || data.categories.some(v => typeof v !== "string"))) throw new Error(`Categorias inválidas: ${filePath}`);
  }
  return { ...data, body: match[2].trim(), source: filePath };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[character]));
}

function renderMarkdown(markdown) {
  return renderDocument(markdown).html;
}

function publicPosts() {
  if (!fs.existsSync(sourceDir)) return [];
  const posts = fs.readdirSync(sourceDir)
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .map((file) => parsePost(path.join(sourceDir, file)))
    .filter((post) => post.draft !== true)
    .sort((left, right) => String(right.date).localeCompare(String(left.date)));
  if (new Set(posts.map(p => p.slug)).size !== posts.length) throw new Error("Slugs duplicados em publicações.");
  return posts;
}

function pageShell(title, content, depth = 0, seo = {}) {
  const prefix = "../".repeat(depth);
  return `<!doctype html>
<html lang="pt-BR" data-theme="classic">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${metadata({title: `${title} — Raffael Baptista`, ...seo})}
    <link rel="stylesheet" href="${prefix}style.css">
    <link rel="stylesheet" href="${prefix}reader.css">
    <link rel="icon" type="image/jpeg" href="${prefix}assets/media/raffael-baptista.jpeg">
  </head>
  <body${seo.article ? ' class="reader-page"' : ""}>
    <main class="post-main">
      ${content}
    </main>
${seo.article ? `    <script src="${prefix}reader.js" defer></script>\n` : ""}  </body>
</html>`;
}

function renderIndex(posts) {
  const entries = posts.map((post) => `<article class="post-card" data-post data-search="${escapeHtml(`${post.title} ${post.summary} ${(post.categories || []).join(" ")}`.toLowerCase())}">
  <h2><a href="${escapeHtml(`${post.slug}.html`)}">${escapeHtml(post.title)}</a></h2>
  <p>${escapeHtml(post.summary)}</p>
  <p class="post-meta">${escapeHtml(post.date)}${post.categories?.length ? ` · ${escapeHtml(post.categories.join(", "))}` : ""}</p>
</article>`).join("\n");
  const empty = `<p data-empty-posts>${posts.length ? "nenhum texto encontrado para esta busca." : "os textos estão sendo cultivados. enquanto isso, conheça meus rumos e meu portfólio."}</p>`;
  return pageShell("Publicações", `<a class="post-back" href="../#escritos">voltar ao início</a>
<h1>Publicações</h1>
<label class="post-search"${posts.length ? "" : " hidden"}>buscar publicações
  <input type="search" data-post-search placeholder="título, resumo ou categoria">
</label>
<section data-post-list>${entries}${empty}</section>
<script>
const input = document.querySelector("[data-post-search]");
const cards = [...document.querySelectorAll("[data-post]")];
const empty = document.querySelector("[data-empty-posts]");
input.addEventListener("input", () => {
  const query = input.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach((card) => {
    const match = card.dataset.search.includes(query);
    card.hidden = !match;
    if (match) visible += 1;
  });
  if (empty) empty.hidden = visible > 0;
});
</script>`, 1, {url:"posts/", description:"Escritos de Raffael Baptista sobre educação, tecnologia e território.", schemaType:"CollectionPage", noindex:posts.length === 0});
}

function renderPost(post) {
  const image = post.image ? `<img class="post-image" src="../${escapeHtml(post.image.replace(/^\/+/, ""))}" alt="${escapeHtml(post.image_alt || "")}">` : "";
  const doc = renderDocument(post.body);
  const toc = doc.headings.length ? `<nav class="reader-toc" aria-label="Sumário"><h2>Sumário</h2><ul>${doc.headings.map(h=>`<li data-level="${h.level}"><a href="#${escapeHtml(h.id)}">${escapeHtml(h.label)}</a></li>`).join("")}</ul></nav>` : "";
  const toolbar = `<details class="reader-settings" open><summary>Ajustes de leitura</summary><div class="reader-controls">
    <div class="reader-size"><button type="button" data-size="-10" aria-label="Diminuir tamanho do texto">A−</button><output id="reader-size" aria-live="polite">100%</output><button type="button" data-size="10" aria-label="Aumentar tamanho do texto">A+</button></div>
    <label>Fonte <select data-setting="font"><option value="sans">Sem serifa</option><option value="serif">Serifa</option><option value="hyperlegible">Atkinson Hyperlegible</option><option value="dyslexic">OpenDyslexic</option></select></label>
    <label>Fundo <select data-setting="theme"><option value="light">Claro</option><option value="sepia">Sépia</option><option value="dark">Escuro</option><option value="contrast">Alto contraste</option></select></label>
    <label>Espaçamento <select data-setting="spacing"><option value="regular">Regular</option><option value="wide">Amplo</option><option value="wider">Muito amplo</option></select></label>
    <label>Coluna <select data-setting="width"><option value="normal">Normal</option><option value="narrow">Estreita</option><option value="wide">Ampla</option></select></label>
    <button type="button" data-focus aria-pressed="false">Modo foco</button><button type="button" data-reset-reader>Restaurar ajustes</button>
    <label class="reader-remember"><input type="checkbox" data-remember-closed> Iniciar com menu recolhido nas próximas leituras</label>
  </div></details>`;
  return pageShell(post.title, `<a class="post-back reader-secondary" href="index.html">voltar às publicações</a>
${toolbar}
<article class="post-article" data-reader-article data-slug="${escapeHtml(post.slug)}">
  <p class="post-meta">${escapeHtml(post.date)}${post.categories?.length ? ` · ${escapeHtml(post.categories.join(", "))}` : ""}</p>
  <h1>${escapeHtml(post.title)}</h1>
  <p class="post-summary">${escapeHtml(post.summary)}</p>
  <div class="reader-progress reader-secondary"><label for="reader-progress">Progresso de leitura</label><progress id="reader-progress" max="100" value="0"></progress><span data-progress-value>0%</span><button type="button" data-resume hidden>Retomar leitura</button></div>
  ${image}
  ${toc}
  <div class="post-body">${doc.html}</div>
</article>
<p class="reader-secondary reader-download"><a href="downloads/${escapeHtml(post.slug)}.md" download>Baixar texto em Markdown</a> · <a class="post-back" href="../#escritos">voltar ao início</a></p>`, 1, {url:`posts/${post.slug}.html`,description:post.summary,type:"article",article:post});
}

function build() {
  const posts = publicPosts();
  fs.mkdirSync(outputDir, { recursive: true });
  for (const file of fs.readdirSync(outputDir)) {
    if (file.endsWith(".html")) fs.rmSync(path.join(outputDir, file));
  }
  fs.writeFileSync(path.join(outputDir, "index.html"), renderIndex(posts));
  fs.writeFileSync(path.join(outputDir, "manifest.json"), JSON.stringify(posts.map(({ slug, title }) => ({ slug, title }))));
  const downloads = path.join(outputDir, "downloads");
  fs.mkdirSync(downloads, {recursive:true});
  for (const file of fs.readdirSync(downloads)) if (file.endsWith(".md")) fs.rmSync(path.join(downloads, file));
  for (const post of posts) {
    fs.writeFileSync(path.join(outputDir, `${post.slug}.html`), renderPost(post));
    fs.copyFileSync(post.source, path.join(downloads, `${post.slug}.md`));
  }
  console.log(`Generated ${posts.length} published post(s) in ${outputDir}`);
}

if (require.main === module) build();
module.exports = { build, parsePost, publicPosts, renderMarkdown };
