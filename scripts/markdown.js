const MarkdownIt = require("markdown-it");
const footnote = require("markdown-it-footnote");

const markdown = new MarkdownIt({ html: false, linkify: true, breaks: false }).use(footnote);
const escape = markdown.utils.escapeHtml;
const mediaPrefix = "/assets/media/";
const safeAsset = (url) => {
  if (typeof url !== "string") return null;
  const clean = url.split(/[?#]/)[0].replace(/^\.\.\//, "/");
  if (!clean.startsWith(mediaPrefix)) return null;
  try {
    const local = decodeURIComponent(clean);
    const parts = local.slice(mediaPrefix.length).split("/");
    if (parts.some(p => !p || p === "." || p === ".." || p.startsWith(".") || /[\\\x00-\x1f]/.test(p))) return null;
    if (!/\.(?:jpe?g|png|webp|gif|avif|mp3|ogg|wav|opus|m4a|mp4|webm|ogv|vtt|pdf|txt|md|csv|zip|epub|odt|ods|odp|docx|xlsx|pptx)$/i.test(local)) return null;
    return local.slice(1);
  } catch { return null; }
};
function inlineText(t) {
  return (t.children || []).map(c => c.type === "softbreak" || c.type === "hardbreak" ? " " :
    c.type === "image" ? inlineText(c) : ["text", "code_inline"].includes(c.type) ? c.content : "").join("").trim() || t.content.trim();
}
function headingSlug(text) {
  return "sec-" + (text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "secao");
}
markdown.core.ruler.push("editorial_sections", state => {
  const headings = [], used = new Set(), assets = new Set();
  let previousLevel = 2;
  const visit = tokens => {
    for (const token of tokens) {
      if (token.type === "image" || token.type === "link_open") {
        const attr = token.type === "image" ? "src" : "href";
        const url = token.attrGet(attr);
        const asset = safeAsset(url);
        if (asset) {
          assets.add(asset);
          token.attrSet(attr, "/" + asset.split("/").map(encodeURIComponent).join("/"));
        } else if (token.type === "image") {
          // External images are links, so reading never loads remote pixels automatically.
          if (!/^https:\/\//i.test(url || "")) token.attrSet("src", "");
          else token.meta = { externalUrl: url };
        }
      }
      if (token.children) visit(token.children);
    }
  };
  for (let i = 0; i < state.tokens.length; i++) {
    const t = state.tokens[i];
    if (t.type !== "heading_open") continue;
    const label = inlineText(state.tokens[i+1]);
    // The page title is the only H1; skipped heading levels are normalized.
    const level = Math.min(Math.max(2, Number(t.tag.slice(1))), previousLevel + 1);
    previousLevel = level;
    t.tag = state.tokens[i+2].tag = "h" + level;
    const seed = headingSlug(label);
    let id = seed, n = 1;
    while (used.has(id)) id = seed + "-" + (++n);
    used.add(id);
    t.attrSet("id", id);
    headings.push({id, label, level});
  }
  visit(state.tokens);
  state.env.headings = headings;
  state.env.assets = [...assets];
});
const oldImage = markdown.renderer.rules.image;
markdown.renderer.rules.image = (tokens, idx, options, env, renderer) => {
  const token = tokens[idx];
  if (token.meta?.externalUrl) return '<a href="' + escape(token.meta.externalUrl) + '">ver imagem externa: ' + escape(inlineText(token)) + '</a>';
  if (!token.attrGet("src")) return escape(inlineText(token));
  token.attrSet("loading", "lazy");
  token.attrSet("decoding", "async");
  return oldImage(tokens, idx, options, env, renderer);
};
function renderDocument(body) {
  const env = {};
  const html = markdown.render(body, env);
  return { html, headings: env.headings || [], assets: env.assets || [] };
}
module.exports = {renderDocument, safeAsset};
