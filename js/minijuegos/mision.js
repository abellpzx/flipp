export function mision(ctx) {
  const {datos,opciones,terminar,penalizacion} = ctx;
  const nombre = datos.fragmentos.find(f=>f.tipo==="jugador").valor;
  opciones(["Lo consiguió",()=>terminar(nombre+" reparte "+penalizacion+".","",{logro:nombre})],
    ["Falló o le pillaron",()=>terminar(nombre+" recibe "+penalizacion+".")]);
}
