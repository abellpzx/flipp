export const nivelesCastigo = [
  {id:"suave", nombre:"Suave", min:1, max:4},
  {id:"normal", nombre:"Normal", min:3, max:6},
  {id:"fuerte", nombre:"Fuerte", min:3, max:9},
  {id:"hardcore", nombre:"Hardcore", min:3, max:9}
];

export function nivelCastigo(id = "normal") {
  return nivelesCastigo.find(n => n.id === id) ?? nivelesCastigo.find(n => n.id === "normal");
}

export function unidadCastigo(tipo, cantidad) {
  return cantidad === 1 ? tipo : tipo + "s";
}

export function formatoCastigo(tipo, cantidad) {
  return cantidad + " " + unidadCastigo(tipo, cantidad);
}
