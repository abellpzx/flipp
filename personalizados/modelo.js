import { normalizarHumor, normalizarPicante } from "../js/motor/humor.js";
import { maxJugadores } from "../js/comun/jugadores.js";

export const id = () => "local_"+crypto.getRandomValues(new Uint32Array(4)).join("_");
export const frecuencias = ["Baja","Normal","Alta"];
export const patron = /(<[^<>\n]+>)/g;
export const nuevaCarta = () => ({id:id(),texto:"",detalle:"",humor:0,hot:0,min:2,max:maxJugadores});
export const nuevoMazo = () => ({
  id:id(),nombre:"",autor:"",descripcion:"",logo:"🪩",color:"#C6A7FF",simbolos:["diamante","corona"],
  frecuencia:2,cartas:[],listas:[]
});

export function oscuro(color) {
  const [r,g,b] = color.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
    .map(x=>x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b < .204;
}

export function tipo(token, listas) {
  const k = token.slice(1,-1).toLowerCase();
  if (k==="todos" || /^j[1-9]\d?$/.test(k) && +k.slice(1)<=maxJugadores) return "Jugador";
  if (k==="c" || /^c:[1-9]\d?(-[1-9]\d?)?$/.test(k)) return "Castigo";
  if (k==="t" || /^t:[1-9]\d{0,2}$/.test(k)) return "Tiempo";
  if (Object.hasOwn(listas,k)) return "Palabra";
  return "Error";
}

export function nombreLista(k) {
  // Conservar los identificadores usados en cartas y borradores antiguos.
  if (k==="busqueda_chat_muy_hot") return "Búsqueda en chat íntimo";
  return (k[0].toUpperCase()+k.slice(1)).replace(/_hot$/,"").replaceAll("_"," ");
}
export function diccionario(mazo,oficiales) {
  return {...oficiales,...Object.fromEntries(mazo.listas.map(l=>[l.clave,{0:l.valores,nombre:l.nombre}]))};
}

// Compilar al formato del motor sin interpretar llaves escritas por el usuario.
export function prepararCompilador(mazo,oficiales) {
  const listas = diccionario(mazo,oficiales);
  const local = new Set(mazo.listas.map(l=>l.clave));
  return carta=>convertirCarta(mazo,carta,listas,local);
}

export function compilar(mazo,carta,oficiales) {
  return prepararCompilador(mazo,oficiales)(carta);
}

function convertirCarta(mazo,carta,listas,local) {
  const salida = {id:carta.id,categorias:[mazo.id],minJugadores:carta.min,maxJugadores:carta.max,
    humor:normalizarHumor(carta.humor),hot:normalizarPicante(carta.hot),importes:{}};
  let tiempos = 0;
  function convertir(texto) {
    if (/[{}]/.test(texto)) throw Error("Usa <j1> o la barra de herramientas en lugar de llaves.");
    return texto.trim().split(patron).map((parte,i)=>{
      if (!(i%2)) {
        if (/[<>]/.test(parte)) throw Error("Revisa los signos < y >.");
        return parte;
      }
      const k = parte.slice(1,-1).toLowerCase();
      switch (tipo(parte,listas)) {
        case "Jugador":
          if (k==="todos") return "Todos";
          salida.minJugadores = Math.max(salida.minJugadores,+k.slice(1));
          return "{"+k.toUpperCase()+"}";
        case "Tiempo":
          if (++tiempos>1) throw Error("Usa un solo temporizador por carta.");
          return "{timer:"+(k.slice(2)||15)+"}";
        case "Castigo": {
          if (k==="c") return "{cantidad_castigo} {tipo_castigo}";
          const [a,b=a] = k.slice(2).split("-").map(Number);
          if (a>b) throw Error("Revisa el intervalo de castigos.");
          const clave = "{"+k+"}";
          salida.importes[clave] = [a,b];
          return clave;
        }
        case "Palabra": {
          const grupos = listas[k];
          const minimo = [0,1,2,3].find(n=>grupos[n]?.length);
          if (minimo===undefined) throw Error("La lista "+k+" está vacía.");
          salida.hot = Math.max(salida.hot,normalizarPicante(grupos.hot));
          salida.humor = Math.max(salida.humor,minimo,local.has(k)?0:1);
          return "{"+(local.has(k)?mazo.id+"_":"")+k+"}";
        }
        default: throw Error("Variable desconocida "+parte);
      }
    }).join("");
  }
  salida.texto = convertir(carta.texto);
  salida.detalle = convertir(carta.detalle);
  if (!salida.texto) throw Error("Escribe el texto principal.");
  if (salida.maxJugadores<salida.minJugadores) throw Error("Se necesitan al menos "+salida.minJugadores+" jugadores.");
  return salida;
}

export function catalogo(datos) {
  const base = {cartas:datos.cartas,categorias:datos.categorias,variables:datos.variables};
  function aplicar(mazos) {
    const cartas = [...base.cartas], categorias = {...base.categorias}, variables = {...base.variables};
    for (const m of mazos) {
      if (!m.cartas.length) continue;
      categorias[m.id] = {nombre:m.logo+" "+m.nombre,color:m.color,peso:2**(m.frecuencia-2),
        personalizada:{simbolos:m.simbolos,oscuro:oscuro(m.color)}};
      for (const l of m.listas) variables[m.id+"_"+l.clave] = {0:l.valores};
      const convertir=prepararCompilador(m,base.variables);
      for (const c of m.cartas) cartas.push(convertir(c));
    }
    Object.assign(datos,{cartas,categorias,variables});
  }
  return {aplicar,oficiales:base.variables};
}
