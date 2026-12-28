const fs = require("fs");
const path = require("path");
const { metadata, readSite, absolute } = require("./seo");
const yaml = require("js-yaml");
const { renderDocument, safeAsset } = require("./markdown");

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
    if (data.section != null && !["pesquisas","ensaios","academicas","ensino","caderno","midia"].includes(data.section)) throw new Error(`Seção editorial inválida: ${filePath}`);
    if(data.section==="midia"){
      for(const field of ["source_outlet","source_title","source_date","source_role","source_url"]) if(typeof data[field]!=="string" || !data[field].trim()) throw new Error(`Clipping sem ${field}: ${filePath}`);
      if(!validHttps(data.source_url))throw new Error(`Fonte inválida: ${filePath}`);
      if(!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(data.source_date))throw new Error(`Data da fonte inválida: ${filePath}`);
    }
    if (data.media != null && !Array.isArray(data.media)) throw new Error(`Mídias inválidas: ${filePath}`);
    if (data.image && !safeAsset(data.image)) throw new Error(`Imagem de capa inválida: ${filePath}`);
    if (data.image && !String(data.image_alt || "").trim()) throw new Error(`Descrição alternativa da capa ausente: ${filePath}`);
    if (data.authors != null && (!Array.isArray(data.authors) || data.authors.some(v => typeof v !== "string" || !v.trim()))) throw new Error(`Autoria inválida: ${filePath}`);
    if (data.seo_description != null && typeof data.seo_description !== "string") throw new Error(`Descrição SEO inválida: ${filePath}`);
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
    .sort((left, right) => String(right.source_date || right.date).localeCompare(String(left.source_date || left.date)));
  if (new Set(posts.map(p => p.slug)).size !== posts.length) throw new Error("Slugs duplicados em publicações.");
  return posts;
}

