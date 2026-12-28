const fs = require('fs');
const path = require('path');
const base = 'https://tecnorganico.github.io/';
const routes = { trajetoria: 'rumos-e-habilidades/', projetos: 'portfolio/', curriculo: 'curriculo/', contato: 'contato/', escritos: 'posts/', pesquisas:'pesquisas/', ensaios:'ensaios/', academicas:'publicacoes-academicas/', ensino:'ensino/', caderno:'caderno-de-pesquisa/', midia:'na-midia/' };
const readSite = () => JSON.parse(fs.readFileSync(path.join(__dirname, '../content/site.json'), 'utf8'));
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const absolute = value => new URL(value, base).href;
const postDescription = article => String(article?.seo_description || article?.summary || '').replace(/\s+/g, ' ').trim();
function json(value) { return JSON.stringify(value).replace(/</g, '\\u003c'); }
// Read JPEG/PNG dimensions from the actual file; never advertise invented sizes.
function socialImage(candidate) {
  if(!candidate?.src || !String(candidate.alt || "").trim())return null;
  try{
    const url=new URL(candidate.src,base);
    if(url.origin!==new URL(base).origin || !url.pathname.startsWith("/assets/media/"))return null;
    const media=fs.realpathSync(path.join(__dirname,"../assets/media"));
    const real=fs.realpathSync(path.join(__dirname,"..",decodeURIComponent(url.pathname)));
    if(!real.startsWith(media+path.sep))return null;
    const b=fs.readFileSync(real);
    if(b.length>300000)return null;
    let width,height,type;
    if(b.length>=24 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){
      width=b.readUInt32BE(16);height=b.readUInt32BE(20);type="image/png";
    }else if(b[0]===0xff&&b[1]===0xd8){
      type="image/jpeg";let p=2;
      while(p+3<b.length){
        if(b[p++]!==0xff)break;
        while(b[p]===0xff)p++;
        const marker=b[p++];
        if(marker===0xd9||marker===0xda)break;
        if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
        const n=b.readUInt16BE(p);if(n<2||p+n>b.length)break;
        if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&n>=7){
          height=b.readUInt16BE(p+3);width=b.readUInt16BE(p+5);break;
        }
        p+=n;
      }
    }
    if(!width||!height||width<300||height<200||width/height>4||height/width>2)return null;
    return {url:url.href,alt:candidate.alt,type,width,height,bytes:b.length};
  }catch{return null;}
}
function chooseSocialImage(site,url,article){
  const cards=site.seo.shareImages||{};
  const key=!url?"home":url==="portfolio/"?"portfolio":url==="ensaios/"?"ensaios":"default";
  const candidates=[article?.image ? {src:article.image,alt:article.image_alt}:null,cards[key],cards.default,{src:site.photo.src,alt:site.photo.alt}];
  const image=candidates.map(socialImage).find(Boolean);
  if(!image)throw new Error("Nenhuma imagem social JPEG/PNG válida para "+String(url||"início"));
  return image;
}
function metadata({title, description, url = '', type = 'website', schemaType = 'WebPage', article, noindex = false} = {}) {
  const site = readSite();
  title ||= site.seo.title;
  description = String(description || postDescription(article) || site.seo.description).replace(/\s+/g,' ').trim();
  const canonical = absolute(url);
  const share=chooseSocialImage(site,url,article);
  const image=share.url, imageAlt=share.alt;
  const person = { '@type':'Person', '@id':`${base}#raffael`, name:site.identity.name, url:base, image:absolute(site.photo.src), jobTitle:['Pesquisador','Educador','Técnico em informática'], description:site.introduction, knowsAbout:site.seo.topics, sameAs:['https://lattes.cnpq.br/6667819239710021','https://bantu.social/@tecnorganico','https://blog.bantu.social/tecnorganico/','https://pixelfed.social/esquecidinho'] };
  const webpage = { '@type':schemaType, '@id':canonical+'#pagina', url:canonical, name:title, description, inLanguage:'pt-BR', isPartOf:{'@id':base+'#site'}, about:{'@id':person['@id']}, primaryImageOfPage:{'@type':'ImageObject',url:image,width:share.width,height:share.height} };
  if (schemaType === 'ProfilePage') webpage.mainEntity = {'@id':person['@id']};
  const graph = [person, {'@type':'WebSite','@id':base+'#site',url:base,name:site.identity.name,inLanguage:'pt-BR',publisher:{'@id':person['@id']}}, webpage];
  if (article) graph.push({'@type':'BlogPosting','@id':canonical+'#artigo',headline:article.title,description:postDescription(article),datePublished:article.date,articleSection:article.section || 'ensaios',keywords:article.categories || [],encoding:[{'@type':'MediaObject',encodingFormat:'text/markdown',contentUrl:absolute('posts/downloads/'+article.slug+'.md')},{'@type':'MediaObject',encodingFormat:'text/html',contentUrl:absolute('posts/downloads/'+article.slug+'.html')}],author:article.authors?.length ? article.authors.map(name=>name===site.identity.name ? {'@id':person['@id']} : {'@type':'Person',name}) : {'@id':person['@id']},mainEntityOfPage:{'@id':webpage['@id']},inLanguage:'pt-BR',image:article.image ? absolute(article.image) : image,...(article.section==='midia'&&article.source_url?{citation:{'@type':'CreativeWork',url:article.source_url,name:article.source_title || article.title,publisher:{'@type':'Organization',name:article.source_outlet}}}:{})});
  return `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <meta name="author" content="${escape(article?.authors?.length ? article.authors.join("; ") : site.identity.name)}">
    <meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="${type}">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:site_name" content="${escape(site.identity.name)}">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:secure_url" content="${image}">
    <meta property="og:image:type" content="${share.type}">
    <meta property="og:image:width" content="${share.width}">
    <meta property="og:image:height" content="${share.height}">
    <meta property="og:image:alt" content="${escape(imageAlt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${escape(imageAlt)}">
    ${article ? `<meta property="article:published_time" content="${escape(article.date)}"><meta property="article:author" content="${base}"><meta property="article:section" content="${escape(article.section||"ensaios")}">${(article.categories||[]).map(tag=>`<meta property="article:tag" content="${escape(tag)}">`).join("")}` : ''}
    <script type="application/ld+json">${json({'@context':'https://schema.org','@graph':graph})}</script>
    `.replace(/[ \t]+$/gm, "");
}
module.exports = { base, routes, readSite, escape, absolute, metadata, postDescription, socialImage, chooseSocialImage };
