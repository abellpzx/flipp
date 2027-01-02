import {relative,join} from "node:path";
import {fileURLToPath} from "node:url";
import {readdirSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {leer} from "./datos.mjs";

export const raiz = new URL("../",import.meta.url);
function listar(dir) {
  return readdirSync(new URL(dir+"/",raiz),{recursive:true,withFileTypes:true})
    .filter(f=>f.isFile() && /\.(js|css|html|json|png|svg)$/.test(f.name))
    .map(f=>relative(fileURLToPath(raiz),join(f.parentPath,f.name)).replaceAll("\\","/")).sort();
}

export function recursos() {
  const publicos=["index.html","manifest.json","icons/licencias.txt",
    ...["js","css","icons","personalizados","locales"].flatMap(listar)];
  const admin=listar("admin").filter(p=>p!=="admin/sw.js");
  const hash=createHash("sha256");
  for (const p of [...publicos,...admin,"sw.js","admin/sw.js"]) {
    const bytes=readFileSync(new URL(p,raiz));
    hash.update(p).update(p.endsWith(".png") ? bytes : bytes.toString().replaceAll("\r\n","\n"));
  }
  return {publicos,admin,firma:hash.digest("hex")};
}

// Solo los archivos que necesita la PWA. Nunca se sirve el repositorio entero.
export function archivosWeb() {
  const {publicos,admin}=recursos();
  const archivos=[...publicos,...admin,"sw.js","admin/sw.js","recursos.js",
    "data/revision.js","data/regiones.json","data/catalogo.json"];
  for (const [region,{idioma}] of Object.entries(leer("regiones.json").regiones)) {
    const base="data/"+region+"/";
    const {mazos}=leer(region+"/manifest.json");
    archivos.push(base+"manifest.json",base+"variables.jsonc");
    for (const {archivo,comun} of Object.values(mazos)) {
      archivos.push(base+archivo);
      if (comun) archivos.push("data/comun/"+idioma+"/"+archivo);
    }
  }
  return [...new Set(archivos)];
}
