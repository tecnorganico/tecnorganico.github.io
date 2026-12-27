const {test,expect}=require("@playwright/test");

test("initial home uses native fonts and no editorial data until requested",async({page,baseURL})=>{
  const requests=[],res=[];
  page.on("request",r=>requests.push(new URL(r.url()).pathname));
  page.on("response",r=>{if(r.url().startsWith(baseURL))res.push(r);});
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-site-photo]")).toHaveAttribute("src",/raffael-baptista-avatar\.jpg$/);
  expect(requests).not.toContain("/content/site.json");
  expect(requests).not.toContain("/posts/manifest.json");
  expect(requests.some(p=>/\.(?:ttf|woff2?)$/.test(p))).toBe(false);
  const sizes=await Promise.all(res.map(async r=>(await r.body()).length));
  expect(sizes.reduce((a,b)=>a+b,0)).toBeLessThan(100*1024);
  await page.getByRole("button",{name:"textos e pesquisas"}).click();
  await expect(page.locator('[data-nav="pesquisas"]')).toHaveAttribute("aria-current","page");
  expect(requests).toContain("/content/site.json");
  expect(requests).toContain("/posts/manifest.json");
});

test("data saver follows static paths without fetching editorial JSON",async({page})=>{
  const requests=[];
  page.on("request",r=>requests.push(new URL(r.url()).pathname));
  await page.addInitScript(()=>Object.defineProperty(navigator,"connection",{configurable:true,value:{saveData:true,effectiveType:"2g"}}));
  await page.goto("/");
  await page.getByRole("link",{name:"textos e pesquisas",exact:true}).click();
  await expect(page).toHaveURL(/\/pesquisas\/$/);
  await expect(page.getByRole("heading",{level:1})).toBeVisible();
  expect(requests).not.toContain("/content/site.json");
  expect(requests).not.toContain("/posts/manifest.json");
});

test("failed editorial request falls back to the direct static path",async({page})=>{
  await page.route("**/content/site.json",route=>route.abort());
  await page.goto("/");
  await page.getByRole("button",{name:"fale comigo",exact:true}).click();
  await expect(page).toHaveURL(/\/contato\/$/);
  await expect(page.getByRole("heading",{level:1})).toBeVisible();
});

test("home stays usable at 320px with user-defined WCAG text spacing",async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.goto("/");
  await page.addStyleTag({content:"* { line-height:1.5 !important; letter-spacing:.12em !important; word-spacing:.16em !important; } p { margin-block-end:2em !important; }"});
  const nav=page.locator("[data-choices]");
  await expect(nav.locator(".choice-button")).toHaveCount(5);
  for(const item of await nav.locator(".choice-button").all()){
    await expect(item).toBeVisible();
    expect(await item.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  }
  expect(await page.locator("body").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.getByRole("button",{name:"fale comigo",exact:true}).click();
  await expect(page.locator('[data-nav="contato"]')).toHaveAttribute("aria-current","page");
});
