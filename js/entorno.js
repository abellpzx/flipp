// Las dos instalaciones pueden compartir origen. La pública conserva sus claves.
export const esAdmin = globalThis.document?.documentElement?.hasAttribute?.("data-admin") === true;
export const claveLocal = clave => esAdmin ? "admin_" + clave : clave;
