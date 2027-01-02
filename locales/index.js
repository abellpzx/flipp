import { paquetes } from "./registro.js";
import { mercado, region } from "../js/region.js";

export const { msg, plantilla, unidades, etiquetas, contarCartas, avances={}, titulosGrupo, descripcion, ejemplos, humor, textosModo, subcategorias,
  pistasPrivadas, instrucciones, frases, finales } = paquetes[mercado.interfaz];

const reglas=new Intl.PluralRules(region);
const numeros=new Intl.NumberFormat(region,{useGrouping:false});
const decimales=new Intl.NumberFormat(region,{minimumFractionDigits:2,maximumFractionDigits:2});
export const numero=n=>numeros.format(n);
export const decimal=n=>decimales.format(n);
export const forma=(n,formas)=>formas[reglas.select(n)]??formas.other;
export const contar=(n,one,other)=>numero(n)+" "+forma(n,{one,other});

// Los textos de reserva de HTML permiten abrir los documentos sin ejecutar JS.
// Se preservan los elementos hijos, los iconos y las etiquetas de accesibilidad.
export function localizarDocumento(doc) {
  doc.documentElement.lang=region;
  for (const nodo of doc.querySelectorAll("[data-i18n]")) {
    const textos=Array.from(nodo.childNodes).filter(n=>n.nodeType===3 && /\p{L}/u.test(n.data) &&
      !["flipp","flipp.","flipp+","f.","@playflipp"].includes(n.data.trim()));
    for (const entrada of nodo.dataset.i18n.split(" ")) {
      const [clave,atributo]=entrada.split(":");
      if (atributo) nodo.setAttribute(clave,plantilla[atributo]);
      else {
        const texto=textos.shift();
        if (texto) texto.data=texto.data.replace(texto.data.trim(),()=>plantilla[clave]);
      }
    }
  }
  for (const nodo of doc.querySelectorAll("[data-texto]")) nodo.firstChild.textContent=etiquetas[nodo.dataset.texto];
}