function validHttps(url) {
  try { const u=new URL(url); return u.protocol==="https:" && !u.username && !u.password ? u.href : null; } catch {return null;}
}
function localMedia(url) { const asset=safeAsset(url); return asset ? "/" + asset.split("/").map(encodeURIComponent).join("/") : null; }
function youtubeId(url) {
  try { const u=new URL(url); if(u.protocol!=="https:") return null;
    const id=u.hostname==="youtu.be" ? u.pathname.slice(1) : ["www.youtube.com","youtube.com","m.youtube.com"].includes(u.hostname) ? u.searchParams.get("v") : null;
    return /^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : null;
  } catch {return null;}
}
function postMedia(post) {
  return (post.media || []).map(m=>{
    if (!m || !["audio","video","youtube","download"].includes(m.kind) || typeof m.title!=="string" || !m.title.trim()) throw new Error("Mídia sem tipo/título: "+post.slug);
    const src=m.kind==="youtube" ? validHttps(m.src) : localMedia(m.src);
    if (!src || (m.kind==="youtube" && !youtubeId(src))) throw new Error("Endereço de mídia inválido: "+post.slug);
    const ext=src.split(".").pop().toLowerCase();
    if(m.kind==="audio" && !["mp3","ogg","wav","m4a","opus"].includes(ext)) throw new Error("Formato de áudio não permitido: "+post.slug);
    if(m.kind==="video" && !["mp4","webm","ogv"].includes(ext)) throw new Error("Formato de vídeo não permitido: "+post.slug);
    if(m.kind==="download" && !["pdf","md","txt","csv","zip","epub","odt","odp","ods","docx","pptx","xlsx"].includes(ext)) throw new Error("Formato de material não permitido: "+post.slug);
    const captions=m.captions ? localMedia(m.captions) : null;
    const transcript=m.transcript ? (localMedia(m.transcript)||validHttps(m.transcript)) : null;
    if(m.captions && (!captions || !/\.vtt$/i.test(captions))) throw new Error("Legendas inválidas: "+post.slug);
    if(m.transcript && !transcript) throw new Error("Transcrição inválida: "+post.slug);
    if(m.kind==="audio" && !transcript) throw new Error("Áudio precisa de transcrição: "+post.slug);
    if(m.kind==="video" && !captions) throw new Error("Vídeo local precisa de legendas WebVTT: "+post.slug);
    const decoded = v => v && v.startsWith("/assets/media/") ? decodeURIComponent(v) : v;
    return {kind:m.kind,title:m.title,src:decoded(src),captions:decoded(captions),transcript:decoded(transcript)};
  });
}
function renderMedia(post) {
  const media=postMedia(post);
  return media.length ? '<section class="article-media"><h2>Materiais complementares</h2>'+media.map(m=>{
    const src=m.kind==="youtube"?m.src:localMedia(m.src);
    const caption=m.captions?localMedia(m.captions):null;
    const transcript=m.transcript?(localMedia(m.transcript)||m.transcript):null;
    if(m.kind==="download") return '<p><a href="'+escapeHtml(src)+'" download>'+escapeHtml(m.title)+' (baixar arquivo)</a></p>';
    const type=m.kind==="youtube"?"youtube":m.kind;
    return '<figure class="media-card"><figcaption>'+escapeHtml(m.title)+'</figcaption><button type="button" data-load-media data-kind="'+type+'" data-src="'+escapeHtml(src)+'" data-title="'+escapeHtml(m.title)+'"'+(caption?' data-captions="'+escapeHtml(caption)+'"':'')+'>Carregar '+(type==="audio"?"áudio":"vídeo")+(type==="youtube"?" do YouTube (conexão externa)":"")+'</button><p><a href="'+escapeHtml(src)+'">Abrir mídia diretamente</a>'+(transcript?' · <a href="'+escapeHtml(transcript)+'">Ler transcrição</a>':'')+'</p><div data-media-target></div></figure>';
  }).join("")+'</section>' : '';
}
function pageShell(title, content, depth = 0, seo = {}) {
  const prefix = "../".repeat(depth);
  return `<!doctype html>
<html lang="pt-BR" data-theme="classic">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${metadata({title: `${title} — Rafael Ramires Baptista`, ...seo})}
    <link rel="stylesheet" href="${prefix}style.css">
    <link rel="stylesheet" href="${prefix}reader.css">
    <link rel="stylesheet" href="${prefix}portal.css">
    <script src="${prefix}portal.js" defer></script>
    <link rel="icon" type="image/jpeg" href="${prefix}assets/media/raffael-baptista.jpeg">
  </head>
  <body${seo.article ? ' class="reader-page"' : ""}>
    ${seo.article ? "" : `<header class="chat-header portfolio-static-header"><div><p class="identity-name">${escapeHtml(readSite().identity.name)}</p><p class="identity-subtitle">jardim digital</p></div></header>`}
    <main class="post-main">
      <a class="skip-link" href="#conteudo">pular para o conteúdo</a>
      ${seo.article ? content : `<div class="editorial-paper">${content}</div>`}
      ${seo.article ? "" : '<footer class="section-footer"><nav class="portal-direct" aria-label="navegação do site"><a href="../portfolio/">sobre e portfólio</a><a href="../pesquisas/">textos e pesquisas</a><a href="../ensino/">ensino e materiais</a><a href="../na-midia/">na mídia</a><a href="../contato/">fale comigo</a></nav><div data-global-tools></div></footer>'}
    </main>
${seo.article ? `    <script src="${prefix}reader.js" defer></script>\n` : ""}  </body>
</html>`.replace(/[ \t]+$/gm, "");
}

function renderCards(posts, prefix = "", label = "publicações") {
  const entries = posts.map((post) => `<article class="post-card" data-post data-search="${escapeHtml(`${post.title} ${post.summary} ${(post.categories || []).join(" ")} ${post.source_outlet || ""} ${post.source_role || ""} ${post.body}`.toLowerCase())}">
  <h2><a href="${escapeHtml(`${prefix}${post.slug}.html`)}">${escapeHtml(post.title)}</a></h2>
  <p>${escapeHtml(post.summary)}</p>
  <p class="post-meta">${escapeHtml(post.source_date || post.date)}${post.source_outlet ? " · "+escapeHtml(post.source_outlet) : ""}${post.categories?.length ? ` · ${escapeHtml(post.categories.join(", "))}` : ""}</p>
</article>`).join("\n");
  const empty = `<p data-empty-posts${posts.length?" hidden":""}>${posts.length ? "nenhum texto encontrado para esta busca." : "os textos desta seção estão sendo cultivados."}</p>`;
  return `<section class="editorial-list" aria-label="${escapeHtml(label)}"><label class="post-search"${posts.length ? "" : " hidden"}>buscar neste acervo
  <input type="search" data-post-search placeholder="título, texto ou categoria">
</label><p data-search-count aria-live="polite"></p><div data-post-list>${entries}${empty}</div></section>`;
}
function renderIndex(posts) {
  return pageShell("Publicações", `<a class="post-back" href="../">voltar ao início</a>
<h1 id="conteudo" tabindex="-1">Publicações</h1>
${renderCards(posts)}`, 1, {url:"posts/", description:"Escritos de Rafael Ramires Baptista sobre educação, tecnologia e território.", schemaType:"CollectionPage", noindex:posts.length === 0});
}

