const fs = require('fs');
const path = require('path');
const { base, routes, readSite, escape: e, absolute, metadata, postDescription } = require('./seo');
const { publicPosts, renderCards } = require('./build-posts');
const root = path.resolve(__dirname, '..');
function buildSEO() {
  const site = readSite();
  const posts = publicPosts();
  const sections = site.paths.filter(section => !section.requiresPublications || posts.length);
  const primary = sections.filter(s=>site.primaryNavigation.includes(s.id));
  const nav = `<nav class="portal-direct" aria-label="navegação do site"><a href="/">início</a>${primary.map(s => `<a href="/${routes[s.id]}">${e(s.label)}</a>`).join('')}</nav>`;
  const link = l => `<a href="${e(l.url)}">${e(l.label || l.title || 'abrir conteúdo')}</a>`;
  const photo = p => `<img src="${e(p.src)}" alt="${e(p.alt)}" loading="lazy" decoding="async">`;
  function timeline(entries) {
    return `<ol class="timeline">${entries.map(x => `<li><article>${x.date ? `<time datetime="${e(x.date)}">${e(x.period || x.date)}</time>` : ''}<h2>${e(x.title)}</h2><p>${e(x.description)}</p>${x.images?.length || x.image ? `<figure><div${x.images?.length ? ' class="timeline-collage"' : ''}>${(x.images?.length ? x.images : [{src:x.image,alt:x.image_alt}]).map(photo).join('')}</div>${x.caption ? `<figcaption>${e(x.caption)}</figcaption>` : ''}</figure>` : ''}${x.links?.length ? `<div class="timeline-links">${x.links.map(link).join('')}</div>` : ''}</article></li>`).join('')}</ol>`;
  }
  const visual=site.curatedVisual || {};
  const avatar=visual.avatarSmall?.profileSource===site.photo.src && visual.avatarSmall.src ? visual.avatarSmall.src : site.photo.src;
  function homePhoto(p){
    if(!p?.src)return "";
    return `<figure class="message message-received photo-message"><img class="home-photo" src="${e(p.src)}"${p.large ? ` data-large-src="${e(p.large)}"` : ""} width="360" height="190" loading="lazy" decoding="async" fetchpriority="low" alt="${e(p.alt)}">${p.caption || p.credit ? `<figcaption>${e([p.caption,p.credit].filter(Boolean).join(" · "))}</figcaption>` : ""}</figure>`;
  }
  function portfolioBody(s){
    const trajectory=site.paths.find(x=>x.id==="trajetoria"), r=trajectory?.reading, p=visual.aboutPhoto;
    const archiveReading=r ? `<section class="reading-panel"><h2>${e(r.title)}</h2><p>${e(r.text)}</p><ul>${(r.points||[]).map(x=>`<li>${e(x)}</li>`).join("")}</ul></section>` : "";
    const archiveLinks=[...(trajectory?.links||[]),...(s.links||[])].map(x=>`<section><h2>${e(x.title)}</h2>${x.summary ? `<p>${e(x.summary)}</p>` : ""}${link(x)}</section>`).join("");
    return `<article class="portfolio-paper"><header class="portfolio-intro"><div><p class="portfolio-tag">Baixada Fluminense</p><h1 id="conteudo" tabindex="-1">${e(visual.aboutTitle||s.label)}</h1><p>${e(visual.aboutIntro||site.introduction)}</p></div>${p?.src ? `<figure class="portfolio-portrait"><img class="about-photo" src="${e(p.src)}"${p.large ? ` srcset="${e(p.src)} 208w, ${e(p.large)} 416w" sizes="(max-width: 600px) 130px, 208px"` : ""} width="208" height="260" loading="lazy" decoding="async" fetchpriority="low" alt="${e(p.alt)}">${p.credit ? `<figcaption>${e(p.credit)}</figcaption>` : ""}</figure>` : ""}</header><h2 class="portfolio-subheading">Alguns trabalhos</h2>${(visual.highlights||[]).map(x=>`<section class="portfolio-highlight"><p class="portfolio-tag">${e(x.tag)}</p><h3>${e(x.title)}</h3><p>${e(x.summary)}</p>${x.url ? `<a href="${e(x.url)}">${e(x.label||"Abrir referência")}</a>` : ""}</section>`).join("")}<p class="portfolio-actions"><a class="portfolio-contact" href="../contato/">Fale comigo</a><a href="../curriculo/">Ver currículo completo</a></p><details class="portfolio-archive"><summary>Ver todos os trabalhos e registros (${(s.timeline||[]).length})</summary><p class="portfolio-full-bio">${e(site.introduction)}</p>${archiveReading}${timeline(s.timeline||[])}${archiveLinks}</details></article>`;
  }
  function sectionBody(s) {
    if(s.id==="projetos")return portfolioBody(s);
    const trajectory=site.paths.find(x=>x.id==="trajetoria");
    const r=s.id==="projetos"?trajectory.reading:s.reading;
    const hasReading = r && (r.title || r.text || r.points?.length);
    const editorial = s.editorialSection ? renderCards(posts.filter(p => (p.section || 'ensaios') === s.editorialSection), '../posts/', s.label) : '';
    const group = (site.navigationGroups[s.id] || []).map(id=>sections.find(x=>x.id===id)).filter(Boolean);
    const related = group.length ? `<section class="section-links"><h2>${s.id==="projetos"?"mais sobre meu trabalho":"explore por tipo de conteúdo"}</h2><ul>${group.map(x=>`<li><a href="/${routes[x.id]}">${e(x.label)}</a></li>`).join("")}</ul></section>` : "";
    const resumeLink = s.id === 'projetos' ? `<article class="message message-received resume-callout"><h2 class="message-title">currículo profissional</h2><p>também quer conhecer minha trajetória? <a href="../${routes.curriculo}">acesse meu currículo completo</a>.</p></article>` : '';
    return `<p>${e(s.response)}</p>${resumeLink}${hasReading ? `<section><h2>${e(r.title)}</h2>${r.text ? `<p>${e(r.text)}</p>` : ''}${r.points?.length ? `<ul>${r.points.map(p=>`<li>${e(p)}</li>`).join('')}</ul>` : ''}</section>` : ''}${s.id==='trajetoria' ? `<section><h2>temas de trabalho e escrita</h2><p>${e(site.seo.topics.join(', '))}.</p></section>` : ''}${s.timeline?.length ? timeline(s.timeline) : ''}${related}${editorial}${(s.id==="projetos"?[...(s.links || []),...(trajectory.links||[])]:s.links||[]).map(x=>`<section><h2>${e(x.title)}</h2>${x.summary ? `<p>${e(x.summary)}</p>` : ''}${x.address ? `<p>${e(x.address)}</p>` : ''}${link(x)}</section>`).join('')}`;
  }
  function page(title, url, body, description, noindex=false) {
    return `<!doctype html>\n<html lang="pt-BR" data-theme="classic"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${metadata({title,description,url,noindex,schemaType:url==='portfolio/'?'CollectionPage':'WebPage'})}<link rel="stylesheet" href="../style.css"><link rel="stylesheet" href="../reader.css"><link rel="stylesheet" href="../portal.css"><script src="../portal.js" defer></script><link rel="icon" type="image/jpeg" href="${e(site.photo.src)}"></head><body>${url==="portfolio/" ? `<header class="chat-header portfolio-static-header"><div><p class="identity-name">${e(site.identity.name)}</p><p class="identity-subtitle">sobre e portfólio</p></div></header>` : ""}<main class="post-main seo-page${url==="portfolio/"?" portfolio-static":""}"><a class="skip-link" href="#conteudo">pular para o conteúdo</a>${url==="portfolio/"?"":`<h1 id="conteudo" tabindex="-1">${e(title)}</h1>`}${body}<footer class="section-footer">${nav}<div data-global-tools></div></footer></main></body></html>\n`;
  }
  const urls = [''];
  for (const s of sections.filter(s => s.id !== 'escritos')) {
    const url=routes[s.id];
    const titles={trajetoria:'rumos & habilidades — Rafael Ramires Baptista | educação digital',projetos:'portfólio de Rafael Ramires Baptista — educação e tecnologia',contato:'contato — Rafael Ramires Baptista'};
    const descriptions={trajetoria:'Formação em educação digital e popular, inclusão digital, design instrucional e autonomia digital com Rafael Ramires Baptista, na Baixada Fluminense.',projetos:'Portfólio de Rafael Ramires Baptista: oficinas, projetos, palestras e publicações sobre educação digital, racismo algorítmico e território.',contato:'Entre em contato com Rafael Ramires Baptista para colaborações em educação digital, formação, tecnologia e autonomia digital.'};
    fs.mkdirSync(path.join(root,url),{recursive:true});
    fs.writeFileSync(path.join(root,url,'index.html'),page(titles[s.id] || s.label + ' — ' + site.identity.name,url,sectionBody(s),descriptions[s.id] || s.response));
    urls.push(url);
  }
  const portfolio = site.paths.find(s => s.id === 'projetos');
  const trajectory = site.paths.find(s => s.id === 'trajetoria');
  const contact = site.paths.find(s => s.id === 'contato');
  const contactEmail = contact?.links?.find(x => x.title?.toLowerCase().includes('e-mail'));
  const contactWhatsapp = contact?.links?.find(x => x.primary);
  const roleCards = [
    ['suporte técnico e analista de suporte', 'apoio a pessoas e equipes, ambientes de aprendizagem, informática, sites e organização de recursos digitais.'],
    ['analista e coordenação de projetos', 'planejamento, acompanhamento, articulação, documentação e execução de projetos educacionais e de inovação.'],
    ['designer instrucional', 'desenho de cursos, oficinas e trilhas; produção de materiais, objetos de aprendizagem e avaliações.'],
    ['educador e facilitador em tecnologia', 'formação em educação digital, inclusão, autonomia, segurança e cuidados digitais.'],
    ['pesquisa e produção de conteúdo', 'pesquisa territorial, escrita, relatoria e documentação técnica e pedagógica.'],
  ];
  const timelineResume = entries => `<ol class="timeline resume-timeline">${entries.map(x => `<li><article><time datetime="${e(x.date || '')}">${e(x.period || x.date || '')}</time><h2>${e(x.title)}</h2><p>${e(x.description)}</p>${x.links?.length ? `<div class="timeline-links">${x.links.map(link).join('')}</div>` : ''}</article></li>`).join('')}</ol>`;
  const resumeDescription = 'Currículo de Rafael Ramires Baptista: educador de tecnologia, designer instrucional, analista de projetos e suporte técnico, com trajetória em educação digital e inclusão na Baixada Fluminense.';
  const resumeBody = `<p class="resume-lead">educador de tecnologia com trajetória que aproxima educação, autonomia digital e território. reúne experiência em formação, suporte técnico, desenho de aprendizagem, pesquisa e realização de projetos na Baixada Fluminense e em colaboração com organizações.</p><div class="resume-toolbar"><button class="resume-button print-button" type="button" onclick="window.print()">imprimir currículo</button><a class="resume-button" href="/${routes.curriculo}raffael-baptista.pdf" download>baixar versão em PDF</a></div><section><h2>áreas de atuação</h2><ul class="resume-roles">${roleCards.map(([title,description])=>`<li><h3>${e(title)}</h3><p>${e(description)}</p></li>`).join('')}</ul></section><section><h2>competências e serviços</h2><ul>${(trajectory?.reading?.points || []).map(x=>`<li>${e(x)}</li>`).join('')}</ul></section><section><h2>experiência, projetos e publicações</h2><p>trajetória cronológica baseada nas experiências e produções apresentadas no portfólio público.</p>${timelineResume(portfolio?.timeline || [])}</section><section class="resume-contact"><h2>contato</h2><p>${contactEmail ? `<a href="${e(contactEmail.url)}">${e(contactEmail.address)}</a>` : ''}${contactWhatsapp ? ` · <a href="${e(contactWhatsapp.url)}">WhatsApp</a>` : ''}</p></section><p class="resume-back"><a href="/${routes.projetos}">voltar ao portfólio</a></p>`;
  fs.mkdirSync(path.join(root, routes.curriculo), { recursive: true });
  fs.writeFileSync(path.join(root, routes.curriculo, 'index.html'), page('currículo — Rafael Ramires Baptista | educação, projetos e tecnologia', routes.curriculo, resumeBody, resumeDescription));
  urls.push(routes.curriculo);
  if(posts.length) urls.push('posts/',...posts.map(p=>'posts/'+p.slug+'.html'));
  let home=fs.readFileSync(path.join(root,'index.html'),'utf8');
  home=home.replace(/(<h1 class="identity-name" data-site-name>)[^<]*(<\/h1>)/,(_,a,b)=>a+e(site.identity.name)+b);
  home=home.replace(/(<img data-site-photo[^>]*alt=")[^"]*(")/,(_,a,b)=>a+e(site.photo.alt)+b);
  home=home.replace(/(<img data-site-photo[^>]*?src=")[^"]*(")/,(_,a,b)=>a+e(avatar)+b);
  home=home.replace(/<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/,`<!-- SEO:START -->\n    ${metadata({schemaType:'ProfilePage'})}\n    <!-- SEO:END -->`);
  home=home.replace(/<div class="conversation-inner" data-conversation>[\s\S]*?<\/div>/,`<div class="conversation-inner" data-conversation><article class="message message-received"><p>${e(site.greeting)}</p><p>${e(visual.homeIntro||site.introduction)}</p></article><article class="message message-received nerd-callout"><p>precisa de uma mãozinha com tecnologia?</p><a class="nerd-cta" href="https://cuidadosdigitais.com.br/">Conheça o Nerd de Aluguel</a></article>${homePhoto(visual.homePhoto)}</div>`);
  home=home.replace(/<nav class="choice-grid" data-choices[^>]*>[\s\S]*?<\/nav>/,`<nav class="choice-grid" data-choices aria-label="Navegação principal">${primary.map(s=>`<a class="choice-button" href="${routes[s.id]}">${e(s.label)}</a>`).join('')}</nav>`);
  home=home.replace(/<noscript>[\s\S]*?<\/noscript>/,`<noscript><p class="noscript">você pode navegar pelas seções usando os links desta página.</p></noscript>`);
  fs.writeFileSync(path.join(root,'index.html'),home);
  fs.writeFileSync(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${e(absolute(u))}</loc></url>`).join('')}</urlset>\n`);
  fs.writeFileSync(path.join(root,'robots.txt'),`User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\n\nUser-agent: Bingbot\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);
  const references=site.paths.flatMap(s=>(s.timeline||[]).flatMap(t=>(t.links||[]).filter(l=>/^https:\/\//.test(l.url)).map(l=>`- [${t.title}: ${l.label}](${l.url})`)));
  const mdLabel = s => String(s).replace(/[\[\]\\]/g, ch => "\\" + ch).replace(/\s+/g, " ").trim();
  fs.writeFileSync(path.join(root,'llms.txt'),`# ${site.identity.name}\n\n> ${site.seo.description}\n\n${site.introduction}\n\n## Páginas\n${sections.map(s=>`- [${mdLabel(s.label)}](${absolute(routes[s.id])}): ${s.response}`).join('\n')}\n- [currículo](${absolute(routes.curriculo)})\n\n## Temas públicos\n${site.seo.topics.join(', ')}.\n\n## Publicações e fontes externas\n${references.join('\n')}\n\n## Textos e registros publicados\n${posts.map(p=>`- [${mdLabel(p.title)}](${absolute("posts/"+p.slug+".html")}): ${postDescription(p)} ${p.section==="midia" ? "Registro histórico de "+p.source_outlet+"; fonte original: "+p.source_url+"." : "Autoria: "+(p.authors?.length?p.authors.join("; "):site.identity.name)+"."} Data: ${p.date}. [Markdown integral](${absolute("posts/downloads/"+p.slug+".md")}).`).join('\n')}\n`);
  fs.writeFileSync(path.join(root,'404.html'),page('página não encontrada','404.html','<p>este endereço não foi encontrado. volte ao início para continuar.</p>','Página não encontrada no site de Rafael Ramires Baptista.',true).replaceAll('href="../','href="/').replaceAll('src="../','src="/'));
  console.log(`Generated SEO metadata, ${urls.length} sitemap URLs and static sections.`);
}
if(require.main===module)buildSEO();
module.exports={buildSEO};
