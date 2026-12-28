const state = {
  content: null,
  currentRoute: "home",
  publications: [],
};

function availablePaths() {
  return state.content.paths.filter((path) => !path.requiresPublications || state.publications.length > 0);
}

function primaryPaths() {return availablePaths().filter(p=>state.content.primaryNavigation.includes(p.id));}

const conversation = document.querySelector("[data-conversation]");
const choices = document.querySelector("[data-choices]");
const resetButtons = document.querySelectorAll("[data-reset]");
const themeButtons = document.querySelectorAll("[data-theme-toggle]");

function createMessage(text, type = "received", title = "") {
  const article = document.createElement("article");
  article.className = `message message-${type}`;
  if (title) {
    const heading = document.createElement("h2");
    heading.className = "message-title";
    heading.textContent = title;
    article.append(heading);
  }
  const paragraph = document.createElement("p");
  if (text) {
    paragraph.textContent = text;
    article.append(paragraph);
  }
  return article;
}

function createNerdMessage() {
  const article = createMessage("precisa de uma mãozinha com tecnologia?");
  article.classList.add("nerd-callout");
  const link = document.createElement("a");
  link.className = "nerd-cta"; link.href = "https://cuidadosdigitais.com.br/"; link.textContent = "Conheça o Nerd de Aluguel";
  article.append(link); return article;
}

function createResumeMessage() {
  const article = document.createElement("article");
  article.className = "message message-received resume-message";
  const paragraph = document.createElement("p");
  paragraph.append("também quer conhecer minha trajetória profissional? ");
  const link = document.createElement("a");
  link.href = "curriculo/";
  link.textContent = "acesse meu currículo completo";
  paragraph.append(link);
  article.append(paragraph);
  return article;
}
function createLinkMessage(item) {
  const article = document.createElement("article");
  article.className = "message message-received";
  const heading = document.createElement("h2");
  heading.className = "message-title";
  heading.textContent = item.title;
  const description = document.createElement("p");
  description.textContent = item.summary || "";
  if (item.address) {
    const address = document.createElement("address");
    const code = document.createElement("code");
    code.textContent = item.address;
    const copy = document.createElement("button");
    copy.className = "copy-button";
    copy.type = "button";
    copy.textContent = "copiar";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.address);
        copy.textContent = "copiado";
      } catch (error) {
        copy.textContent = "selecione para copiar";
        console.error("Falha ao copiar endereço:", error);
      }
    });
    address.append(code, copy);
    article.append(address);
  }
  const link = document.createElement("a");
  link.href = item.url;
  if (new URL(item.url, location.href).origin !== location.origin) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.textContent = item.label || "abrir conteúdo";
  article.append(heading);
  if (item.summary) article.append(description);
  article.append(link);
  if (item.date) {
    const meta = document.createElement("p");
    meta.className = "message-meta";
    meta.textContent = item.date;
    article.append(meta);
  }
  if (item.primary) article.classList.add("message-primary");
  return article;
}

function createReadingPanel(item) {
  const panel = document.createElement("section");
  panel.className = "reading-panel";
  panel.setAttribute("tabindex", "-1");
  const heading = document.createElement("h2");
  heading.textContent = item.title;
  const paragraph = document.createElement("p");
  paragraph.textContent = item.text || "";
  const list = document.createElement("ul");
  (item.points || []).forEach((point) => {
    const listItem = document.createElement("li");
    listItem.textContent = point;
    list.append(listItem);
  });
  const back = document.createElement("a");
  back.className = "back-link";
  back.href = "./";
  back.textContent = "voltar à conversa";
  back.addEventListener("click", (event) => {
    event.preventDefault();
    navigate("home", { focus: true });
  });
  panel.append(heading);
  if (item.text) panel.append(paragraph);
  if (list.childElementCount) panel.append(list);
  panel.append(back);
  return panel;
}