function citationFor(post) {
  const authors = post.authors?.length ? post.authors : [readSite().identity.name];
  const format = name => {
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? parts.pop().toLocaleUpperCase("pt-BR") + ", " + parts.join(" ") : parts[0].toLocaleUpperCase("pt-BR");
  };
  const reference = authors.map(format).join("; ") + ". " + post.title + (/[.!?]$/.test(post.title) ? "" : ".") + " Jardim Digital, " + post.date.slice(0,4) + ". Disponível em: " + absolute("posts/" + post.slug + ".html") + ". Acesso em: [data da consulta].";
  const label = post.section === "midia" ? "Como citar este registro" : "Como citar este texto";
  const note = post.section === "midia" ? "<p>Esta referência cita o registro no Jardim Digital, não a publicação de origem. Para citar o trabalho original, consulte a fonte indicada acima.</p>" : "";
  return '<section class="article-citation" aria-labelledby="citation-heading"><h2 id="citation-heading">' + label + '</h2><p>Referência sugerida (ABNT)</p><p data-citation>' + escapeHtml(reference) + '</p>' + note + '<button type="button" data-copy-citation hidden>Copiar referência</button><p role="status" data-citation-status></p></section>';
}
function formatBytes(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
}
function authorsOf(post) {
  return post.authors?.length ? post.authors : [readSite().identity.name];
}
function sourceNote(post) {
  if (post.section !== "midia") return "";
  return `<aside class="clipping-source" aria-label="Fonte original"><strong>Registro histórico · ${escapeHtml(post.source_role)}</strong><p>${escapeHtml(post.source_outlet)} · ${escapeHtml(post.source_date)}${post.source_author?" · "+escapeHtml(post.source_author):""}</p><p><a href="${escapeHtml(post.source_url)}">Acessar publicação original: ${escapeHtml(post.source_title)}</a></p><p>O texto abaixo é uma descrição do registro, não a reportagem original.</p></aside>`;
}
function authorNote(post) {
  return `<p class="post-byline">${post.section === "midia" ? "Registro do acervo: " : "Autoria: "}${escapeHtml(authorsOf(post).join("; "))} · <time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time></p>`;
}
function offlineHtml(post) {
  const canonical = absolute("posts/" + post.slug + ".html");
  const doc = renderDocument(post.body);
  // Never load network resources when opening the text-only copy. The renderer already sanitizes Markdown.
  const body = doc.html.replace(/<img\b[^>]*>/gi, image => {
    const src = image.match(/\bsrc="([^"]*)"/i)?.[1];
    const alt = image.match(/\balt="([^"]*)"/i)?.[1] || "Imagem";
    return src && /^\/assets\/media\//.test(src) ? `<a href="${escapeHtml(absolute(src))}">Imagem: ${alt}</a>` : alt;
  }).replace(/href="\/(?!\/)([^"]+)"/g, (_, route) => 'href="' + absolute(route) + '"');
  const cover = post.image ? `<p><a href="${escapeHtml(absolute(post.image))}">Imagem de capa: ${escapeHtml(post.image_alt)}</a></p>` : "";
  const supplemental = postMedia(post).map(m=>`<li><a href="${escapeHtml(m.kind==="youtube" ? m.src : absolute(localMedia(m.src)))}">${escapeHtml(m.title)}</a>${m.transcript ? ` · <a href="${escapeHtml(localMedia(m.transcript) ? absolute(localMedia(m.transcript)) : m.transcript)}">Transcrição</a>` : ""}</li>`).join("");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${escapeHtml(canonical)}"><title>${escapeHtml(post.title)}</title><style>body{font:1.1rem/1.65 system-ui,sans-serif;max-width:68ch;margin:1rem auto;padding:0 1rem;overflow-wrap:anywhere}a{color:#005ea2}a:focus-visible{outline:3px solid}pre{white-space:pre-wrap}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid;padding:.35rem}img{max-width:100%}@media print{body{max-width:none;margin:0}a{color:inherit}}</style></head><body><main><h1>${escapeHtml(post.title)}</h1>${authorNote(post)}<p>${escapeHtml(post.summary)}</p><p>Versão leve para leitura offline. O texto integral, as notas e os links foram preservados; imagens, áudios e vídeos ficam disponíveis por links que exigem conexão.</p><p><a href="${escapeHtml(canonical)}">Versão na web e informações de origem</a></p>${sourceNote(post)}${cover}${body}${supplemental ? "<h2>Materiais complementares</h2><ul>"+supplemental+"</ul>" : ""}${citationFor(post).replace(/<button[^>]*>[^<]*<\/button><p role="status"[^>]*><\/p>/,"")}</main></body></html>`;
}
function renderPost(post, sizes) {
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
<article class="post-article" data-reader-article data-slug="${escapeHtml(post.slug)}">
  <p class="post-meta">${escapeHtml(post.source_date || post.date)}${post.source_outlet ? " · "+escapeHtml(post.source_outlet) : ""}${post.categories?.length ? ` · ${escapeHtml(post.categories.join(", "))}` : ""}</p>
  <h1 id="conteudo" tabindex="-1">${escapeHtml(post.title)}</h1>
  ${authorNote(post)}
  <p class="post-summary">${escapeHtml(post.summary)}</p>
  ${sourceNote(post)}
  <div class="reader-progress reader-secondary"><label for="reader-progress">Progresso de leitura</label><progress id="reader-progress" max="100" value="0"></progress><span data-progress-value>0%</span><button type="button" data-resume hidden>Retomar leitura</button></div>
  ${image}
  ${toc}
  <div class="post-body">${doc.html}</div>
  ${renderMedia(post)}
  ${citationFor(post)}
</article>
<details class="reader-notes reader-secondary"><summary>Minhas anotações e marcadores (neste dispositivo)</summary><p>As notas ficam no seu navegador. Não são enviadas ao site.</p><label>Nota de leitura <textarea data-reader-note rows="5" maxlength="10000"></textarea></label><p><button type="button" data-save-note>Salvar nota</button> <button type="button" data-add-bookmark>Marcar posição atual</button> <button type="button" data-export-notes>Exportar notas e marcadores (.md)</button></p><p data-note-status role="status"></p><ul data-bookmarks></ul></details>
<section class="reader-secondary reader-download" aria-label="Download do texto"><h2>Baixar para ler depois</h2><p><a href="downloads/${escapeHtml(post.slug)}.md" download>Baixar texto em Markdown</a> (${formatBytes(sizes.markdown)}) · <a href="downloads/${escapeHtml(post.slug)}.html" download>Baixar HTML leve para leitura offline</a> (${formatBytes(sizes.html)})</p><p>Os arquivos não exigem conta. Imagens e vídeos são links e podem exigir internet. <a class="post-back" href="../">voltar ao início</a></p></section>
${toolbar}`, 1, {url:`posts/${post.slug}.html`,description:post.seo_description || post.summary,type:"article",article:post});
}

function build() {
  const posts = publicPosts();
  fs.mkdirSync(outputDir, { recursive: true });
  for (const file of fs.readdirSync(outputDir)) {
    if (file.endsWith(".html")) fs.rmSync(path.join(outputDir, file));
  }
  fs.writeFileSync(path.join(outputDir, "index.html"), renderIndex(posts));
  fs.writeFileSync(path.join(outputDir, "manifest.json"), JSON.stringify(posts.map(({ slug, title, section, summary, categories }) => ({ slug, title, section:section || "ensaios", summary, categories:categories || [] }))));
  const downloads = path.join(outputDir, "downloads");
  fs.mkdirSync(downloads, {recursive:true});
  for (const file of fs.readdirSync(downloads)) if (/\.(md|html)$/.test(file)) fs.rmSync(path.join(downloads, file));
  for (const post of posts) {
    const offline = offlineHtml(post);
    const sizes = {markdown: fs.statSync(post.source).size, html: Buffer.byteLength(offline)};
    fs.writeFileSync(path.join(outputDir, `${post.slug}.html`), renderPost(post, sizes));
    fs.copyFileSync(post.source, path.join(downloads, `${post.slug}.md`));
    fs.writeFileSync(path.join(downloads, `${post.slug}.html`), offline);
  }
  console.log(`Generated ${posts.length} published post(s) in ${outputDir}`);
}

if (require.main === module) build();
module.exports = { build, parsePost, publicPosts, renderMarkdown, renderCards, postMedia };
