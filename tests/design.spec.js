const {test,expect}=require("@playwright/test");
test("editorial routes share accessible tokens and concise headings",async({page})=>{
  for(const route of ["pesquisas/","ensino/","na-midia/","contato/","posts/"]){
    await page.goto("/"+route);
    await expect(page.locator(".chat-header .identity-name")).toHaveText("Rafael Ramires Baptista");
    await expect(page.locator(".editorial-paper h1")).toHaveCount(1);
    await expect(page.locator(".editorial-paper h1")).not.toContainText("Rafael Ramires Baptista");
    await expect(page.locator(".editorial-paper h1")).toHaveCSS("font-family",/Georgia/);
    await expect(page.locator("[data-global-tools]")).toHaveCount(1);
  }
  await page.goto("/ensaios/");
  await expect(page.locator(".section-photo img")).toHaveAttribute("alt","Rafael de perfil, olhando para o céu, com montanhas ao fundo.");
});
test("semantic palette pairs meet WCAG contrast targets",()=>{
  const rgb=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+.055)/1.055)**2.4);
  const luminance=h=>rgb(h).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  for(const [a,b] of [["#25362c","#fffdf8"],["#46594b","#fffdf8"],["#173c31","#fffdf8"],["#fffdf8","#1e6b58"],["#e1a154","#173c31"],["#9c4f26","#fffdf8"],["#637565","#fffdf8"]])expect(ratio(a,b)).toBeGreaterThanOrEqual(4.5);
});