function createTimeline(entries) {
  const section = document.createElement("section");
  section.className = "reading-panel portfolio-panel";
  section.setAttribute("aria-label", "linha do tempo de trabalhos e projetos");
  const heading = document.createElement("h2");
  heading.textContent = "trabalhos e encontros pelo caminho";
  const list = document.createElement("ol");
  list.className = "timeline";
  let undatedHeadingAdded = false;
  entries.forEach((entry) => {
    if (!entry.date && !undatedHeadingAdded) {
      const divider = document.createElement("li");
      divider.className = "timeline-divider";
      const label = document.createElement("h3");
      label.textContent = "outros percursos";
      divider.append(label);
      list.append(divider);
      undatedHeadingAdded = true;
    }
    const item = document.createElement("li");
    const article = document.createElement("article");
    const date = document.createElement("time");
    date.dateTime = entry.date;
    date.textContent = entry.period || entry.date;
    const title = document.createElement("h3");
    title.textContent = entry.title;
    const description = document.createElement("p");
    description.textContent = entry.description;
    if (entry.date) article.append(date);
    article.append(title, description);
    const photos = entry.images?.length ? entry.images : entry.image ? [{ src: entry.image, alt: entry.image_alt }] : [];
    if (photos.length) {
      const figure = document.createElement("figure");
      const gallery = document.createElement("div");
      if (photos.length > 1) gallery.className = "timeline-collage";
      photos.forEach((photo) => {
        const image = document.createElement("img");
        image.src = photo.src;
        image.alt = photo.alt || "";
        image.loading = "lazy";
        image.decoding = "async";
        gallery.append(image);
      });
      figure.append(gallery);
      if (entry.caption) {
        const caption = document.createElement("figcaption");
        caption.textContent = entry.caption;
        figure.append(caption);
      }
      article.append(figure);
    }
    const links = document.createElement("div");
    links.className = "timeline-links";
    (entry.links || []).forEach((resource) => {
      const link = document.createElement("a");
      link.href = resource.url;
      link.textContent = resource.label;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      links.append(link);
    });
    if (links.childElementCount) article.append(links);
    item.append(article);
    list.append(item);
  });
  section.append(heading, list);
  return section;
}

