/**
 * LAS CIFRAS DE UNA RENDICIÓN (2026-12-13, Edison, con paneles de ejemplo a la vista: «fichas de cifras arriba que filtran
 * la tabla»; en neutros). Teselas del mosaico: lo recibido, lo rendido (con su barra frente a lo recibido) y el saldo, que
 * es la que manda y va en tinta (los tres, de la liquidación del servidor); después, lo que suman los comprobantes de la
 * lista y cuántos tienen algo por revisar. Las cifras llegan contando (en céntimos). Con `alFiltrar`, «por revisar» deja
 * solo esas filas y el total de comprobantes quita el filtro; sin él (Revisión), son solo cifras.
 *
 * En una pantalla angosta bajan de renglón (deslizadas de lado, «por revisar» quedaba fuera de la vista) y ningún renglón
 * queda a medias: en el celular, de dos en dos con el saldo a lo ancho; en un panel mediano, tres arriba y dos abajo.
 *
 * Cuadre: «en N comprobantes» y «por revisar» se suman de las MISMAS filas que pinta la lista (`cifrasComprobantes`); lo
 * recibido, rendido y saldo son los de la liquidación. Si una parte de los comprobantes no entra en la liquidación (fecha
 * fuera de la comisión), lo dice la ayuda de la cifra.
 */
import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import { Tesela, parteDe } from '@qillqa/tiqsi'
import { centimos, desgloseComprobantes, soles, textoRecibido, type CifrasComprobantes, type FiltroComprobantes, type Rendicion } from './modelo'

const dinero = (c: number) => soles(c / 100)

/** La ayuda de una cifra en un Tooltip y no en `title` (2026-11-13, celular): `title` no sale nunca al tocar; la tesela
 *  sin `alPulsar`, deshabilitada, lo recibe por su envoltorio. */
function ConAyuda({ ayuda, tramo, children }: { ayuda: string; tramo?: object; children: ReactNode }) {
  return (
    <Tooltip title={ayuda} describeChild enterTouchDelay={0} leaveTouchDelay={4000} disableInteractive>
      <Box component="span" sx={{ display: 'grid', minWidth: 0, gridColumn: tramo }}>{children}</Box>
    </Tooltip>
  )
}

export default function CifrasRendicion({ r, cifras, filtro, alFiltrar, children }: {
  r: Rendicion
  cifras: CifrasComprobantes
  filtro?: FiltroComprobantes | null
  alFiltrar?: (f: FiltroComprobantes | null) => void
  /** Lo que va al final de la fila (un interruptor, una nota). */
  children?: ReactNode
}) {
  const liq = r.liquidacion
  const supuesto = r.parametros.recibido_viaticos?.origen === 'supuesto'
  const revisando = filtro?.clase === 'revisar'
  const hayError = r.controles.some((x) => x.nivel === 'error' && x.ref?.startsWith('comprobante:'))
  const recibido = centimos(liq.recibido)
  const rendido = centimos(liq.reconocido)
  const conRevisar = cifras.revisar.cuantos > 0
  const compacta = { minHeight: { xs: 64, md: 84 } } as const
  // La rejilla va en sextos hasta la pantalla ancha: con cinco cifras, 3 + 3 (el saldo a lo ancho) + 3 + 3 en el celular
  // y 2 + 2 + 2 sobre 3 + 3 en un panel mediano; con cuatro, de dos en dos y luego las cuatro en fila.
  const arriba = conRevisar ? { xs: 'span 3', sm: 'span 2', md: 'auto' } : { xs: 'span 3', sm: 'auto' }
  const saldo = conRevisar ? { xs: '1 / -1', sm: 'span 2', md: 'auto' } : arriba
  const abajo = conRevisar ? { xs: 'span 3', md: 'auto' } : arriba
  return (
    <Box sx={{ mb: 1.5 }}>
      <Box role="group" aria-label="Cifras de la rendición"
        sx={{ display: 'grid', gap: { xs: 1, md: 1.5 }, gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', sm: conRevisar ? 'repeat(6, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', md: `repeat(${conRevisar ? 5 : 4}, minmax(0, 1fr))` } }}>
        <ConAyuda ayuda={textoRecibido(r.parametros.recibido_viaticos)} tramo={arriba}>
          <Tesela etiqueta="Recibido" n={recibido} formato={dinero} nota={supuesto ? 'supuesto: falta anotarlo' : undefined} orden={0} sx={compacta} />
        </ConAyuda>
        <ConAyuda ayuda={`Lo reconocido: los comprobantes hasta el viático de cada día más la declaración jurada (${soles(liq.dj)}).`} tramo={arriba}>
          <Tesela etiqueta="Rendido" n={rendido} formato={dinero} parte={recibido > 0 ? parteDe(rendido, recibido) : undefined} orden={1} sx={compacta} />
        </ConAyuda>
        <ConAyuda ayuda="Lo recibido menos lo rendido." tramo={saldo}>
          <Tesela tinta etiqueta={liq.saldo < 0 ? 'Sobre lo recibido' : 'Saldo a devolver'} n={centimos(Math.abs(liq.saldo))} formato={dinero} orden={2} sx={compacta} />
        </ConAyuda>
        <ConAyuda ayuda={filtro && alFiltrar ? 'Ver todos' : desgloseComprobantes(cifras)} tramo={abajo}>
          <Tesela etiqueta={cifras.cuantos === 1 ? 'En 1 comprobante' : `En ${cifras.cuantos} comprobantes`} n={cifras.total} formato={dinero} orden={3} sx={compacta}
            alPulsar={alFiltrar && filtro ? () => alFiltrar(null) : undefined} />
        </ConAyuda>
        {conRevisar && (
          <ConAyuda ayuda={alFiltrar ? (revisando ? 'Quitar este filtro' : 'Ver solo estos') : 'Comprobantes con algo por revisar'} tramo={abajo}>
            <Tesela etiqueta="Por revisar" n={cifras.revisar.cuantos} nota={dinero(cifras.revisar.total)} alerta={hayError} aviso={!hayError && cifras.revisar.cuantos > 0} activa={revisando} orden={4} sx={compacta}
              alPulsar={alFiltrar ? () => alFiltrar(revisando ? null : { clase: 'revisar' }) : undefined} />
          </ConAyuda>
        )}
      </Box>
      {children && <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 1 }}>{children}</Box>}
    </Box>
  )
}
