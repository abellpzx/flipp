import { msg } from "../../locales/index.js";
import { $, crear, abrirDialogo } from "../comun/interfaz.js";

export function actualizarEfectos(btnEfectos,visibles = []) {
  const total = visibles.length;
  btnEfectos.hidden = !total;
  $("cuentaEfectos").textContent = total;
  btnEfectos.setAttribute("aria-label",total === 1 ? msg.ver1EfectoActivo : msg.ver + total + msg.efectosActivos);
  if (!total) $("listaEfectos").replaceChildren();
}

// Solo crear los textos y sus destacados cuando se consulte el diálogo.
export function mostrarEfectos(visibles,DATA,escribirDestacados) {
  const lista = $("listaEfectos");
  lista.replaceChildren();
  for (const [id,titulo] of [["virus",msg.virus2],["regla_global",msg.reglasGlobales]]) {
    const activos = visibles.filter(e => e.categoria === id);
    if (!activos.length) continue;
    const grupo = crear("section");
    grupo.style.setProperty("--tema",DATA.categorias[id].color);
    const items = crear("ul");
    for (const {texto,fragmentos,rondas,titulo:nombre,familia} of activos) {
      const item = crear("li");
      const regla = crear("div");
      escribirDestacados(regla,texto,fragmentos);
      if (id==="regla_global") {
        const iconos = {bebida:"🥂",musica:"🎧",convivencia:"🚪",lenguaje:"💬",comportamiento:"🎭",autoridad:"👑",castigos:"⚖️"};
        item.append(crear("strong","cabeceraRegla",(iconos[familia] ?? "⚖️")+" "+(nombre ?? msg.reglaGlobal)),regla);
      } else item.append(regla,crear("small","",rondas === 1 ? msg.ultimaRonda : msg.quedan + rondas + msg.rondas));
      items.append(item);
    }
    grupo.append(crear("h3","",titulo),items);
    lista.append(grupo);
  }
  abrirDialogo($("dialogoEfectos"));
  lista.scrollTop = 0;
}
