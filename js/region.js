import { claveLocal, esAdmin } from "./entorno.js";
import { mercados } from "../locales/registro.js";

export const claveRegion=claveLocal("flipp_region_v1");
export function elegirRegion(registro,admin,manual,idiomas) {
  const opciones=Object.keys(registro.regiones).filter(k=>admin || registro.regiones[k].publicada);
  if (opciones.includes(manual)) return manual;
  for (const idioma of idiomas) {
    let local;
    try { local=new Intl.Locale(idioma); } catch { continue; }
    if (opciones.includes(local.baseName)) return local.baseName;
    const misma=opciones.find(k=>registro.regiones[k].idioma===local.language);
    if (misma) return misma;
  }
  return registro.predeterminada;
}

let manual;
try { manual=localStorage.getItem(claveRegion); } catch {}
export const region=elegirRegion(mercados,esAdmin,manual,globalThis.document ? globalThis.navigator?.languages??[] : []);
export const mercado=mercados.regiones[region];
export const claveRegional=(clave,codigo=region)=>codigo==="es-ES"?clave:clave+"_"+codigo;

export async function leerDatos(archivo) {
  const respuesta=await fetch(new URL("../data/"+archivo,import.meta.url),{cache:"no-cache"});
  if (!respuesta.ok) throw Error("No se pudo leer "+archivo);
  return leerJSONC(await respuesta.text());
}
