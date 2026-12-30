import {crearMotor} from "../js/motor/motor.js";

// Las cartas programadas pertenecen al escenario, nunca al mazo de la aplicación.
// En las rondas libres se usa el reparto real, con los mismos efectos activos.
export function crearEscenario(datos) {
  const orden = new Map();
  const cartas = [];
  for (const {turnoFijo,...carta} of datos.cartas) {
    if (turnoFijo) orden.set(turnoFijo,{carta,humor:carta.humor,elevan:[]});
    else cartas.push(carta);
  }
  if (!orden.size) return crearMotor(datos);
  return crearMotor({...datos,cartas}, sortear => (nivel,libre,ronda) => {
    const prevista = orden.get(ronda);
    if (prevista && libre(prevista)) return prevista;
    return sortear(nivel,libre);
  });
}
