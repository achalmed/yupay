/**
 * Colores de la rendición de cuentas, desde la paleta ÚNICA (`src/paleta.ts`): estados y niveles de los
 * controles. Sin naranja ni rosa; el apoyo (azul, petróleo, verde) solo para estados.
 */
import { PALETA } from '@qillqa/tiqsi'
import type { Estado, EstadoSeccion, Nivel } from './modelo'

export const COLOR_ESTADO: Record<Estado, string> = {
  borrador: PALETA.borrador,
  lista: PALETA.aprobado,
  presentada: PALETA.firmado,
  observada: PALETA.observado,
  cerrada: PALETA.enviado,
}

export const colorNivel = (n: Nivel): string => (n === 'error' ? PALETA.error : n === 'aviso' ? PALETA.avisoOscuro : PALETA.info)

/** El estado de una sección del avance: pendiente (apagado), registrado (aviso), validado (éxito). */
export const COLOR_SECCION: Record<EstadoSeccion, string> = {
  pendiente: PALETA.apagado,
  registrado: PALETA.avisoOscuro,
  validado: PALETA.exito,
}
// La letra del estado: `apagado` es para la línea (3:1), nunca para letra (2026-11-14, diseño medido: «Falta el
// memorando» daba 2,78:1). Lo pendiente va en `textoSecundario`: `textoTenue` quedaba en 4,50 justo sobre la sección
// elegida, sin margen.
export const TEXTO_SECCION: Record<EstadoSeccion, string> = { ...COLOR_SECCION, pendiente: PALETA.textoSecundario }
export const ETIQUETA_SECCION: Record<EstadoSeccion, string> = { pendiente: 'Pendiente', registrado: 'Registrado', validado: 'Validado' }
