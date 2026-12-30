// Las dos instalaciones pueden compartir origen. La pública conserva sus claves.
export const esAdmin = globalThis.document?.documentElement?.hasAttribute?.("data-admin") === true;
export const claveLocal = clave => esAdmin ? "admin_" + clave : clave;

export function esIOS(nav) {
  return /iPhone|iPad|iPod/i.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
}
export const instalada = (nav=navigator,ventana=window) =>
  Boolean(nav.standalone || ventana.matchMedia("(display-mode: standalone)").matches);
