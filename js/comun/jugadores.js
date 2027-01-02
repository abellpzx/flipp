import { region } from "../region.js";
import { msg } from "../../locales/index.js";
export const maxJugadores = 20;
export const maxNombre = 16;

export function limpiarNombre(valor) {
  const nombre = valor.trim().replace(/\s+/g," ").normalize("NFC");
  return nombre.replace(/^./u,inicial=>inicial.toLocaleUpperCase(region))
    .slice(0,maxNombre).replace(/[\uD800-\uDBFF]$/,"").trimEnd();
}

export function actualizarEntrada(campo,grupo) {
  campo.maxLength = maxNombre;
  const lleno = grupo.length >= maxJugadores;
  campo.disabled = campo.form.querySelector("button").disabled = lleno;
  campo.placeholder = lleno ? msg.maximoDe+maxJugadores+msg.jugadores : msg.nombreDelJugador;
}
