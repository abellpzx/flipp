import { msg } from "../../locales/index.js";
export function mision(ctx) {
  const {datos,opciones,terminar,penalizacion} = ctx;
  const nombre = datos.fragmentos.find(f=>f.tipo==="jugador").valor;
  opciones([msg.loConsiguio,()=>terminar(nombre+msg.reparte+penalizacion+".","",{logro:nombre})],
    [msg.falloOLePillaron,()=>terminar(nombre+msg.recibe+penalizacion+".")]);
}
