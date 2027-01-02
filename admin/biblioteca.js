import { msg } from "../locales/index.js";
import { $, crear, abrirDialogo } from "../js/comun/interfaz.js";
import { dialogoVertical } from "../js/comun/orientacion.js";
import { normalizarHumor, normalizarPicante } from "../js/motor/humor.js";

import { region } from "../js/region.js";

const normalizar=s=>s.toLocaleLowerCase(region).normalize("NFD").replace(/\p{M}/gu,"");
const campos=c=>[c.texto,c.detalle,c.pista,c.textoFin,...(c.giros??[])].filter(Boolean);

export function buscarCartas(datos,{texto="",mazo="",humor="",hot=""}={}) {
  const termino=normalizar(texto.trim());
  return datos.cartas.filter(c=>(!mazo || c.categorias.includes(mazo)) &&
    (humor==="" || normalizarHumor(c.humor)===Number(humor)) &&
    (hot==="" || normalizarPicante(c.hot)===Number(hot)) &&
    (!termino || normalizar([c.id,...c.categorias.map(k=>datos.categorias[k]?.nombre??k),...campos(c)].join(" ")).includes(termino)));
}

export function prepararBiblioteca(datos) {
  const panel=$("bibliotecaAdmin"), lista=$("listaBibliotecaAdmin"), buscar=$("buscarBibliotecaAdmin");
  const mazo=$("mazoBibliotecaAdmin"), humor=$("humorBibliotecaAdmin"), hot=$("hotBibliotecaAdmin");
  const anterior=$("anteriorBibliotecaAdmin"), siguiente=$("siguienteBibliotecaAdmin");
  const pagina=40;
  let inicio=0, elegirCarta;
  const aviso=$("avisoBibliotecaAdmin");
  dialogoVertical(panel);
  function pintar() {
    const cartas=buscarCartas(datos,{texto:buscar.value,mazo:mazo.value,humor:humor.value,hot:hot.value});
    inicio=Math.min(inicio,Math.max(0,Math.floor((cartas.length-1)/pagina)*pagina));
    $("totalBibliotecaAdmin").textContent=cartas.length ? (inicio+1)+"–"+Math.min(inicio+pagina,cartas.length)+msg.de+cartas.length+msg.cartas2 : msg.noHayCartasConEstosFiltros;
    anterior.disabled=inicio===0;
    siguiente.disabled=inicio+pagina>=cartas.length;
    lista.replaceChildren(...cartas.slice(inicio,inicio+pagina).map(c=>{
      const ficha=crear("details","fichaBiblioteca");
      const resumen=crear("summary");
      resumen.append(crear("small","",c.id+" · "+(datos.categorias[c.categorias[0]]?.nombre??c.categorias[0])),
        crear("span","",c.texto));
      ficha.append(resumen,crear("small","",msg.humor3+normalizarHumor(c.humor)+(normalizarPicante(c.hot)?msg.picante:"")+(c.juego?" · "+c.juego:"")));
      for (const [nombre,valor] of [[msg.detalle,c.detalle],[msg.pista,c.pista],[msg.cierre3,c.textoFin],[msg.giros,c.giros?.join("\n")]]) {
        if (valor) ficha.append(crear("small","",nombre),crear("p","",valor));
      }
      const jugar=crear("button","destacado",msg.empezarConEstaCarta);
      jugar.type="button";
      jugar.onclick=()=>{
        try { elegirCarta(c); panel.close(); }
        catch(e) { aviso.textContent=e.message; aviso.hidden=false; }
      };
      ficha.append(jugar);
      return ficha;
    }));
    lista.scrollTop=0;
  }
  function abrir() {
    $("panelAdmin").close();
    aviso.hidden=true;
    const previa=mazo.value;
    const totales=new Map();
    for (const {categorias:[id]} of datos.cartas) totales.set(id,(totales.get(id)??0)+1);
    mazo.replaceChildren(new Option(region+msg.todos2+datos.cartas.length+")",""),
      ...Object.entries(datos.categorias).map(([id,c])=>{
        const total=totales.get(id)??0;
        const detalle=c.comunes===undefined ? total : total+" · "+c.comunes+msg.comunes+(total-c.comunes)+msg.propias;
        return new Option(c.nombre+" ("+detalle+")",id);
      }));
    mazo.value=previa;
    pintar();
    abrirDialogo(panel);
  }
  $("abrirBibliotecaAdmin").onclick=$("btnBibliotecaAdmin").onclick=abrir;
  $("cerrarBibliotecaAdmin").onclick=()=>panel.close();
  buscar.oninput=mazo.onchange=humor.onchange=hot.onchange=()=>{inicio=0;pintar()};
  anterior.onclick=()=>{inicio-=pagina;pintar()};
  siguiente.onclick=()=>{inicio+=pagina;pintar()};
  return {alElegir:fn=>{elegirCarta=fn}};
}
