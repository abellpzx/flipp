// node scripts/crear-region.mjs es-CO "Español (Colombia)" es-ES casino arcade
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { leer, ruta } from "./datos.mjs";

const [codigo,nombre,origen,...extensiones]=process.argv.slice(2);
const registro=leer("regiones.json");
if (!nombre?.trim() || !Object.hasOwn(registro.regiones,origen) ||
    !/^[a-z]{2,3}-(?:[A-Z]{2}|[0-9]{3})$/.test(codigo) || Intl.getCanonicalLocales(codigo)[0]!==codigo)
  throw Error('Usa node scripts/crear-region.mjs es-CO "Español (Colombia)" es-ES casino arcade');
if (Object.hasOwn(registro.regiones,codigo) || existsSync(ruta(codigo))) throw Error("La región ya existe");
const idioma=new Intl.Locale(codigo).language;
const plantilla=registro.regiones[origen];
const interfaz=idioma===plantilla.idioma ? plantilla.interfaz : codigo;
const ficha={nombre,idioma,interfaz,publicada:false,extensiones,avances:[]};
const archivos=["variables.jsonc"];
for (const [id,{grupo}] of catalogoRegional(leer("catalogo.json"),ficha))
  archivos.push(grupo+"/"+id+".jsonc");
for (const p of archivos) if (!existsSync(ruta(origen+"/"+p))) throw Error("Falta "+origen+"/"+p);
for (const p of archivos) {
  const destino=ruta(codigo+"/"+p);
  mkdirSync(new URL(".",destino),{recursive:true});
  copyFileSync(ruta(origen+"/"+p),destino);
}
registro.regiones[codigo]=ficha;
writeFileSync(ruta("regiones.json"),JSON.stringify(registro,null,2)+"\n");
console.log("Borrador de "+codigo+" creado. Adapta data/"+codigo+" y revisa locales/"+interfaz+" antes de generar los índices.");