function curatedPicture(photo, className, sizes, deferLarge=false) {
  const image = document.createElement("img");
  image.className = className;
  image.src = photo.src;
  image.alt = photo.alt || "";
  image.loading = "lazy";
  image.decoding = "async";
  image.fetchPriority = "low";
  if (className === "home-photo" || className === "editorial-photo") { image.width=360; image.height=className==="home-photo"?190:180; }
  else { image.width=208; image.height=260; }
  if (photo.large && !directMode) {
    const widths=className === "home-photo" || className === "editorial-photo" ? [360,720] : [208,416];
    image.srcset=photo.src+" "+widths[0]+"w, "+photo.large+" "+widths[1]+"w";
    image.sizes=sizes;
  }
  return image;
}
function createHomePhoto(photo) {
  const figure=document.createElement("figure");
  figure.className="message message-received photo-message";
  figure.append(curatedPicture(photo,"home-photo","(max-width: 600px) 360px, 620px"));
  if(photo.caption || photo.credit){
    const caption=document.createElement("figcaption");
    caption.textContent=[photo.caption,photo.credit].filter(Boolean).join(" · ");
    figure.append(caption);
  }
  return figure;
}
function createPortfolio(path) {
  const visual=state.content.curatedVisual || {};
  const trajectory=state.content.paths.find(p=>p.id==="trajetoria");
  const article=document.createElement("article");
  article.className="portfolio-paper";
  const top=document.createElement("header");
  top.className="portfolio-intro";
  const copy=document.createElement("div");
  const tag=document.createElement("p");tag.className="portfolio-tag";tag.textContent="Baixada Fluminense";
  const title=document.createElement("h2");title.textContent=visual.aboutTitle || path.label;
  const intro=document.createElement("p");intro.textContent=visual.aboutIntro || state.content.introduction;
  copy.append(tag,title,intro);
  top.append(copy);
  if(visual.aboutPhoto?.src){const fig=document.createElement("figure");fig.className="portfolio-portrait";fig.append(curatedPicture(visual.aboutPhoto,"about-photo","(max-width: 600px) 130px, 208px"));if(visual.aboutPhoto.credit){const credit=document.createElement("figcaption");credit.textContent=visual.aboutPhoto.credit;fig.append(credit);}top.append(fig);}
  article.append(top);
  const h=document.createElement("h3");h.className="portfolio-subheading";h.textContent="Alguns trabalhos";article.append(h);
  for(const item of visual.highlights || []){
    const section=document.createElement("section");section.className="portfolio-highlight";
    const tag=document.createElement("p");tag.className="portfolio-tag";tag.textContent=item.tag;
    const title=document.createElement("h4");title.textContent=item.title;
    const summary=document.createElement("p");summary.textContent=item.summary;
    section.append(tag,title,summary);
    if(item.url){const a=document.createElement("a");a.href=item.url;a.textContent=item.label || "Abrir referência";section.append(a);}
    article.append(section);
  }
  const actions=document.createElement("p");actions.className="portfolio-actions";
  const contact=document.createElement("a");contact.href="contato/";contact.className="portfolio-contact";contact.textContent="Fale comigo";
  const cv=document.createElement("a");cv.href="curriculo/";cv.textContent="Ver currículo completo";
  actions.append(contact,cv);article.append(actions);
  const archive=document.createElement("details");archive.className="portfolio-archive";
  const summary=document.createElement("summary");summary.textContent="Ver todos os trabalhos e registros ("+(path.timeline||[]).length+")";archive.append(summary);
  const fullBio=document.createElement("p");fullBio.className="portfolio-full-bio";fullBio.textContent=state.content.introduction;archive.append(fullBio);
  if(trajectory?.reading){const panel=createReadingPanel(trajectory.reading);panel.querySelector(".back-link")?.remove();archive.append(panel);}
  if(path.timeline?.length)archive.append(createTimeline(path.timeline));
  for(const link of [...(trajectory?.links||[]),...(path.links||[])])archive.append(createLinkMessage(link));
  article.append(archive);
  const back=document.createElement("a");back.className="back-link portfolio-back";back.href="./";back.textContent="voltar à conversa";
  back.addEventListener("click",event=>{event.preventDefault();navigate("home",{focus:true});});
  article.append(back);
  return article;
}
function renderHome() {
  conversation.dataset.editorialRoute="home";
  const welcome = createMessage(state.content.greeting);
  const introduction = document.createElement("p");
  introduction.textContent = state.content.curatedVisual?.homeIntro || state.content.introduction;
  welcome.append(introduction);
  conversation.replaceChildren(welcome, createNerdMessage());
  if(state.content.curatedVisual?.homePhoto?.src) conversation.append(createHomePhoto(state.content.curatedVisual.homePhoto));
  renderChoices();
  document.querySelector(".navigation-hint").textContent = "escolha um caminho para continuar.";
  updateCurrentNavigation("home");
}

