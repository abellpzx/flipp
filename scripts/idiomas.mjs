const marcadores=s=>[...s.matchAll(/\{(?:\w+|timer:\d+)\}/g)].map(m=>m[0]).sort().join(" ");

export function validarTextos(base,valor,ruta) {
  function error() { throw Error("Falta texto o formato incorrecto en "+ruta); }
  if (typeof base==="string") {
    if (typeof valor!=="string" || !valor.trim()) error();
    if (marcadores(base)!==marcadores(valor)) throw Error("Revisa los marcadores de "+ruta);
  } else if (Array.isArray(base)) {
    if (!Array.isArray(valor) || !valor.length) error();
    const tupla=typeof base[0]==="number";
    if (tupla && valor.length<2) error();
    valor.forEach((v,i)=>validarTextos(base[tupla && i>0 ? 1 : 0],v,ruta+"."+i));
  } else if (base && typeof base==="object") {
    for (const [k,v] of Object.entries(base)) validarTextos(v,valor?.[k],ruta+"."+k);
  } else if (typeof base!==typeof valor) error();
}

export function validarPlantilla(html,plantilla,codigo) {
  for (const [,lista] of html.matchAll(/data-i18n="([^"]+)"/g)) {
    for (const entrada of lista.split(/\s+/)) {
      const clave=entrada.split(":").at(-1);
      if (!plantilla?.[clave]?.trim()) throw Error("Falta "+clave+" en "+codigo);
    }
  }
}
