import { iconoUI, abrirDialogo } from "../comun/interfaz.js";
import { esAdmin } from "../entorno.js";
import { mercados, paquetes } from "../../locales/registro.js";
import { region, mercado, claveRegion, leerDatos } from "../region.js";

export function prepararRegion() {
  const {etiquetas}=paquetes[mercado.interfaz];
  const lista=document.getElementById("listaRegiones");
  lista.replaceChildren();
  const panel=document.getElementById("dialogoRegion");
  const estado=document.getElementById("estadoRegion");
  document.getElementById("nombreRegion").textContent=mercado.nombre;
  document.getElementById("elegirRegion").onclick=()=>abrirDialogo(panel);
  for (const [codigo,ficha] of Object.entries(mercados.regiones)) {
    if (!esAdmin && !ficha.publicada) continue;
    const boton=document.createElement("button");
    boton.type="button";
    boton.className="filaGeneral";
    boton.setAttribute("aria-pressed",String(codigo===region));
    boton.lang=codigo;
    const bandera=document.createElement("img");
    bandera.loading="lazy";
    bandera.src=new URL("../../icons/regiones/"+codigo+".svg",import.meta.url);
    bandera.alt="";
    bandera.onerror=()=>bandera.hidden=true;
    const texto=document.createElement("span");
    texto.textContent=ficha.nombre+(ficha.publicada?"":" · "+etiquetas.pruebas);
    boton.append(bandera,texto);
    if (codigo===region) boton.append(iconoUI("check"));
    boton.onclick=async()=>{
      if (lista.inert) return;
      lista.inert=true;
      estado.textContent=etiquetas.preparando;
      try {
        if (codigo!==region) await cargarRegion(leerDatos,codigo);
        if (!panel.open) return;
        localStorage.setItem(claveRegion,codigo);
        if (codigo!==region) location.reload();
        else panel.close();
        estado.textContent="";
      } catch {
        estado.textContent=etiquetas.errorRegion;
      } finally { lista.inert=false; }
    };
    lista.append(boton);
  }
}
