import {recursos} from "./recursos.mjs";
import {createHash} from "node:crypto";
import {existsSync,writeFileSync} from "node:fs";
import {leer,ruta,texto} from "./datos.mjs";

const comprobar=process.argv.includes("--comprobar");
const hash=s=>createHash("sha256").update(s).digest("hex");
function guardar(archivo,contenido) {
  if (existsSync(ruta(archivo)) && texto(archivo)===contenido) return;
  if (comprobar) throw new Error("Regenera "+archivo+" con node scripts/manifest.mjs");
  writeFileSync(ruta(archivo),contenido);
}
const catalogo=leer("catalogo.json"), regiones=leer("regiones.json");
let firma=texto("catalogo.json")+texto("regiones.json");
for (const region of Object.keys(regiones.regiones)) {
  const archivo=region+"/manifest.json";
  const anterior=existsSync(ruta(archivo))?leer(archivo).mazos:{};
  const indice={region,variables:hash(texto(region+"/variables.jsonc")),mazos:{}};
  for (const [id,{grupo}] of Object.entries(catalogo)) {
    const archivo=grupo+"/"+id+".jsonc";
    const fuente=texto(region+"/"+archivo);
    const sha256=hash(fuente), previo=anterior[id];
    const revision=previo?.sha256===sha256?previo.revision:(previo?.revision??0)+1;
    indice.mazos[id]={nombre:leerJSONC(fuente).nombre,archivo,revision,sha256,cartas:0,humorAcido:false,picante:false};
  }
  const listas=new Map();
  const datos=await cargarRegion(p=>p===archivo?indice:leer(p),region,(c,m)=>{
    const ficha=indice.mazos[c.categorias[0]];
    ficha.humorAcido ||= c.humor===3;
    ficha.picante ||= c.hot===1;
    for (const token of m.keys()) {
      const clave=token.slice(1,-1);
      if (!listas.has(clave)) listas.set(clave,new Set());
      listas.get(clave).add(ficha);
    }
  });
  for (const c of datos.cartas) indice.mazos[c.categorias[0]].cartas++;
  for (const [clave,fichas] of listas) for (const ficha of fichas) {
    ficha.humorAcido ||= Boolean(datos.variables[clave][3]?.length);
  }
  const contenido=JSON.stringify(indice,null,2)+"\n";
  guardar(archivo,contenido);
  firma+=contenido;
  console.log(region,datos.cartas.length,"cartas");
}
guardar("revision.js",'self.revisionDatos = "'+hash(firma)+'";\n');

// El editor también necesita los iconos fuera de una partida.
const grupos=leer("grupos.json");
const fondos={};
const ordenes=new Set();
for (const [id,{iconos,grupo,orden}] of Object.entries(catalogo)) {
  if (!Object.hasOwn(grupos,grupo) || !Array.isArray(iconos) || iconos.length!==2 ||
      !Number.isInteger(orden) || ordenes.has(orden)) throw Error("Revisa el catálogo de "+id);
  ordenes.add(orden);
  fondos[id]=iconos;
}
const gruposMenu=Object.entries(grupos).map(([clave,{avances={}}])=>{
  const posiciones=Object.entries(avances);
  for (const [id,{grupo,posicion}] of Object.entries(catalogo)) {
    if (grupo===clave) posiciones.push([id,posicion]);
  }
  posiciones.sort((a,b)=>a[1]-b[1]);
  if (posiciones.some(([,n],i)=>n!==i+1)) throw Error("Revisa el orden de "+clave);
  return [clave,posiciones.map(([id])=>id)];
});
const aviso="// Generado por scripts/manifest.mjs. Edita los archivos de origen.\n";
guardar("../js/comun/catalogo.js",aviso+
  "export const fondos = "+JSON.stringify(fondos,null,2)+";\n"+
  "export const gruposMenu = "+JSON.stringify(gruposMenu,null,2)+";\n");
guardar("../recursos.js",aviso+"self.recursos = "+JSON.stringify(recursos(),null,2)+";\n");
