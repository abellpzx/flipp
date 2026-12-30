import {fuenteRegional} from "./datos.mjs";
// node scripts/simular-pesos.mjs [--comparar HEAD]
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import "../js/motor/mazo.js";
import {nivelesHot,nivelesHumor} from "../js/motor/humor.js";
import {crearMotor} from "../js/motor/motor.js";

const datos = leerCartas(await fuenteRegional());
const jugadores = ["Ana","Pablo","Leo","Eva","Alba","Mario"];
const total = 100_000;
const control = {
  categorias:{mas_probable:datos.categorias.mas_probable},
  cartas:nivelesHumor.flatMap((_,h) => nivelesHot.flatMap((_,z) =>
    Array.from({length:2+h+2*z},(_,i) => ({
      id:h+"_"+z+"_"+i,categorias:["mas_probable"],humor:h+1,hot:z,texto:"Prueba"
    }))))
};
const porcentaje = n => +(100*n/total).toFixed(2);
const original = Math.random;
let estado;
function simular(crear,mazo,h,z) {
  estado = 1957;
  const motor = crear(mazo);
  motor.iniciar({jugadores,categorias:Object.keys(mazo.categorias),
    humor:h.id,hot:z.id,cantidad_castigo:"fuerte",progresivo:true});
  const matriz = Array.from({length:5},() => nivelesHot.map(()=>0));
  const categorias = {}, variantes = {};
  const inicio = performance.now();
  let anterior, decision, repetidas = 0, cierres = 0, limites = 0;
  for (let n=0; n<total;) {
    const carta = motor.siguienteCarta(decision);
    decision = carta.opciones ? 1 : undefined;
    if (carta.tipo !== "normal") {
      if (carta.tipo === "limite") limites++;
      else cierres++;
      continue;
    }
    assert(carta.humor >= 0 && carta.humor <= h.pesos.length);
    assert(carta.hot >= 0 && carta.hot < z.pesos.length);
    matriz[carta.humor][carta.hot]++;
    const categoria = carta.categoriaPrincipal;
    const variante = categoria+"/"+(carta.subcategoria ?? (carta.juego === "mision" ? "mision" : "normal"));
    categorias[categoria] = (categorias[categoria] ?? 0)+1;
    variantes[variante] = (variantes[variante] ?? 0)+1;
    if (carta.id === anterior) repetidas++;
    anterior = carta.id;
    n++;
  }
  return {matriz,categorias,variantes,repetidas,cierres,limites,ms:Math.round(performance.now()-inicio)};
}

function comprobarControl(mazo,h,z,esperada) {
  const resultado = simular(crearMotor,mazo,h,z);
  assert.equal(resultado.repetidas,0);
  const error = (real,teorica) => {
    assert(Math.abs(real-total*teorica) <= 6*Math.sqrt(total*teorica*(1-teorica))+1);
    return Math.abs(100*(real/total-teorica));
  };
  const desviacionCeldas = Math.max(...esperada.flatMap((fila,i) =>
    fila.map((p,j) => error(resultado.matriz[i][j],p))));
  const desviacionHumor = Math.max(...esperada.map((fila,i) =>
    error(resultado.matriz[i].reduce((a,b)=>a+b),fila.reduce((a,b)=>a+b))));
  const desviacionHot = Math.max(...nivelesHot.map((_,j) =>
    error(resultado.matriz.reduce((s,fila)=>s+fila[j],0),esperada.reduce((s,fila)=>s+fila[j],0))));
  return {esperada:esperada.map(f=>f.map(p=>+(100*p).toFixed(2))),
    observada:resultado.matriz.map(f=>f.map(porcentaje)),desviacionCeldas,desviacionHumor,desviacionHot,
    ms:resultado.ms};
}

try {
  Math.random = () => ((estado = (Math.imul(1664525,estado)+1013904223)>>>0)/4294967296);
  let anterior;
  if (process.argv[2] === "--comparar") {
    const revision = process.argv[3] ?? "HEAD";
    const archivos=execFileSync("git",["ls-tree","-r","--name-only","--end-of-options",revision,"js"],{encoding:"utf8"}).split("\n");
    const motor=archivos.includes("js/motor/motor.js")?"js/motor/motor.js":"js/motor.js";
    const fuente = execFileSync("git",["show","--end-of-options",revision+":"+motor],{encoding:"utf8"})
      .replace(/from "([.]+\/[^"]+)"/g,(_,ruta) => {
        const nombre=ruta.split("/").at(-1);
        const dir={ "memoria.js":"almacenamiento","jugadores.js":"comun" }[nombre]??"motor";
        return 'from "'+new URL("../js/"+dir+"/"+nombre,import.meta.url)+'"';
      });
    anterior = (await import("data:text/javascript;base64,"+Buffer.from(fuente).toString("base64"))).crearMotor;
  }
  for (const h of nivelesHumor) for (const z of nivelesHot) {
    const esperada = Array.from({length:5},(_,i) => nivelesHot.map((_,j) =>
      (h.pesos[i-1] ?? 0)*(z.pesos[j] ?? 0)/10000));
    const controlado = comprobarControl(control,h,z,esperada);
    const {ms,...real} = simular(crearMotor,datos,h,z);
    let msAnterior;
    if (anterior) {
      const {ms:tiempo,...previo} = simular(anterior,datos,h,z);
      if (z.id === 0) assert.deepEqual(real,previo);
      msAnterior = tiempo;
    }
    console.log(JSON.stringify({humor:h.id,hot:z.id,controlado,real,ms,msAnterior}));
  }

  const disperso = celdas => ({...control,cartas:control.cartas.filter(c =>
    celdas.some(([h,z]) => h===c.humor && z===c.hot))});
  const compatible = comprobarControl(disperso([[1,0],[2,0],[2,1]]),nivelesHumor[1],nivelesHot[1],
    [[0,0],[.30,0],[.30,.40],[0,0],[0,0]]);
  const incompatible = comprobarControl(disperso([[1,0],[2,1]]),nivelesHumor[1],nivelesHot[1],
    [[0,0],[.45,0],[0,.55],[0,0],[0,0]]);
  console.log(JSON.stringify({compatible,incompatible}));
} finally {
  Math.random = original;
}
