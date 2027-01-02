import { region } from "../region.js";
import { msg } from "../../locales/index.js";
import { nivelHumor, normalizarPicante } from "../motor/humor.js";
import { normalizarMaxRondas } from "./storage.js";
import { claveLocal } from "../entorno.js";
import { claveRegional } from "../region.js";
export const CLAVE_PARTIDA = claveRegional(claveLocal("flipp_partida_v1"));
const caducidad = 12 * 60 * 60 * 1000;

export function guardarSesion(datos) {
  try {
    localStorage.setItem(CLAVE_PARTIDA,JSON.stringify({...datos,fecha:Date.now()}));
    return true;
  } catch { return false; }
}

export function borrarSesion() {
  try { localStorage.removeItem(CLAVE_PARTIDA); } catch {}
}

export function leerSesion() {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE_PARTIDA));
    if (!s) return null;
    const edad = Date.now()-s.fecha;
    if (edad>=0 && edad<caducidad && Array.isArray(s.config?.jugadores) && s.config.jugadores.length>=2 &&
        s.config.jugadores.every(j=>typeof j==="string" && j.trim()) && Array.isArray(s.config.categorias) &&
        Number.isFinite(s.tiempo) && s.tiempo>=0 && Array.isArray(s.motor?.colas) &&
        Array.isArray(s.estadoJuego?.pasos) && Array.isArray(s.estadoJuego.azar) &&
        s.motor?.turno>0 && s.motor.turno===s.pantalla?.turno &&
        Array.isArray(s.stats?.personas) && Array.isArray(s.resultados)) {
      for (const vista of [s.pantalla,...s.resultados]) {
        if (vista?.hot===2) vista.hot=1;
      }
      // Las claves de reparto por nivel pasaron de tres columnas a dos.
      const memoria = s.motor.memoria;
      if (memoria?.saldos && typeof s.config.hot==="string") {
        memoria.saldos = memoria.saldos.filter(([clave])=>!clave.startsWith("nivel/"));
      }
      s.config.humor = nivelHumor(s.config.humor).id;
      s.config.hot = normalizarPicante(s.config.hot);
      // Mantener sin límite las partidas anteriores al selector y las que
      // ya habían superado su duración cuando todavía no se aplicaba.
      s.config.max_rondas = s.config.max_rondas===undefined ? 0 : normalizarMaxRondas(s.config.max_rondas);
      if (s.config.max_rondas>0 && s.motor.turno>s.config.max_rondas) s.estadoLimite="continuado";
      else if (s.estadoLimite!=="continuado" && (s.estadoLimite!=="pendiente" ||
          !s.config.max_rondas || s.motor.turno!==s.config.max_rondas || s.resultados.length ||
          Number.isInteger(s.motor.posicion))) s.estadoLimite=null;
      // Conservar los importes ya repartidos al recuperar una partida antigua.
      if (s.config.cantidad_castigo==="hardcore") s.config.cantidad_castigo="fuerte";
      for (const vista of [s.stats,s.pantalla,...s.resultados]) {
        if (vista?.intensidad==="hardcore") vista.intensidad="fuerte";
      }
      // Los duelos antiguos guardaban dos lanzamientos y un botón de repetición.
      if (s.pantalla.juego==="dados" && !s.estadoJuego.simultaneo) {
        s.estadoJuego.pasos=Array(Math.ceil(s.estadoJuego.pasos.length/3)).fill(0);
        s.estadoJuego.simultaneo=true;
      }
      if (s.pantalla.juego==="dadoSolo") {
        delete s.pantalla.juego;
        delete s.pantalla.subcategoria;
        s.pantalla.texto=msg.estaCartaSeHaRetiradoPodeisContinuar;
        s.pantalla.fragmentos=[];
      }
      // Hasta la 1.9.1 había una opción extra tras los candidatos. Reconstruir
      // desde el motor también conserva a un jugador que se llame «Pasar».
      const candidatos = s.motor.decidir?.candidatos;
      if (Array.isArray(candidatos) && s.pantalla.tipo === "normal" && s.pantalla.opciones) {
        s.pantalla.opciones = [s.pantalla.opciones[0], ...candidatos];
        if (s.eleccion > candidatos.length) s.eleccion = 0;
      }
      return s;
    }
  } catch {}
  borrarSesion();
  return null;
}

export function crearEstadisticas() {
  return {rondas:0,personas:[],porCategoria:{},virus:0,misiones:0,logros:0,bombas:0,traiciones:0};
}

const claveNombre = nombre=>nombre.normalize("NFC").toLocaleLowerCase(region);
function persona(s,nombre) {
  const encontrada = s.personas.find(p=>claveNombre(p.nombre)===claveNombre(nombre));
  if (encontrada) return encontrada;
  const nueva = {nombre,rondas:0,apariciones:0,virus:0,logros:0,traiciones:0};
  s.personas.push(nueva);
  return nueva;
}

// Los guardados anteriores de la 1.9 pueden no incluir los contadores nuevos.
function sumar(s,nombre,campo,delta=1) {
  const p=persona(s,nombre);
  p[campo]=Math.max(0,(p[campo] ?? 0)+delta);
}

export function registrarEleccion(s,c,indice) {
  if (c?.tipo==="normal" && indice>0 && indice<c.opciones?.length) {
    sumar(s,c.opciones[indice],"elecciones");
    if (c.familia==="despedida") sumar(s,c.opciones[indice],"hater");
  }
}

