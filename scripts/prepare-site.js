const fs = require("fs");
const path = require("path");
const { publicPosts, postMedia } = require("./build-posts");
const { routes } = require("./seo");
const { renderDocument } = require("./markdown");

const root = path.resolve(__dirname, "..");
const outputDir = path.resolve(process.argv[2] || path.join(root, "_site"));

const files = [
  "index.html",
  "style.css",
  "script.js",
  "reader.css",
  "reader.js",
  "portal.js",
  "portal.css",
  "content/site.json",
  "sitemap.xml",
  "robots.txt",
  "llms.txt",
  "404.html",
];
const assetFiles = [
  "assets/media/raffael-baptista.jpeg",
  "assets/media/raffael-baptista-avatar.jpg",
];

function copy(source, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

function prepareSite() {
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });

  for (const relativePath of files) {
    copy(path.join(root, relativePath), path.join(outputDir, relativePath));
  }

  for (const relativePath of assetFiles) {
    copy(path.join(root, relativePath), path.join(outputDir, relativePath));
  }

  for (const family of ["atkinson-hyperlegible", "opendyslexic"]) {
    const fontRoot = path.join(root, "node_modules/@fontsource", family);
    for (const name of fs.readdirSync(path.join(fontRoot, "files")).filter(n => n.endsWith(".woff2"))) {
      copy(path.join(fontRoot, "files", name), path.join(outputDir, "assets/fonts", name));
    }
    copy(path.join(fontRoot, "LICENSE"), path.join(outputDir, "assets/fonts", family + "-LICENSE.txt"));
  }
  const site = JSON.parse(fs.readFileSync(path.join(root, "content/site.json"), "utf8"));
  const referencedImages = new Set([
    site.photo?.src,
    site.curatedVisual?.avatarSmall?.src,
    site.curatedVisual?.homePhoto?.src,
    site.curatedVisual?.homePhoto?.large,
    site.curatedVisual?.aboutPhoto?.src,
    site.curatedVisual?.aboutPhoto?.large,
    site.curatedVisual?.essayPhoto?.src,
    site.curatedVisual?.essayPhoto?.large,
    ...Object.values(site.seo?.shareImages||{}).map(x=>x.src),
    ...site.paths.flatMap((section) => (section.timeline || []).flatMap((entry) => [entry.image, ...(entry.images || []).map((photo) => photo.src)])),
    ...publicPosts().map((post) => post.image),
    ...publicPosts().flatMap((post) => postMedia(post).flatMap(m => [m.src,m.captions,m.transcript].filter(v => v && !/^https:\/\//i.test(v)))),
  ].filter(Boolean));
  for (const post of publicPosts()) for (const asset of renderDocument(post.body).assets) referencedImages.add(asset);
  for (const imagePath of referencedImages) {
    const relativePath = imagePath.replace(/^\/+/, "");
    if (!relativePath.startsWith("assets/media/")) {
      throw new Error(`Imagem fora de assets/media: ${imagePath}`);
    }
    const real = fs.realpathSync(path.join(root, relativePath));
    if (!real.startsWith(fs.realpathSync(path.join(root, "assets/media")) + path.sep)) throw new Error(`Mídia fora da pasta autorizada: ${imagePath}`);
    copy(real, path.join(outputDir, relativePath));
  }

  for (const section of Object.values(routes).filter(v=>v !== "posts/")) {
    copy(path.join(root, section, "index.html"), path.join(outputDir, section, "index.html"));
  }
  copy(path.join(root, "curriculo", "raffael-baptista.pdf"), path.join(outputDir, "curriculo", "raffael-baptista.pdf"));

  fs.cpSync(path.join(root, "posts"), path.join(outputDir, "posts"), { recursive: true });

  // A small derivative is only used for the known profile photo. A later CMS
  // profile photo must not inherit this old image; the new original will be used.
  const profile = site.photo?.src?.replace(/^\/+/, "");
  const thumb=site.curatedVisual?.avatarSmall;
  const avatar = thumb?.profileSource===site.photo?.src && thumb?.src
    ? thumb.src.replace(/^\/+/, "")
    : profile === "assets/media/raffael-baptista.jpeg" ? "assets/media/raffael-baptista-avatar.jpg" : profile;
  if (avatar) {
    const escaped = avatar.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const htmlFiles = [
      "index.html", "404.html",
      ...Object.values(routes).filter(v=>v !== "posts/").map(v=>v+"index.html"),
      ...fs.readdirSync(path.join(outputDir,"posts")).filter(v=>v.endsWith(".html")).map(v=>"posts/"+v)
    ];
    for (const relative of new Set(htmlFiles)) {
      const destination = path.join(outputDir, relative);
      let html = fs.readFileSync(destination,"utf8");
      html = html.replace(/(<img data-site-photo[^>]*?src=")[^"]*(")/, (_m,a,b)=>a+"/"+escaped+b);
      html = html.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="/'+escaped+'">');
      html = html.replace(/<img\b[^>]*\bclass="post-image"[^>]*>/g, tag =>
        tag.includes("loading=") ? tag : tag.replace(/>$/, ' loading="lazy" decoding="async">'));
      fs.writeFileSync(destination,html);
    }
  }

  console.log(`Prepared site artifact in ${outputDir}`);
}

if (require.main === module) prepareSite();

module.exports = { prepareSite };
