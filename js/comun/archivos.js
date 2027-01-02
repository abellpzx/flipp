import { msg } from "../../locales/index.js";
import { esIOS, instalada } from "../entorno.js";

export const guardarNativo = (nav=navigator,ventana=window) => esIOS(nav) && instalada(nav,ventana);

export function puedeCompartir(archivo,nav=navigator) {
  try { return Boolean(nav.share && nav.canShare?.({files:[archivo]})); }
  catch { return false; }
}

export async function guardarArchivo(blob,nombre,contenedor,nav=navigator,ventana=window) {
  // En una PWA de iOS, un enlace blob puede convertirse en una página sin salida.
  // Abrir la hoja de compartir permite guardar en Archivos o Fotos sin navegar.
  if (guardarNativo(nav,ventana)) {
    const archivo=new File([blob],nombre,{type:blob.type});
    if (!puedeCompartir(archivo,nav)) throw Error(msg.noSePuedeGuardarEsteArchivoCon);
    await nav.share({files:[archivo]});
    return;
  }
  const doc=contenedor.ownerDocument;
  const enlace=doc.createElement("a");
  const url=URL.createObjectURL(blob);
  enlace.href=url;
  enlace.download=nombre;
  enlace.hidden=true;
  try {
    contenedor.append(enlace);
    enlace.click();
  } finally {
    enlace.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
}