export function registrarCarta(s,c,jugadores) {
  if (c.tipo!=="normal" || c.turno<=s.rondas) return;
  s.rondas=c.turno;
  s.intensidad=c.intensidad;
  // Cada ronda cuenta una vez para su categoría principal, incluso si se salta.
  const id=c.categoriaPrincipal;
  const conteo=s.porCategoria ??= {};
  if (id) conteo[id]=(conteo[id]??0)+1;
  for (const j of jugadores) persona(s,j).rondas++;
  contarCarta(s,c,jugadores,1);
}

// La ronda ya se mostró. Deshacer solo las menciones y efectos de la carta descartada.
export function registrarSalto(s,c,jugadores) {
  if (c.tipo==="normal" && c.turno===s.rondas) contarCarta(s,c,jugadores,-1);
}

function contarCarta(s,c,jugadores,delta) {
  const nombres = new Set([...c.fragmentos,...(c.detalle?.fragmentos??[])]
    .filter(f=>f.tipo==="jugador").map(f=>f.valor));
  if (c.hot>0) s.hot=Math.max(0,(s.hot??0)+delta);
  for (const [rol,participantes] of Object.entries(c.papeles??{})) {
    if (rol!=="rivales") for (const j of participantes) sumar(s,j,rol,delta);
    if (rol!=="rivales" && rol!=="romance") continue;
    // En un duelo de piropos los dos pretendientes se dirigen a J3.
    const destino=participantes.at(-1);
    for (const j of participantes.slice(0,-1)) {
      const indices=[j,destino].map(n=>s.personas.indexOf(persona(s,n))).sort((a,b)=>a-b);
      const clave=indices.join("-");
      const parejas=s.parejas??={};
      const pareja=parejas[clave]??={indices};
      pareja[rol]=Math.max(0,(pareja[rol]??0)+delta);
    }
  }
  for (const j of nombres) {
    const participante=persona(s,j);
    participante.apariciones+=delta;
    if (delta>0) {
      participante.anterior = participante.ultimaAparicion;
      participante.ultimaAparicion = c.turno;
    } else participante.ultimaAparicion = participante.anterior;
    if (c.familia==="juicio" && c.papeles?.acusado?.includes(j)) sumar(s,j,"juicios",delta);
  }
  if (c.categoriaPrincipal==="virus" && c.juego!=="mision") {
    s.virus+=delta;
    for (const j of jugadores) sumar(s,j,"exposiciones",delta);
    for (const j of c.afectados) persona(s,j).virus+=delta;
  }
  if (c.juego==="mision") sumar(s,c.protagonistas[0],"encargos",delta);
  if (c.categoriaPrincipal==="castigo_maximo") {
    for (const j of nombres) sumar(s,j,"hardcore",delta);
  }
}

export function registrarResultado(s,c,evento={}) {
  if (c.subcategoria==="casino") s.casino=(s.casino ?? 0)+1;
  if (c.juego==="bomba") s.bombas++;
  if (c.juego==="mision") {
    s.misiones++;
    if (evento.logro) {
      s.logros++;
      persona(s,evento.logro).logros++;
    } else sumar(s,c.fragmentos.find(f=>f.tipo==="jugador").valor,"fallos");
  }
  if (c.juego==="sacrificio") sumar(s,c.protagonistas[0],evento.acepta ? "sacrificios" : "rechazos");
  if (["moneda","dados"].includes(c.juego)) {
    for (const j of c.protagonistas.filter(Boolean)) sumar(s,j,"casino");
    if (evento.perdedor) sumar(s,evento.perdedor,"derrotas");
  }
  if (c.juego==="traidor") {
    for (const j of c.protagonistas) {
      if (evento.traidores.includes(j)) continue;
      sumar(s,j,"pactos");
      if (evento.traidores.length===1) sumar(s,j,"traicionado");
    }
    for (const j of evento.traidores) {
      s.traiciones++;
      persona(s,j).traiciones++;
    }
  }
}


export function crearBloqueo() {
  let activo=false, bloqueo, solicitando=false;
  async function actualizar(enPartida) {
    activo=enPartida && !document.hidden;
    if (!activo) {
      bloqueo?.release().catch(()=>{});
      bloqueo=null;
    } else if (!bloqueo && !solicitando && navigator.wakeLock) {
      solicitando=true;
      try {
        const nuevo=await navigator.wakeLock.request("screen");
        if (!activo) await nuevo.release();
        else {
          bloqueo=nuevo;
          nuevo.addEventListener("release",()=>{ if (bloqueo===nuevo) bloqueo=null; });
        }
      } catch { /* El navegador puede denegarlo en modo de ahorro. */ }
      finally { solicitando=false; }
    }
  }
  return actualizar;
}

// Solo cuentan rondas ya jugadas y personas que siguen en la partida.
export function memoriaCaos(s,jugadores) {
  const respuestas = {};
  if (s.rondas<5 || jugadores.length<3) return respuestas;
  const grupo = jugadores.map(nombre=>({nombre,p:s.personas.find(p=>claveNombre(p.nombre)===claveNombre(nombre))}));
  function record(id,medida,minimo) {
    const max = Math.max(...grupo.map(({p})=>medida(p)));
    if (max<minimo) return;
    const ganadores = grupo.filter(({p})=>medida(p)===max).map(j=>j.nombre);
    if (ganadores.length<grupo.length) respuestas[id]=ganadores;
  }
  record("ausente",p=>p?.ultimaAparicion ? s.rondas-p.ultimaAparicion : p?.apariciones===0 ? p.rondas : 0,3);
  record("protagonista",p=>p?.apariciones ?? 0,2);
  if (grupo.reduce((n,{p})=>n+(p?.juicios ?? 0),0)>=2) record("juicio",p=>p?.juicios ?? 0,1);
  return respuestas;
}
