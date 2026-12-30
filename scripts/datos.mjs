import {readFileSync} from "node:fs";
import "../js/motor/mazo.js";

export const ruta=archivo=>new URL("../data/"+archivo,import.meta.url);
export const texto=archivo=>readFileSync(ruta(archivo),"utf8").replaceAll("\r\n","\n");
export const leer=archivo=>leerJSONC(texto(archivo));
export const fuenteRegional=async region=>JSON.stringify(await cargarRegion(leer,region));
