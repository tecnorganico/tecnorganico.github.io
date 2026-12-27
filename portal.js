(() => {
  const root = document.documentElement;
  const prefKey = "tecnorganico.portal.v1";
  const safeRead = key => {try{return JSON.parse(localStorage.getItem(key)) || {}}catch{return {}}};
  const safeSave = (k,v) => {try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
  const prefs = safeRead(prefKey);
  prefs.size = [100,110,120,130,140,150,160,170,180,190,200].includes(prefs.size) ? prefs.size : 100;
  prefs.font = ["default","serif","hyperlegible","dyslexic"].includes(prefs.font) ? prefs.font : "default";
  prefs.motion = prefs.motion === true;
  let theme = "classic";
  try {const t=localStorage.getItem("tecnorganico.portal.theme"); if(["classic","night","olive","contrast"].includes(t))theme=t;}catch{}
  const controls = document.querySelector("[data-global-tools]");
  const apply=()=>{
    root.dataset.theme=theme;
    if (!document.body.classList.contains("reader-page")) {
      root.style.fontSize=prefs.size+"%";
      root.dataset.portalFont=prefs.font;
    }
    root.dataset.reduceMotion=String(prefs.motion);
    if(controls){
      controls.querySelector("output").value=prefs.size+"%";
      controls.querySelector("[data-global-font]").value=prefs.font;
      controls.querySelector("[data-global-motion]").checked=prefs.motion;
      controls.querySelector("[data-global-theme]").value=theme;
      controls.querySelector("[data-global-size='-10']").disabled=prefs.size<=100;
      controls.querySelector("[data-global-size='10']").disabled=prefs.size>=200;
    }
  };
  if(controls) {
    controls.innerHTML='<details class="global-settings"><summary>Acessibilidade do site</summary><div class="global-controls"><div class="reader-size"><button type="button" data-global-size="-10" aria-label="Diminuir texto do site">A−</button><output aria-live="polite">100%</output><button type="button" data-global-size="10" aria-label="Aumentar texto do site">A+</button></div><label>Fonte do site <select data-global-font><option value="default">Padrão</option><option value="serif">Serifa</option><option value="hyperlegible">Atkinson Hyperlegible</option><option value="dyslexic">OpenDyslexic</option></select></label><label>Tema do site <select data-global-theme><option value="classic">Claro</option><option value="night">Escuro</option><option value="olive">Oliva</option><option value="contrast">Alto contraste</option></select></label><label><input type="checkbox" data-global-motion> Reduzir movimentos</label><button type="button" data-global-reset>Restaurar</button></div></details>';
    controls.querySelectorAll("[data-global-size]").forEach(b=>b.addEventListener("click",()=>{prefs.size=Math.max(100,Math.min(200,prefs.size+Number(b.dataset.globalSize)));apply();safeSave(prefKey,prefs);}));
    controls.querySelector("[data-global-font]").addEventListener("change", e=>{prefs.font=e.target.value;apply();safeSave(prefKey,prefs);});
    controls.querySelector("[data-global-motion]").addEventListener("change", e=>{prefs.motion=e.target.checked;apply();safeSave(prefKey,prefs);});
    controls.querySelector("[data-global-theme]").addEventListener("change", e=>{theme=e.target.value;apply();try{localStorage.setItem("tecnorganico.portal.theme",theme)}catch{}});
    controls.querySelector("[data-global-reset]").addEventListener("click",()=>{prefs.size=100;prefs.font="default";prefs.motion=false;theme="classic";apply();safeSave(prefKey,prefs);try{localStorage.removeItem("tecnorganico.portal.theme")}catch{}});
    new MutationObserver(()=>{if(root.dataset.theme!==theme){theme=root.dataset.theme;controls.querySelector("[data-global-theme]").value=theme;}}).observe(root,{attributes:true,attributeFilter:["data-theme"]});
  }
  apply();
  const normalized=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
  document.querySelectorAll(".editorial-list").forEach(section=>{
    const input=section.querySelector("[data-post-search]"), cards=[...section.querySelectorAll("[data-post]")],empty=section.querySelector("[data-empty-posts]"),count=section.querySelector("[data-search-count]");
    if(!input)return;
    input.addEventListener("input",()=>{
      const tokens=normalized(input.value.trim()).split(/\s+/).filter(Boolean);
      let visible=0;
      for(const card of cards){const match=tokens.every(word=>normalized(card.dataset.search).includes(word));card.hidden=!match;if(match)visible++;}
      empty.hidden=visible>0;count.textContent=tokens.length?visible+" resultado(s)":"";
    });
  });
  document.querySelectorAll("[data-copy-citation]").forEach(button=>{
    const section=button.closest(".article-citation"), reference=section.querySelector("[data-citation]"), status=section.querySelector("[data-citation-status]");
    const date=new Date().toLocaleDateString("pt-BR",{day:"numeric",month:"short",year:"numeric",timeZone:"America/Sao_Paulo"});
    reference.textContent=reference.textContent.replace("[data da consulta]",date);
    button.hidden=false;
    button.addEventListener("click",async()=>{
      try {await navigator.clipboard.writeText(reference.textContent);status.textContent="Referência copiada.";}
      catch {const range=document.createRange();range.selectNodeContents(reference);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);status.textContent="Referência selecionada. Use a opção de copiar do navegador.";}
    });
  });
  document.querySelectorAll("[data-load-media]").forEach(button=>button.addEventListener("click",()=>{
    const target=button.parentElement.querySelector("[data-media-target]");
    if(target.childElementCount)return;
    const {kind,src,title,captions}=button.dataset;
    let media;
    if(kind==="youtube"){
      const u=new URL(src),id=u.hostname==="youtu.be"?u.pathname.slice(1):u.searchParams.get("v");
      if(!/^[A-Za-z0-9_-]{11}$/.test(id||""))return;
      media=document.createElement("iframe");media.src="https://www.youtube-nocookie.com/embed/"+id;
      media.title=title;media.referrerPolicy="no-referrer";media.allowFullscreen=true;media.loading="lazy";
    }else{
      media=document.createElement(kind==="audio"?"audio":"video");media.controls=true;media.preload="none";media.src=src;media.setAttribute("aria-label",title);
      if(captions){const track=document.createElement("track");track.kind="captions";track.src=captions;track.srclang="pt-BR";track.label="Português";media.append(track);}
    }
    target.append(media);button.disabled=true;button.textContent="Mídia carregada";
  }));
})();
