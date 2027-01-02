import {validarTextos,validarPlantilla} from "./idiomas.mjs";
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
const aviso="// Generado por scripts/manifest.mjs. Edita los archivos de origen.\n";
const grupos=leer("grupos.json");
if (!regiones.regiones[regiones.predeterminada]?.publicada) throw Error("Falta región pública predeterminada");
const interfaces=new Set();
let firma=texto("catalogo.json")+texto("regiones.json");
for (const region of Object.keys(regiones.regiones)) {
  const ficha=regiones.regiones[region];
  if (Intl.getCanonicalLocales(region)[0]!==region || new Intl.Locale(region).language!==ficha.idioma ||
      !ficha.nombre || typeof ficha.publicada!=="boolean" || !/^[a-z]{2,3}-(?:[A-Z]{2}|[0-9]{3})$/.test(ficha.interfaz) ||
      !ficha.interfaz.startsWith(ficha.idioma+"-") ||
      !Array.isArray(ficha.avances??[]) || ficha.avances?.some(id=>!Object.hasOwn(grupos.packs.avances,id)))
    throw Error("Revisa la configuración regional de "+region);
  interfaces.add(ficha.interfaz);
  const archivo=region+"/manifest.json";
  const anterior=existsSync(ruta(archivo))?leer(archivo).mazos:{};
  const indice={region,variables:hash(texto(region+"/variables.jsonc")),mazos:{}};
  for (const [id,{grupo}] of catalogoRegional(catalogo,ficha)) {
    const archivo=grupo+"/"+id+".jsonc";
    const fuente=texto(region+"/"+archivo);
    const base="comun/"+ficha.idioma+"/"+archivo;
    const comun=existsSync(ruta(base))?hash(texto(base)):undefined;
    const sha256=hash(fuente), previo=anterior[id];
    if (!leerJSONC(fuente).nombre?.trim()) throw Error("Falta el nombre de "+archivo);
    const revision=previo?.sha256===sha256 && previo.comun===comun?previo.revision:(previo?.revision??0)+1;
    indice.mazos[id]={nombre:leerJSONC(fuente).nombre,archivo,revision,sha256,comun,cartas:0,humorAcido:false,picante:false};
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
  for (const [id,cat] of Object.entries(datos.categorias)) indice.mazos[id].comunes=cat.comunes;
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
let registro=aviso+"export const mercados = "+JSON.stringify(regiones,null,2)+";\n";
const paquetes=[];
for (const codigo of interfaces) {
  const partes=[];
  for (const modulo of ["interfaz","modos","minijuegos","resultados","mensajes","plantilla"]) {
    const nombre=modulo+paquetes.length;
    const rutaModulo="./"+codigo+"/"+modulo+".js";
    const contenido=await import("../locales/"+codigo+"/"+modulo+".js");
    const referencia=await import("../locales/es-ES/"+modulo+".js");
    for (const [k,v] of Object.entries(referencia)) {
      if (["avances","descripcion","ejemplos"].includes(k)) continue;
      validarTextos(v,contenido[k],codigo+"."+k);
    }
    if (modulo==="plantilla") validarPlantilla(texto("../index.html")+texto("../admin/index.html"),contenido.plantilla,codigo);
    if (modulo==="interfaz") {
      const claves=[...texto("../index.html").matchAll(/data-texto="([^"]+)"/g)].map(m=>m[1]);
      for (const clave of [...claves,"pruebas","preparando","errorRegion","conPlus"]) {
        if (!contenido.etiquetas?.[clave]?.trim()) throw Error("Falta "+clave+" en "+codigo);
      }
      if (typeof contenido.contarCartas!=="function") throw Error("Falta contarCartas en "+codigo);
      for (const ficha of Object.values(regiones.regiones)) {
        if (ficha.interfaz!==codigo) continue;
        for (const id of ficha.avances??[]) if (!contenido.avances?.[id]) throw Error("Falta avance "+id+" en "+codigo);
      }
    }
    registro+='import * as '+nombre+' from "' +rutaModulo+'";\n';
    partes.push("..."+nombre);
  }
  paquetes.push(JSON.stringify(codigo)+":{"+partes.join(",")+"}");
}
guardar("../locales/registro.js",registro+"export const paquetes = {"+paquetes.join(",")+"};\n");
guardar("../js/comun/catalogo.js",aviso+
  "export const fondos = "+JSON.stringify(fondos,null,2)+";\n"+
  "export const gruposMenu = "+JSON.stringify(gruposMenu,null,2)+";\n");
guardar("../recursos.js",aviso+"self.recursos = "+JSON.stringify(recursos(),null,2)+";\n");
