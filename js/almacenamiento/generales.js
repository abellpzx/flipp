import { claveLocal } from "../entorno.js";

export const CLAVE_GENERALES = claveLocal("flipp_ajustes_generales_v1");
export function leerGenerales(almacen) {
  let datos;
  try { datos = JSON.parse((almacen ?? localStorage).getItem(CLAVE_GENERALES)); } catch {}
  return {
    sonido: datos?.sonido !== false,
    vibracion: datos?.vibracion !== false,
    pantalla: datos?.pantalla !== false
  };
}
export const preferenciasGenerales = leerGenerales();

export function guardarGenerales() {
  try { localStorage.setItem(CLAVE_GENERALES,JSON.stringify(preferenciasGenerales)); return true; }
  catch { return false; }
}