function renderPath(path) {
  conversation.dataset.editorialRoute=path.id;
  if(path.id==="projetos") {
    conversation.replaceChildren(createPortfolio(path));
    renderChoices();
    document.querySelector(".navigation-hint").textContent="você pode mudar de assunto a qualquer momento.";
    updateCurrentNavigation(path.id);
    return;
  }
  conversation.replaceChildren(
    createMessage("", "sent", path.label),
    createMessage(path.response),
  );
  if(path.id==="ensaios" && state.content.curatedVisual?.essayPhoto?.src){
    const p=state.content.curatedVisual.essayPhoto,figure=document.createElement("figure");figure.className="section-photo";figure.append(curatedPicture(p,"editorial-photo","(max-width: 600px) 360px, 700px"));if(p.credit){const caption=document.createElement("figcaption");caption.textContent=p.credit;figure.append(caption);}conversation.append(figure);
  }
  if (path.reading && (path.reading.title || path.reading.text || path.reading.points?.length)) conversation.append(createReadingPanel(path.reading));
  if (path.timeline?.length) conversation.append(createTimeline(path.timeline));
  const group=state.content.navigationGroups[path.id] || [];
  if(group.length){
    const menu=createMessage(path.id==="projetos"?"mais sobre meu trabalho":"explore por tipo de conteúdo");
    const list=document.createElement("ul");
    for(const id of group){
      const item=availablePaths().find(p=>p.id===id);
      if(!item)continue;
      const li=document.createElement("li"), button=document.createElement("button");
      button.type="button";button.className="context-link";button.textContent=item.label;
      button.addEventListener("click",()=>navigate(id));
      li.append(button);list.append(li);
    }
    if(list.childElementCount)menu.append(list);
    conversation.append(menu);
  }
  if (path.editorialSection) {
    const matching = state.publications.filter(p => (p.section || "ensaios") === path.editorialSection);
    const info = createMessage(matching.length ? "escolha um texto para abrir no leitor." : "ainda não há textos desta seção publicados aqui.", "received");
    const list = document.createElement("ul");
    for (const post of matching) {
      const li = document.createElement("li"), link = document.createElement("a");
      link.href = "posts/" + encodeURIComponent(post.slug) + ".html"; link.textContent = post.title;
      li.append(link); list.append(li);
    }
    if (list.childElementCount) info.append(list);
    conversation.append(info);
  }
  if (path.links) path.links.forEach((item) => conversation.append(createLinkMessage(item)));
  renderChoices();
  document.querySelector(".navigation-hint").textContent = "você pode mudar de assunto a qualquer momento.";
  updateCurrentNavigation(path.id);

}

function renderChoices(){
  choices.replaceChildren();
  for(const path of primaryPaths()){
    const button=document.createElement("button");
    button.className="choice-button";button.type="button";
    button.dataset.nav=path.id;button.textContent=path.label;
    button.addEventListener("click",()=>navigate(path.id,{focus:true}));
    choices.append(button);
  }
}

