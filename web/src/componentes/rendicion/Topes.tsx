/**
 * LAS BARRAS DE TOPE de la rendición (2026-12-13, Edison, con paneles de ejemplo a la vista: «presupuesto por categoría con
 * la barra de lo gastado frente al tope y lo que queda»; en neutros). Una barra fina dice cuánto de un tope va usado:
 * en tinta mientras está dentro y en el rojo sobrio solo al pasarse (el color dice algo, no adorna). La barra crece al
 * entrar (una vez; quien pide «reducir movimiento» la ve ya puesta).
 *
 * Los topes NO se calculan aquí: `lineasTope`, `topeDelDia` y `topeDjDelDia` (`modelo.ts`) los leen de la liquidación
 * del servidor. La barra del viático lleva dos tramos: lo que tiene comprobante (tinta) y la declaración jurada (gris).
 */
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { CURVA, DURA, PALETA } from '@qillqa/tiqsi'
import { soles, type LineaTope } from './modelo'

const QUIETO = '@media (prefers-reduced-motion: reduce)'
const crece = {
  transformOrigin: 'left center',
  '@keyframes yupay-crece': { from: { transform: 'scaleX(0)' } },
  animation: `yupay-crece ${DURA.cuenta}ms ${CURVA} backwards`,
  [QUIETO]: { animation: 'none' },
} as const

/** La barra sola. `fraccion` y `segunda` de 0 a 1; `pasa` la pone en el color de lo que se pasó. */
export function Barra({ fraccion, segunda = 0, pasa, alto = 4, etiqueta }: { fraccion: number; segunda?: number; pasa?: boolean; alto?: number; etiqueta?: string }) {
  const total = Math.min(1, fraccion + segunda)
  return (
    <Box role="img" aria-label={etiqueta ?? `${Math.round(total * 100)} % del tope`}
      sx={{ height: alto, borderRadius: alto, bgcolor: PALETA.veloMedio, overflow: 'hidden', width: '100%' }}>
      <Box sx={{ display: 'flex', height: '100%', width: `${total * 100}%`, borderRadius: alto, overflow: 'hidden', ...crece }}>
        <Box sx={{ flex: `${fraccion} 0 0`, bgcolor: pasa ? PALETA.error : 'text.primary' }} />
        {segunda > 0 && <Box sx={{ flex: `${segunda} 0 0`, bgcolor: pasa ? PALETA.error : PALETA.apagado, opacity: pasa ? 0.6 : 1 }} />}
      </Box>
    </Box>
  )
}

/** Un tope con su rótulo, «S/ usado de S/ tope», la barra y lo que queda (o por cuánto pasa). */
export function FilaTope({ t, sinRotulo }: { t: LineaTope; sinRotulo?: boolean }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', columnGap: 1, mb: 0.5, flexWrap: 'wrap' }}>
        {!sinRotulo && <Typography sx={{ fontSize: 13, fontWeight: 600, flex: '1 0 auto' }}>{t.rotulo}</Typography>}
        <Typography sx={{ fontSize: 13, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', ml: sinRotulo ? 0 : 'auto', flex: sinRotulo ? 1 : undefined }}>
          <Box component="span" sx={{ fontWeight: 600 }}>{soles(t.usado)}</Box>
          {t.tope !== null && <Box component="span" sx={{ color: 'text.secondary' }}> de {soles(t.tope)}</Box>}
        </Typography>
        {sinRotulo && <Typography sx={{ fontSize: 12, whiteSpace: 'nowrap', color: t.pasa || t.atencion ? PALETA.error : 'text.secondary', fontWeight: t.pasa || t.atencion ? 600 : 400 }}>{t.nota}</Typography>}
      </Box>
      {t.tope !== null && <Barra fraccion={t.fraccion} segunda={t.segunda} pasa={t.pasa} etiqueta={`${t.rotulo}: ${soles(t.usado)} de ${soles(t.tope)}; ${t.nota}`} />}
      {!sinRotulo && <Typography sx={{ fontSize: 12, mt: 0.5, color: t.pasa || t.atencion ? PALETA.error : 'text.secondary', fontWeight: t.pasa || t.atencion ? 600 : 400 }}>{t.nota}</Typography>}
    </Box>
  )
}

/** Los topes de la rendición, uno debajo de otro. La leyenda de los dos tramos solo si hay declaración jurada. */
export default function Topes({ lineas }: { lineas: LineaTope[] }) {
  const conDj = lineas.some((t) => (t.segunda ?? 0) > 0)
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {lineas.map((t) => <FilaTope key={t.clave} t={t} />)}
      {conDj && (
        <Box sx={{ display: 'flex', columnGap: 1.5, flexWrap: 'wrap', fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}><Box component="span" sx={{ width: 8, height: 4, borderRadius: 2, bgcolor: 'text.primary' }} />con comprobante</Box>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}><Box component="span" sx={{ width: 8, height: 4, borderRadius: 2, bgcolor: PALETA.apagado }} />declaración jurada</Box>
        </Box>
      )}
    </Box>
  )
}
