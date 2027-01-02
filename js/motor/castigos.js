import { msg, unidades, forma, numero } from "../../locales/index.js";
export const nivelesCastigo = [
  {id:"suave", nombre:msg.suave, min:2, max:4},
  {id:"normal", nombre:msg.normal, min:3, max:7},
  {id:"fuerte", nombre:msg.fuerte, min:4, max:10}
];

export const turnosPorNivel = 10;

export function nivelCastigo(id = "normal") {
  if (id === "hardcore") id = "fuerte"; // Preferencias anteriores
  return nivelesCastigo.find(n => n.id === id) ?? nivelesCastigo.find(n => n.id === "normal");
}

export function nivelEnTurno(objetivo, progresivo, turno) {
  if (!progresivo) return objetivo;
  const tramo = Math.floor((turno - 1) / turnosPorNivel);
  return tramo < nivelesCastigo.indexOf(objetivo) ? nivelesCastigo[tramo] : objetivo;
}

export function rangoCastigo(nivel, perfil) {
  const {min,max} = nivel;
  switch (perfil) {
    case "acumulativo": return [min,min];
    case "bajo": return [min,min + 1];
    case "alto": return [max - 1,max];
    default: return [min,max];
  }
}

export const limiteCastigo = 18;

export function castigoPersonalizado(datos) {
  if (typeof datos?.plural !== "string") return null;
  const plural=datos.plural.normalize("NFC").replace(/\p{Zs}+/gu," ").replace(/^ | $/g,"");
  const longitud=Array.from(plural).length;
  if (longitud<2 || longitud>limiteCastigo || !/^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u.test(plural)) return null;
  return {plural};
}

export function unidadCastigo(tipo, cantidad) {
  if (typeof tipo==="object") return tipo.plural;
  return forma(cantidad,unidades[tipo]??unidades.castigo);
}

export function formatoCastigo(tipo, cantidad) {
  // Las cartas importadas y algunos minijuegos pueden asignar una unidad.
  const separador=typeof tipo==="object" && cantidad===1 ? " × " : " ";
  return numero(cantidad)+separador+unidadCastigo(tipo,cantidad);
}