function updateCurrentNavigation(id) {
  state.currentRoute = id;
  document.querySelectorAll("[data-site-subtitle]").forEach(element=>{element.textContent=id==="projetos"?"sobre e portfólio":state.content.identity.subtitle;});
  const parent=id==="trajetoria" ? "projetos" : Object.keys(state.content.navigationGroups).find(key=>state.content.navigationGroups[key].includes(id));
  const current=parent || id;
  const home=document.querySelector('[data-nav="home"]');
  if(home)home.hidden=id==="home";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function routeFromLocation() {
  const route = window.location.hash.slice(1);
  return availablePaths().some((path) => path.id === route) ? route : "home";
}

function navigate(id, { focus = false, updateUrl = true } = {}) {
  const path = availablePaths().find((item) => item.id === id);
  if (path) renderPath(path);
  else renderHome();
  if (updateUrl) {
    const url = !path ? `${window.location.pathname}${window.location.search}` : `#${id}`;
    window.history.pushState({ route: id }, "", url);
  }
  document.querySelector("#conversa").scrollIntoView({ block: "start" });
  if (focus) (document.querySelector('[data-choices] [aria-current="page"]') || document.querySelector("[data-choices] button"))?.focus({preventScroll:true});
}

function resetConversation(event) {
  event?.preventDefault();
  navigate("home", { focus: true });
}

function cycleTheme() {
  const root = document.documentElement;
  const themes = ["classic", "night", "olive"];
  const next = themes[(themes.indexOf(root.dataset.theme || "classic") + 1) % themes.length];
  root.dataset.theme = next;
  try { localStorage.setItem("tecnorganico.portal.theme",next); } catch {}
  themeButtons.forEach((button) => {
    button.textContent = next === "classic" ? "tema" : next === "night" ? "tema escuro" : "tema oliva";
    button.setAttribute("aria-label", `Tema atual: ${next}. Mudar tema visual`);
  });
}

async function start() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const [response, manifest] = await Promise.all([fetch("content/site.json", {signal: controller.signal}), fetch("posts/manifest.json", {signal: controller.signal})]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!manifest.ok) throw new Error(`Manifesto de publicações: HTTP ${manifest.status}`);
    [state.content, state.publications] = await Promise.all([response.json(), manifest.json()]);
    document.querySelectorAll("[data-site-name]").forEach((element) => {
      element.textContent = state.content.identity.name;
    });
    document.querySelectorAll("[data-site-signature]").forEach((element) => {
      element.textContent = state.content.identity.signature;
    });
    document.querySelectorAll("[data-site-subtitle]").forEach((element) => {
      element.textContent = state.content.identity.subtitle;
    });
    document.querySelectorAll("[data-site-photo]").forEach((element) => {
      // Keep the compact build-time avatar; change it only for another profile photo.
      const thumb=state.content.curatedVisual?.avatarSmall;
      const expected=state.content.photo.src;
      const src=thumb?.profileSource===expected && thumb.src ? thumb.src : expected;
      if(element.getAttribute("src")!==src)element.src=src;
      element.alt = state.content.photo.alt;
    });
    renderHome();
    const initialRoute = routeFromLocation();
    if (initialRoute !== "home") navigate(initialRoute, { updateUrl: false });
    return true;
  } catch (error) {
    // The pre-rendered home and direct links still work if the network fails.
    state.content = null;
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

resetButtons.forEach((button) => button.addEventListener("click", resetConversation));
themeButtons.forEach((button) => button.addEventListener("click", cycleTheme));
// Keep the initial page static and complete. Only activate the conversation when
// it is actually requested; a data-saving connection follows the static pages.
const directRoutes = {
  trajetoria: "rumos-e-habilidades/", projetos: "portfolio/", pesquisas: "pesquisas/",
  ensaios: "ensaios/", academicas: "publicacoes-academicas/", ensino: "ensino/",
  caderno: "caderno-de-pesquisa/", midia: "na-midia/", escritos: "posts/", contato: "contato/",
};
const directMode = navigator.connection?.saveData === true ||
  ["slow-2g", "2g"].includes(navigator.connection?.effectiveType);
if(!directMode)document.querySelectorAll("img[data-large-src]").forEach(image=>{
  if(!image.dataset.largeSrc)return;
  image.srcset=image.getAttribute("src")+" 360w, "+image.dataset.largeSrc+" 720w";
  image.sizes="(max-width: 600px) 360px, 620px";
});
let loading;
function ensureConversation() {
  if (state.content) return Promise.resolve(true);
  if (!loading) loading = start().finally(() => { loading = null; });
  return loading;
}
async function openInitial(id, fallback) {
  if (!await ensureConversation()) { location.assign(fallback); return; }
  navigate(id, { focus: true });
}
if (!directMode && choices) {
  for (const anchor of choices.querySelectorAll("a.choice-button")) {
    const id = Object.keys(directRoutes).find(key =>
      new URL(directRoutes[key], location.href).pathname === new URL(anchor.href).pathname);
    if (!id) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = anchor.className;
    button.dataset.nav = id;
    button.textContent = anchor.textContent;
    button.addEventListener("click", () => openInitial(id, anchor.href));
    anchor.replaceWith(button);
  }
}
async function handleLocation() {
  const id = location.hash.slice(1);
  if (!Object.prototype.hasOwnProperty.call(directRoutes, id) && !state.content) return;
  if (directMode && Object.prototype.hasOwnProperty.call(directRoutes, id)) {
    location.replace(directRoutes[id]); return;
  }
  if (!await ensureConversation()) {
    if (Object.prototype.hasOwnProperty.call(directRoutes, id)) location.replace(directRoutes[id]);
    return;
  }
  navigate(routeFromLocation(), { updateUrl: false, focus: true });
}
window.addEventListener("popstate", handleLocation);
window.addEventListener("hashchange", handleLocation);
if (location.hash) handleLocation();
