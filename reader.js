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
    const span=Math.max(1,article.offsetHeight-innerHeight);
    return Math.round(Math.min(100,Math.max(0,(-rect.top)/span*100)));
  }
  function update() {
    const pct=measure();
    progress.value=pct;val.textContent=pct+"%";
    if (pct>0) save(positionKey,{pct});
  }
  resume.addEventListener("click",()=> {
    const top=article.getBoundingClientRect().top+scrollY;
    scrollTo({top:top+Math.max(0,article.offsetHeight-innerHeight)*prior.pct/100,behavior:"instant"});
    resume.hidden=true;
  });
  let scheduled=false;
  addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{update();scheduled=false;});}},{passive:true});
  addEventListener("resize",()=>{progress.value=measure();val.textContent=progress.value+"%";});
})();
