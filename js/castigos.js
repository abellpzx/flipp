export const nivelesCastigo = [
  {id:"suave", nombre:"Suave", min:1, max:4},
  {id:"normal", nombre:"Normal", min:3, max:6},
  {id:"fuerte", nombre:"Fuerte", min:3, max:9},
  {id:"hardcore", nombre:"Hardcore", min:3, max:9}
];

export function nivelCastigo(id = "normal") {
  return nivelesCastigo.find(n => n.id === id) ?? nivelesCastigo.find(n => n.id === "normal");
}

export const limitesCastigo = {singular:10, plural:12};

export function palabraCastigo(valor,forma) {
  if (typeof valor !== "string") return "";
  const palabra = valor.normalize("NFC").trim().toLowerCase();
  return palabra.length <= limitesCastigo[forma] && /^[a-záéíóúüñ]{2,}$/.test(palabra) ? palabra : "";
}

export function castigoPersonalizado(datos) {
  const singular = palabraCastigo(datos?.singular,"singular");
  const plural = palabraCastigo(datos?.plural,"plural");
  return singular && plural ? {singular,plural} : null;
}

// Propuesta editable para que también se puedan usar plurales irregulares.
export function sugerirPlural(valor) {
  const palabra = palabraCastigo(valor,"singular");
  if (!palabra) return "";
  if (palabra.endsWith("z")) return palabra.slice(0,-1) + "ces";
  if (/[áéíóú][ns]$/.test(palabra)) return palabra.normalize("NFD").replace(/\u0301/g,"").normalize("NFC") + "es";
  if (/[aeiouáéó]$/.test(palabra)) return palabra + "s";
  if (/[aeiou].*[aeiou][sx]$/.test(palabra)) return palabra;
  return palabra + "es";
}

export function unidadCastigo(tipo, cantidad) {
  if (typeof tipo === "object") return cantidad === 1 ? tipo.singular : tipo.plural;
  return cantidad === 1 ? tipo : tipo + "s";
}

export function formatoCastigo(tipo, cantidad) {
  return cantidad + " " + unidadCastigo(tipo, cantidad);
}
