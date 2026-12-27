(() => {
  const root = document.body;
  const article = document.querySelector("[data-reader-article]");
  const panel = document.querySelector(".reader-settings");
  if (!article || !panel) return;
  const key = "tecnorganico.reader.v1";
  const positionKey = key + ".position." + article.dataset.slug;
  const defaults = {size: 100, font:"sans", theme:"light", spacing:"regular", width:"normal", closed:false};
  const allowed = {font:["sans","serif","hyperlegible","dyslexic"],theme:["light","sepia","dark","contrast"],spacing:["regular","wide","wider"],width:["normal","narrow","wide"]};
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k,v) => { try { localStorage.setItem(k,JSON.stringify(v)); } catch {} };
  let prefs = {...defaults};
  const cached = read(key);
  if (cached && typeof cached === "object") {
    for (const [k, values] of Object.entries(allowed)) if (values.includes(cached[k])) prefs[k]=cached[k];
    if (Number.isFinite(cached.size)) prefs.size=Math.max(100, Math.min(200, cached.size));
    prefs.closed=cached.closed === true;
  }
  const size = document.querySelector("#reader-size");
  const closed = document.querySelector("[data-remember-closed]");
  function apply() {
    root.style.setProperty("--reader-size",prefs.size+"%");
    for (const k of Object.keys(allowed)) {
      root.dataset["reader"+k[0].toUpperCase()+k.slice(1)] = prefs[k];
      document.querySelector('[data-setting="'+k+'"]').value=prefs[k];
    }
    size.value=prefs.size+"%"; closed.checked=prefs.closed;
    document.querySelector('[data-size="-10"]').disabled=prefs.size<=100;
    document.querySelector('[data-size="10"]').disabled=prefs.size>=200;
  }
  apply();
  panel.open=!prefs.closed;
  for (const b of document.querySelectorAll("[data-size]")) b.addEventListener("click",()=> {
    prefs.size=Math.max(100, Math.min(200,prefs.size+Number(b.dataset.size)));
    apply();save(key,prefs);
  });
  for (const s of document.querySelectorAll("[data-setting]")) s.addEventListener("change",()=> {
    prefs[s.dataset.setting]=s.value; apply();save(key,prefs);
  });
  closed.addEventListener("change",()=>{prefs.closed=closed.checked;save(key,prefs);});
  const focus=document.querySelector("[data-focus]");
  focus.addEventListener("click",()=> {
    const active=root.dataset.readerFocus!=="true";
    root.dataset.readerFocus=String(active);focus.setAttribute("aria-pressed",String(active));focus.textContent=active?"Sair do modo foco":"Modo foco";
  });
  document.querySelector("[data-reset-reader]").addEventListener("click",()=> {
    prefs={...defaults};apply();save(key,prefs);panel.open=true;root.dataset.readerFocus="false";focus.setAttribute("aria-pressed","false");focus.textContent="Modo foco";
  });
  const progress=document.querySelector("#reader-progress");
  const val=document.querySelector("[data-progress-value]");
  const resume=document.querySelector("[data-resume]");
  const prior=read(positionKey);
  if (!location.hash && prior && Number.isFinite(prior.pct) && prior.pct>5 && prior.pct<99) resume.hidden=false;
  function measure() {
    const rect=article.getBoundingClientRect();
    const span=article.offsetHeight-innerHeight;
    if(span<=0)return rect.bottom<=innerHeight?100:0;
    return Math.round(Math.min(100,Math.max(0,(-rect.top)/span*100)));
  }
  const headings=[...article.querySelectorAll(".post-body :is(h2,h3,h4,h5,h6)[id]")];
  function currentHeading(){return headings.filter(h=>h.getBoundingClientRect().top<=80).at(-1);}
  function update() {
    const pct=measure();
    progress.value=pct;val.textContent=pct+"%";
    if (pct>0) save(positionKey,{pct,heading:currentHeading()?.id || null});
  }
  resume.addEventListener("click",()=> {
    const heading=prior.heading && document.getElementById(prior.heading);
    if(heading){heading.scrollIntoView({block:"start",behavior:"instant"});resume.hidden=true;return;}
    const top=article.getBoundingClientRect().top+scrollY;
    scrollTo({top:top+Math.max(0,article.offsetHeight-innerHeight)*prior.pct/100,behavior:"instant"});
    resume.hidden=true;
  });
  let scheduled=false;
  addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{update();scheduled=false;});}},{passive:true});
  addEventListener("resize",()=>{progress.value=measure();val.textContent=progress.value+"%";});
  progress.value=measure();val.textContent=progress.value+"%";
  const note=document.querySelector("[data-reader-note]"), list=document.querySelector("[data-bookmarks]"), status=document.querySelector("[data-note-status]");
  if(!note || !list || !status)return;
  const notesKey=key+".notes."+article.dataset.slug;
  const previous=read(notesKey)||{};
  let savedNote=typeof previous.note==="string"?previous.note.slice(0,10000):"";
  let bookmarks=Array.isArray(previous.bookmarks)?previous.bookmarks.filter(b=>b && typeof b.label==="string" && Number.isFinite(b.pct)).slice(0,100):[];
  note.value=savedNote;
  const persist=()=>{
    try {localStorage.setItem(notesKey,JSON.stringify({note:savedNote,bookmarks}));status.textContent="Salvo neste dispositivo.";}
    catch{status.textContent="Armazenamento indisponível. Exporte antes de sair.";}
  };
  const goTo=b=>{
    const h=b.heading && document.getElementById(b.heading);
    if(h)h.scrollIntoView({block:"start"});
    else scrollTo({top:article.getBoundingClientRect().top+scrollY+Math.max(0,article.offsetHeight-innerHeight)*b.pct/100});
  };
  function renderBookmarks(){
    list.replaceChildren();
    bookmarks.forEach((b,i)=>{
      const li=document.createElement("li"),open=document.createElement("button"),remove=document.createElement("button");
      open.type=remove.type="button";open.textContent=b.label;remove.textContent="Excluir";
      remove.setAttribute("aria-label","Excluir marcador: "+b.label);
      open.addEventListener("click",()=>goTo(b));remove.addEventListener("click",()=>{bookmarks.splice(i,1);persist();renderBookmarks();list.querySelector("button")?.focus();});
      li.append(open,remove);list.append(li);
    });
  }
  renderBookmarks();
  document.querySelector("[data-save-note]").addEventListener("click",()=>{savedNote=note.value;persist();});
  document.querySelector("[data-add-bookmark]").addEventListener("click",()=>{
    const h=currentHeading(),pct=measure();const label=h?.textContent?.trim() || "Posição "+pct+"%";
    if(!bookmarks.some(b=>b.heading===(h?.id||null)&&Math.abs(b.pct-pct)<2)){
      if(bookmarks.length>=100){status.textContent="Limite de 100 marcadores.";return;}
      bookmarks.push({label,heading:h?.id||null,pct});
    }
    persist();renderBookmarks();
  });
  document.querySelector("[data-export-notes]").addEventListener("click",()=>{
    const title=article.querySelector("h1").textContent;
    const lines=["# Anotações: "+title,"","Fonte: "+location.origin+location.pathname,"","## Nota","",note.value,"","## Marcadores","",...bookmarks.map(b=>"- "+b.label+" ("+b.pct+"%)"+(b.heading?" — "+location.origin+location.pathname+"#"+b.heading:""))];
    const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/markdown;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=article.dataset.slug+"-anotacoes.md";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
})();
