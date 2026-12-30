import {execFileSync} from "node:child_process";
import {copyFileSync,existsSync,lstatSync,mkdirSync,readdirSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {archivosWeb,raiz} from "./recursos.mjs";

const ejecutar=(...args)=>execFileSync(process.execPath,args,{cwd:raiz,stdio:"inherit"});
ejecutar("scripts/manifest.mjs");
ejecutar("scripts/validar.mjs");
if (process.argv.includes("--release")) {
  ejecutar("scripts/manifest.mjs","--comprobar");
  ejecutar("--test","tests/*.test.mjs");
}
const archivos=new Set(archivosWeb());
const destino=fileURLToPath(new URL("Flipp-publicar/",raiz));
// No borrar ni mezclar una publicación antigua con el paquete actual.
if (existsSync(destino)) {
  if (lstatSync(destino).isSymbolicLink()) throw Error("El destino debe ser una carpeta local.");
  for (const nombre of readdirSync(destino,{recursive:true})) {
    const info=lstatSync(join(destino,nombre));
    if (info.isSymbolicLink() || (!info.isDirectory() && !archivos.has(nombre.replaceAll("\\","/"))))
      throw Error("Aparta la carpeta Flipp-publicar anterior. Contiene un archivo ajeno: "+nombre);
  }
}
for (const nombre of archivos) {
  const salida=join(destino,nombre);
  mkdirSync(dirname(salida),{recursive:true});
  copyFileSync(new URL(nombre,raiz),salida);
}
console.log("Flipp-publicar preparada con "+archivos.size+" archivos. Sin subir a ningún servidor.");
