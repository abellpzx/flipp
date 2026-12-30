import { $, crear, abrirDialogo } from "../js/comun/interfaz.js";
import { dialogoVertical } from "../js/comun/orientacion.js";
import { normalizarHumor, normalizarPicante } from "../js/motor/humor.js";

const normalizar=s=>s.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu,"");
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
    $("totalBibliotecaAdmin").textContent=cartas.length ? (inicio+1)+"–"+Math.min(inicio+pagina,cartas.length)+" de "+cartas.length+" cartas" : "No hay cartas con estos filtros.";
    anterior.disabled=inicio===0;
    siguiente.disabled=inicio+pagina>=cartas.length;
    lista.replaceChildren(...cartas.slice(inicio,inicio+pagina).map(c=>{
      const ficha=crear("details","fichaBiblioteca");
      const resumen=crear("summary");
      resumen.append(crear("small","",c.id+" · "+(datos.categorias[c.categorias[0]]?.nombre??c.categorias[0])),
        crear("span","",c.texto));
      ficha.append(resumen,crear("small","","Humor "+normalizarHumor(c.humor)+(normalizarPicante(c.hot)?" · Picante":"")+(c.juego?" · "+c.juego:"")));
      for (const [nombre,valor] of [["Detalle",c.detalle],["Pista",c.pista],["Cierre",c.textoFin],["Giros",c.giros?.join("\n")]]) {
        if (valor) ficha.append(crear("small","",nombre),crear("p","",valor));
      }
      const jugar=crear("button","destacado","Empezar con esta carta");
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
    mazo.replaceChildren(new Option("Todos los mazos",""),...Object.entries(datos.categorias).map(([id,c])=>new Option(c.nombre,id)));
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
