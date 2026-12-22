// node scripts/simular.mjs [partidas] [rondas] [jugadores] [semilla] [categorías separadas por comas]
// Ejemplo: node scripts/simular.mjs 100 60 6 172 virus,regla_global
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import "../js/mazo.js";
import {crearMotor} from "../js/motor.js";
import {crearPreferencias} from "../js/storage.js";

const datos = leerCartas(readFileSync(new URL("../data/cartas.jsonc",import.meta.url),"utf8"));
const {disponibles} = crearPreferencias(datos);
const [partidas=100,rondas=40,n=6,semilla=180] = process.argv.slice(2,6).map(Number);
const categorias = process.argv[6]?.split(",") ?? disponibles;
if (![partidas,rondas,n,semilla].every(Number.isSafeInteger) || partidas<1 || rondas<1 || n<2 ||
    !categorias.every(id=>disponibles.includes(id))) {
  throw new Error("Revisa las cantidades y las categorías. Mínimo dos jugadores. Opciones: "+disponibles.join(", "));
}
const jugadores = Array.from({length:n},(_,i)=>"J"+(i+1));
const motor = crearMotor(datos);
const apariciones = Object.fromEntries(jugadores.map(j=>[j,0]));
const porCategoria = {}, porNivel = {}, porEspecial = {};
let cierres=0, limites=0, maxPublicos=0;
function sumar(tabla,clave) {
  tabla[clave] = (tabla[clave] ?? 0)+1;
}

// La semilla solo afecta a este proceso de prueba. Se elige al azar en las decisiones manuales.
const original = Math.random;
let estado = semilla;
try {
  Math.random = () => ((estado = (Math.imul(1664525,estado)+1013904223)>>>0)/4294967296);
  for (let partida=0; partida<partidas; partida++) {
    motor.iniciar({jugadores,categorias,cantidad_castigo:"hardcore",progresivo:true,humor:"cancelable",hot:"muy_hot"});
    let turno=0, decision;
    for (let paso=1; turno<rondas; paso++) {
      assert(paso<=rondas*5,"La partida no avanza");
      const c = motor.siguienteCarta(decision);
      decision = c.opciones ? 1+Math.floor(Math.random()*(c.opciones.length-1)) : undefined;
      if (c.tipo==="normal") {
        turno++;
        sumar(porCategoria,c.categoriaPrincipal);
        sumar(porNivel,c.intensidad);
        if (c.categoriaPrincipal==="especial") sumar(porEspecial,c.subcategoria ?? "normal");
        const nombres = c.fragmentos.filter(f=>f.tipo==="jugador").map(f=>f.valor);
        for (const nombre of new Set(nombres)) sumar(apariciones,nombre);
      } else if (c.tipo==="limite") limites++;
      else cierres+=1+c.resultados.length;
      for (const pantalla of [c,...c.resultados]) {
        assert.equal(pantalla.turno,turno);
        assert.doesNotMatch(pantalla.texto,/undefined|[{}]/);
        maxPublicos=Math.max(maxPublicos,pantalla.efectosVisibles.length);
      }
    }
  }
} finally {
  Math.random = original;
  motor.finalizar();
}
console.log({partidas,rondas,jugadores:n,semilla,cartas:partidas*rondas,cierres,limites,maxPublicos});
console.log({porCategoria,porNivel,porEspecial,aparicionesEnCartasNuevas:apariciones});
