import { $, crear, notificar } from "./interfaz.js";

const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];

export function pintarJugadores(lista,grupo,quitar) {
  lista.replaceChildren();
  grupo.forEach((nombre,i) => {
    const item = crear("li","jugador");
    item.style.setProperty("--color",colores[i % colores.length]);
    const eliminar = crear("button","","×");
    eliminar.setAttribute("aria-label","Eliminar a " + nombre);
    eliminar.type="button";
    eliminar.onclick = () => quitar(i);
    item.append(crear("span","",nombre),eliminar);
    lista.append(item);
  });
}

export function prepararMenu({jugadores,limpiar,existe,guardar},empezar) {
  const campo = $("nombreJugador");
  function mensaje(error="") {
    const ayuda = jugadores.length === 0 ? "Añade al menos 2 jugadores." :
      jugadores.length === 1 ? "Falta 1 jugador para empezar." : "";
    notificar($("mensajeJugadores"),error || ayuda,Boolean(error));
  }

  function mostrarJugadores() {
    pintarJugadores($("listaJugadores"),jugadores,i=>{
      jugadores.splice(i,1);
      mostrarJugadores();
      guardar();
    });
    $("contadorJugadores").textContent = jugadores.length;
    $("contadorJugadores").classList.toggle("valido",jugadores.length >= 2);
    $("btnEmpezar").disabled = jugadores.length < 2;
    mensaje();
  }

  function anadir(evento) {
    evento.preventDefault();
    const nombre = limpiar(campo.value);
    if (!nombre || existe(nombre)) {
      mensaje(nombre ? "Ese nombre ya está en la lista." : "Escribe un nombre antes de añadirlo.");
      campo.focus();
      campo.select();
      return;
    }
    jugadores.push(nombre);
    campo.value = "";
    mostrarJugadores();
    guardar();
    $("listaJugadores").scrollTop = $("listaJugadores").scrollHeight;
    campo.focus({preventScroll:true});
  }

  campo.oninput = () => mensaje();
  $("formJugador").onsubmit = anadir;
  $("btnEmpezar").onclick = () => empezar();
  mostrarJugadores();
  return {mostrarJugadores,mensaje};
}
