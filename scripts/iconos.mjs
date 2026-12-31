import {execFileSync} from "node:child_process";
import {mkdtempDisposableSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

// Renderiza el mismo símbolo del menú con Edge o un Chromium indicado en BROWSER.
const navegador=process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
using temporal=mkdtempDisposableSync(join(tmpdir(),"flipp-iconos-"));
const dir=temporal.path;
const logo=readFileSync("index.html","utf8").match(/<symbol id="logoFlipp"[^>]*>([\s\S]*?)<\/symbol>/)[1];
const admin=readFileSync("admin/admin.css","utf8").match(/\.marca\s*\{([^}]+)\}/)[1];
const destinos=[];
for(const carpeta of ["icons","admin"]) {
  const estilo=carpeta==="admin"?admin:"";
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-6 -6 64 64" style="'+estilo+'"><rect x="-6" y="-6" width="64" height="64" fill="#211b30"/>'+logo+'</svg>';
  for(const lado of [180,192,512]) {
    const archivo=lado===180?"apple-touch-icon.png":"icon-"+lado+".png";
    destinos.push({archivo:join(carpeta,archivo),lado,src:"data:image/svg+xml,"+encodeURIComponent(svg)});
  }
}
const pagina=join(dir,"iconos.html");
writeFileSync(pagina,`<!doctype html><body><script>
Promise.all(${JSON.stringify(destinos)}.map(async ({lado,src})=>{
  const img=new Image();
  img.src=src;
  await img.decode();
  const c=document.createElement("canvas");
  c.width=c.height=lado;
  const ctx=c.getContext("2d");
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,0,0,lado,lado);
  return c.toDataURL().split(",")[1];
})).then(datos=>document.body.textContent=JSON.stringify(datos));
</script>`);
const html=execFileSync(navegador,["--headless=new","--disable-gpu","--no-first-run","--user-data-dir="+join(dir,"perfil"),
  "--dump-dom","--virtual-time-budget=5000",pathToFileURL(pagina).href],{encoding:"utf8",maxBuffer:8000000,timeout:30000});
const datos=JSON.parse(html.match(/<body>(\[.*\])<\/body>/)[1]);
for (const [i,{archivo,lado}] of destinos.entries()) {
  const png=Buffer.from(datos[i],"base64");
  if (png.readUInt32BE(16)!==lado || png.readUInt32BE(20)!==lado) throw Error(archivo);
  writeFileSync(archivo,png);
  console.log(archivo,lado);
}
