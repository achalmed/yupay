/**
 * RENDICIÓN DE CUENTAS — la lista (2026-10-18; backend/app/api/rendiciones.py, `docs/arquitectura.md` §32).
 *
 * Cada quien ve sus rendiciones; el administrador puede ver todas, el resumen del despacho y los
 * parámetros. Celular primero: una tarjeta por COMISIÓN (2026-10-18: «la lista parece duplicada») con su
 * semana, fechas, avance, plazo y estado común, y dentro una fila por comisionado —con su nombre siempre,
 * también el propio— con lo rendido, el saldo, su avance y lo que falta. El plazo no se muestra en una
 * rendición presentada, observada o cerrada.
 *
 * 2026-12-13 (Edison, con paneles de ejemplo a la vista; en neutros): la lista tiene su título con una línea de contexto
 * (cuántas, cuántas abiertas, cuánto falta rendir); las tarjetas entran una tras otra y se levantan al pasar el cursor; cada
 * comisionado lleva la barra de lo rendido frente a lo recibido, en tinta. Lo por corregir y lo pendiente van en la línea
 * tenue, con color solo en lo que hay que atender (antes, pastillas).
 *
 * 2026-12-13, el mosaico (Edison: «cada módulo de acuerdo a su realidad»): aquí la realidad es dinero contra lo recibido.
 * La franja lleva el título, las cifras de la lista y la barra del módulo; la pieza en tinta es lo que falta RENDIR, con
 * su desglose (recibido, rendido, vencido, observado) sumado de las mismas filas que pinta la lista; al lado, cuatro
 * teselas que filtran (abiertas, vencidas, por corregir, observadas). Cada comisión es una ficha que pasa a tinta al
 * acercar el cursor. `resumenLista` y `filtrarLista` hacen las cuentas: lo que dice una cifra es lo que queda al tocarla.
 *
 * Consulta: `?nueva=1` abre el alta; `?semana=<id>` (desde la Semana de representación) abre la suya o el
 * alta con esa semana; `?ver=todas|resumen`; `?parametros=1` (administrador); `?pegar=<id de mensaje>`
 * (chat) lleva el resultado del prompt a la rendición abierta.
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import useMediaQuery from '@mui/material/useMediaQuery'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { api, ErrorApi } from '@qillqa/tiqsi'
import { CURVA, DURA, FICHA, FilaTeselas, FranjaTitulo, PALETA, TarjetaTinta, Tesela, VacioFicha, aTinta, entrada } from '@qillqa/tiqsi'
import { hoyIso } from '../componentes/rendicion/apoyo'
import { textoDeMensaje } from '../componentes/rendicion/apoyo'
import { Marco } from '@qillqa/tiqsi'
import { BarraModulo } from '@qillqa/tiqsi'
import { BotonAyuda } from '@qillqa/tiqsi'
import NuevaRendicion from '../componentes/rendicion/NuevaRendicion'
import ResumenDespacho from '../componentes/rendicion/ResumenDespacho'
import ParametrosDespacho from '../componentes/rendicion/ParametrosDespacho'
import { COLOR_ESTADO } from '../componentes/rendicion/estilo'
import { agruparPorComision, avanceDinero, centimos, correPlazo, diaCorto, ESTADOS, soles, textoAvance, textoAvanceComision, textoPlazo, type FilaLista, type GrupoComision } from '../componentes/rendicion/modelo'

type Aviso = { tipo: 'success' | 'error' | 'info'; texto: string }

const QUIETO = '@media (prefers-reduced-motion: reduce)'
const RIEL = 'rgba(127, 127, 127, .3)'
const VELO = 'rgba(127, 127, 127, .18)'
const dinero = (c: number) => soles(c / 100)

/** El filtro puesto sobre la lista: lo pone una tesela (o una fila de la pieza en tinta) y lo quita el mismo toque. */
type FiltroLista = 'abiertas' | 'vencidas' | 'corregir' | 'observadas'
const NOMBRE_FILTRO: Record<FiltroLista, [string, string]> = {
  abiertas: ['abierta', 'abiertas'], vencidas: ['vencida', 'vencidas'], corregir: ['por corregir', 'por corregir'], observadas: ['observada', 'observadas'],
}
const esAbierta = (f: FilaLista) => f.estado === 'borrador' || f.estado === 'lista' || f.estado === 'observada'
/** Vencida como la pinta su ficha: corre el plazo y ya pasó. */
const esVencida = (f: FilaLista, hoy: string) => correPlazo(f.estado) && Boolean(f.limite && hoy > f.limite)

function filtrarLista(filas: FilaLista[], filtro: FiltroLista | null, hoy: string): FilaLista[] {
  if (filtro === 'abiertas') return filas.filter(esAbierta)
  if (filtro === 'vencidas') return filas.filter((f) => esVencida(f, hoy))
  if (filtro === 'corregir') return filas.filter((f) => esAbierta(f) && f.errores > 0)
  if (filtro === 'observadas') return filas.filter((f) => f.estado === 'observada')
  return filas
}

/** Las cuentas de la lista, en CÉNTIMOS y sumadas de las mismas filas que se pintan. El dinero es el de las abiertas
 *  (lo presentado y lo cerrado ya no está por rendir). `cuadra`: lo recibido menos lo rendido da lo que falta. */
function resumenLista(filas: FilaLista[], hoy: string) {
  const suma = (fs: FilaLista[], de: (f: FilaLista) => number) => fs.reduce((s, f) => s + de(f), 0)
  const falta = (f: FilaLista) => Math.max(0, centimos(f.saldo))
  const abiertas = filas.filter(esAbierta)
  const vencidas = filtrarLista(filas, 'vencidas', hoy)
  const observadas = filtrarLista(filas, 'observadas', hoy)
  const corregir = filtrarLista(filas, 'corregir', hoy)
  const recibido = suma(abiertas, (f) => centimos(f.recibido))
  const rendido = suma(abiertas, (f) => centimos(f.reconocido))
  const porRendir = suma(abiertas, falta)
  const sobre = suma(abiertas, (f) => Math.max(0, -centimos(f.saldo)))
  return {
    total: filas.length, abiertas: abiertas.length, vencidas: vencidas.length, observadas: observadas.length, corregir: corregir.length,
    comisiones: agruparPorComision(abiertas).length, errores: suma(corregir, (f) => f.errores),
    recibido, rendido, porRendir, sobre, vencido: suma(vencidas, falta), observado: suma(observadas, falta),
    cuadra: recibido > 0 && rendido >= 0 && recibido - rendido === porRendir - sobre,
  }
}

/** La barra fina de lo rendido frente a lo recibido: toma el color de la letra (vale sobre papel y sobre tinta). */
function BarraFina({ fraccion, etiqueta }: { fraccion: number; etiqueta: string }) {
  return (
    <Box role="img" aria-label={etiqueta} sx={{ height: 4, borderRadius: 2, bgcolor: RIEL, overflow: 'hidden' }}>
      <Box sx={{ height: '100%', width: `${Math.min(1, Math.max(0, fraccion)) * 100}%`, borderRadius: 2, bgcolor: 'currentColor', transformOrigin: 'left center',
        '@keyframes yupay-lista-crece': { from: { transform: 'scaleX(0)' } }, animation: `yupay-lista-crece ${DURA.cuenta}ms ${CURVA} backwards`, [QUIETO]: { animation: 'none' } }} />
    </Box>
  )
}

/** La ficha de una comisión: papel, y tinta al acercar el cursor (lo que avisa con color hereda entonces el de la letra:
 *  sobre tinta el rojo no se lee; sigue en negrita). */
const fichaComision = {
  ...FICHA, ...aTinta, overflow: 'hidden',
  '@media (hover: hover)': {
    ...aTinta['@media (hover: hover)'],
    '&:hover .ficha-alerta, &:focus-within .ficha-alerta': { color: 'inherit' },
  },
} as const
const nota = { color: 'text.secondary' } as const

/**
 * Una COMISIÓN (2026-10-18, Edison: «la lista parece duplicada: dos tarjetas de la SR-02»): la cabecera con la
 * semana, las fechas, el avance y el estado común; dentro, una fila por comisionado con su nombre (siempre,
 * también el propio), lo rendido, el saldo, su avance y lo pendiente. Celular primero: dos renglones por fila.
 * El estado va en letra, con su punto: el color queda para lo que hay que atender.
 */
function TarjetaComision({ g, hoy, orden, alAbrir }: { g: GrupoComision; hoy: string; orden: number; alAbrir: (id: number) => void }) {
  const plazo = g.limite ? textoPlazo(g.limite, hoy, 'borrador') : ''
  const vencida = Boolean(g.limite && hoy > g.limite)
  const titulo = g.semana ? `${g.semana.codigo} · ${g.semana.tema}` : `Comisión de servicio${g.lugar ? ` · ${g.lugar}` : ''}`
  const varios = g.filas.length > 1
  const contexto = [g.inicio ? `${diaCorto(g.inicio)} al ${diaCorto(g.fin)}` : 'Sin fechas', g.semana && g.lugar ? g.lugar : '', g.filas.length === 1 ? '1 persona' : `${g.filas.length} personas`].filter(Boolean).join(' · ')
  const estado = (e: FilaLista['estado'], texto: string) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, flexShrink: 0, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>
      <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: COLOR_ESTADO[e] }} />
      <Box component="span" className={e === 'observada' ? 'ficha-alerta' : 'ficha-nota'} sx={{ color: e === 'observada' ? PALETA.error : 'text.secondary' }}>{texto}</Box>
    </Box>
  )
  return (
    <Box sx={{ ...fichaComision, ...entrada(orden) }}>
      <Box sx={{ px: 2, pt: 1.75, pb: 1.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Typography sx={{ fontSize: 15, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflowWrap: 'anywhere', fontWeight: 600, flex: 1, minWidth: 0, lineHeight: 1.35, letterSpacing: '-0.01em' }} title={titulo}>{titulo}</Typography>
          {g.estadoComun && <Box sx={{ pt: '3px' }}>{estado(g.estadoComun, ESTADOS[g.estadoComun])}</Box>}
        </Box>
        <Typography component="div" className="ficha-nota" sx={{ ...nota, mt: 0.25, fontSize: 12 }}>{contexto}</Typography>
        {((varios && g.avance.total > 0) || plazo) && (
          <Typography component="div" className="ficha-nota" sx={{ ...nota, mt: 0.5, fontSize: 12 }}>
            {/* El avance de la comisión solo si son varios: con una persona, ya lo dice su fila. */}
            {varios && g.avance.total > 0 && textoAvanceComision(g.avance)}{varios && g.avance.total > 0 && plazo ? ' · ' : ''}
            {plazo && <Box component="span" className={vencida ? 'ficha-alerta' : undefined} sx={vencida ? { color: PALETA.error, fontWeight: 600 } : undefined}>{plazo}</Box>}
          </Typography>
        )}
      </Box>
      {g.filas.map((r) => {
        const porHacer = [r.errores > 0 ? { t: `${r.errores} por corregir`, c: PALETA.error } : null, (r.pendientes ?? 0) > 0 ? { t: r.pendientes === 1 ? '1 pendiente' : `${r.pendientes} pendientes`, c: PALETA.avisoOscuro } : null].filter(Boolean) as { t: string; c: string }[]
        return (
          <ButtonBase key={r.id} onClick={() => alAbrir(r.id)} focusRipple data-ruta={`/rendiciones/${r.id}`}
            sx={{ display: 'block', width: '100%', textAlign: 'left', px: 2, py: 1.25, borderTop: '1px solid', borderColor: RIEL, color: 'inherit',
              transition: `background-color ${DURA.toque}ms`, '&:hover, &:focus-visible': { bgcolor: VELO }, [QUIETO]: { transition: 'none' } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" sx={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflowWrap: 'anywhere', fontWeight: 600, flex: 1, minWidth: 0 }} title={r.comisionado}>{r.comisionado || 'Sin comisionado'}</Typography>
              {!g.estadoComun && estado(r.estado, r.etiqueta_estado)}
              <Typography variant="caption" className="ficha-nota" sx={{ ...nota, flexShrink: 0 }}>{r.codigo}</Typography>
              <ChevronRightIcon className="ficha-nota" sx={{ ...nota, fontSize: 18, flexShrink: 0 }} />
            </Box>
            {/* El avance en dinero: lo rendido frente a lo recibido; el saldo, lo que falta rendir o devolver. */}
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.75, mb: 0.5, fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                <Box component="b" sx={{ fontWeight: 600 }}>{soles(r.reconocido)}</Box> <Box component="span" className="ficha-nota" sx={nota}>de {soles(r.recibido)}</Box>
              </Box>
              <Box component="span" sx={{ flexShrink: 0 }}><Box component="span" className="ficha-nota" sx={nota}>saldo</Box> <Box component="b" sx={{ fontWeight: 600 }}>{soles(r.saldo)}</Box></Box>
            </Box>
            <BarraFina fraccion={avanceDinero(r)} etiqueta={`Rendido ${soles(r.reconocido)} de ${soles(r.recibido)}`} />
            {(r.avance || porHacer.length > 0) && (
              <Typography component="div" className="ficha-nota" sx={{ ...nota, mt: 0.75, fontSize: 12 }}>
                {r.avance && textoAvance(r.avance).texto}
                {porHacer.map((x, i) => <Box component="span" key={x.t}>{i > 0 || r.avance ? ' · ' : ''}<Box component="span" className="ficha-alerta" sx={{ color: x.c, fontWeight: 600 }}>{x.t}</Box></Box>)}
              </Typography>
            )}
          </ButtonBase>
        )
      })}
    </Box>
  )
}

export default function Rendiciones() {
  const navegar = useNavigate()
  const [consulta, setConsulta] = useSearchParams()
  const [filas, setFilas] = useState<FilaLista[] | null>(null)
  const [admin, setAdmin] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [nueva, setNueva] = useState<{ semana?: number; usuario?: number } | null>(null)
  const [textoPegar, setTextoPegar] = useState('')
  const [filtro, setFiltro] = useState<FiltroLista | null>(null)
  const ver = consulta.get('ver') === 'todas' || consulta.get('ver') === 'resumen' ? consulta.get('ver')! : 'mias'
  const hoy = hoyIso()

  const cargar = useCallback(async () => {
    try {
      const r = await api<{ rendiciones: FilaLista[]; admin: boolean; yo: number }>(`/api/rendiciones${ver === 'todas' ? '?todas=true' : ''}`)
      setFilas(r.rendiciones)
      setAdmin(r.admin)
      return r.rendiciones
    } catch (e) {
      setFilas([])
      setAviso({ tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudo cargar la lista.' })
      return []
    }
  }, [ver])
  useEffect(() => { void cargar() }, [cargar])

  const quitar = (clave: string) => {
    const c = new URLSearchParams(consulta)
    c.delete(clave)
    setConsulta(c, { replace: true })
  }

  // ?nueva=1 · ?semana=<id> · ?pegar=<id de mensaje>
  useEffect(() => {
    if (consulta.get('nueva') === '1') {
      setNueva({})
      quitar('nueva')
    }
    const semana = Number(consulta.get('semana') ?? '')
    if (semana) {
      quitar('semana')
      api<{ mia: number | null }>(`/api/rendiciones/semana/${semana}/equipo`)
        .then((r) => (r.mia ? navegar(`/rendiciones/${r.mia}`) : setNueva({ semana })))
        .catch(() => setNueva({ semana }))
    }
    const mid = Number(consulta.get('pegar') ?? '')
    if (mid) {
      quitar('pegar')
      textoDeMensaje(mid).then(async (texto) => {
        const abiertas = (await cargar()).filter((f) => ['borrador', 'observada', 'lista'].includes(f.estado))
        if (abiertas.length === 1) navegar(`/rendiciones/${abiertas[0].id}?ver=comprobantes`, { state: { textoPegar: texto } })
        else {
          setTextoPegar(texto)
          setAviso({ tipo: 'info', texto: 'Elija la rendición donde van estos comprobantes.' })
        }
      }).catch(() => setAviso({ tipo: 'error', texto: 'No se pudo traer el mensaje del chat; pegue el texto en la rendición.' }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consulta])

  const abrir = (id: number) => navegar(`/rendiciones/${id}`, textoPegar ? { state: { textoPegar } } : undefined)
  const todas = filas ?? []
  const cifras = resumenLista(todas, hoy)
  // Un filtro que se quedó sin filas (se presentó la última vencida) deja de estar puesto.
  const puesto = filtro && filtrarLista(todas, filtro, hoy).length > 0 ? filtro : null
  const vistas = filtrarLista(todas, puesto, hoy)
  const grupos = agruparPorComision(vistas)
  const abiertos = grupos.filter((g) => g.abierta)
  const cerrados = grupos.filter((g) => !g.abierta)
  const alternar = (f: FiltroLista) => setFiltro(puesto === f ? null : f)
  const tesela = (f: FiltroLista, n: number) => ({
    n, activa: puesto === f, alPulsar: n > 0 ? () => alternar(f) : undefined,
    titulo: n > 0 ? (puesto === f ? 'Quitar este filtro' : 'Ver solo estas') : undefined,
  })
  const rejilla = { display: 'grid', gap: { xs: 1.5, sm: 2 }, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', alignItems: 'start' } as const
  const enLista = ver !== 'resumen'
  // En el celular la pieza en tinta va breve (la cifra y, en una línea, lo rendido frente a lo recibido): con sus filas
  // empujaba la lista fuera de la primera pantalla. Lo vencido y lo observado quedan en las teselas de debajo.
  const angosta = useMediaQuery('(max-width:599.95px)')
  const abiertasTexto = cifras.abiertas === 0 ? 'Ninguna rendición abierta' : `En ${cifras.abiertas === 1 ? '1 rendición abierta' : `${cifras.abiertas} rendiciones abiertas`}`

  return (
    <Marco modulo="rendicion" fondo={PALETA.fondo}>
      <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: { xs: 1.5, sm: 2.5 }, maxWidth: 1180, width: '100%', mx: 'auto', display: 'grid', gap: { xs: 1.5, sm: 2 } }}>
        {/* LA FRANJA: el título, las cifras de la lista (cuántas, cuántas abiertas, vencidas u observadas) y la barra del
            módulo, con la única acción rellena. En el resumen del despacho, solo el título y la barra. */}
        <FranjaTitulo titulo="Rendición de cuentas"
          nota={!enLista ? 'Resumen del despacho' : filas === null ? ' ' : undefined}
          vacio={enLista && filas !== null ? 'Aún no hay ninguna' : undefined}
          contexto={enLista && filas !== null && cifras.total > 0 ? [
            { n: cifras.total, texto: 'rendiciones', uno: 'rendición', siempre: true, alPulsar: puesto ? () => setFiltro(null) : undefined },
            { n: cifras.abiertas, texto: 'abiertas', uno: 'abierta' },
            { n: cifras.vencidas, texto: 'vencidas', uno: 'vencida', alerta: true },
            { n: cifras.observadas, texto: 'observadas', uno: 'observada', alerta: true },
          ] : undefined}>
          <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
            <BarraModulo mb={0}
              alActualizar={cargar}
              principal={
                <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={() => setNueva({})} sx={{ borderRadius: 999, whiteSpace: 'nowrap' }}>Nueva rendición</Button>
              }
              mas={[admin && { etiqueta: 'Parámetros del despacho', icono: <TuneOutlinedIcon fontSize="small" />, alPulsar: () => setConsulta({ parametros: '1' }) }]}
            >
              {admin && (
                <ToggleButtonGroup size="small" exclusive value={ver} onChange={(_, v) => v && setConsulta(v === 'mias' ? {} : { ver: v }, { replace: true })}>
                  <ToggleButton value="mias">Mías</ToggleButton>
                  <ToggleButton value="todas">Todas</ToggleButton>
                  <ToggleButton value="resumen">Resumen</ToggleButton>
                </ToggleButtonGroup>
              )}
              <BotonAyuda titulo="Rendición de cuentas">
                Registre sus comprobantes (foto o PDF), revise la movilidad (es la misma para todos los que viajaron juntos: lo
                que uno registra lo ve el otro) y genere los Anexos 3 y 4 listos para firmar. Puede hacer la suya o, como
                encargado, las de toda la comisión (elija el comisionado al crearla). Los controles avisan lo que falta.
              </BotonAyuda>
            </BarraModulo>
          </Box>
        </FranjaTitulo>

        {textoPegar && <Alert severity="info" sx={{ borderRadius: '16px' }} onClose={() => setTextoPegar('')}>Tiene comprobantes del chat por agregar: abra la rendición.</Alert>}
        {filas === null && <LinearProgress sx={{ borderRadius: 2 }} />}

        {!enLista ? (
          <ResumenDespacho alAbrir={abrir} alCrear={(semana, usuario) => setNueva({ semana, usuario })} />
        ) : (
          <>
            {filas?.length === 0 && (
              <Box sx={FICHA}>
                <VacioFicha icono={<ReceiptLongOutlinedIcon />} titulo="Aún no hay rendiciones" texto="Cree la suya con los datos de la comisión; los comprobantes se agregan después."
                  accion={<Button onClick={() => setNueva({})}>Nueva rendición</Button>} />
              </Box>
            )}
            {/* EL DINERO: en tinta, lo que falta rendir de las abiertas, con su desglose (solo si cuadra con las filas);
                al lado, las cuentas de la lista, que la filtran. */}
            {cifras.total > 0 && (
              <Box sx={{ display: 'grid', gap: { xs: 1.5, sm: 2 }, alignItems: 'stretch', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.3fr) minmax(0, 1fr)' } }}>
                <TarjetaTinta horizontal orden={1} titulo="Por rendir" formato={dinero} cifra={cifras.porRendir}
                  nota={angosta && cifras.cuadra ? `${dinero(cifras.rendido)} rendido de ${dinero(cifras.recibido)}` : abiertasTexto}
                  total={cifras.recibido}
                  filas={cifras.cuadra && !angosta ? [
                    { texto: 'Recibido', n: cifras.recibido, formato: dinero, titulo: 'Lo recibido en las rendiciones abiertas' },
                    { texto: 'Rendido', n: cifras.rendido, formato: dinero, titulo: 'Lo reconocido hasta ahora en las rendiciones abiertas' },
                    cifras.sobre > 0 && { texto: 'Sobre lo recibido', n: cifras.sobre, formato: dinero, titulo: 'Lo rendido por encima de lo recibido' },
                    cifras.vencido > 0 && { texto: 'Vencido', n: cifras.vencido, formato: dinero, activa: puesto === 'vencidas', alPulsar: () => alternar('vencidas'), titulo: 'Lo que falta rendir con el plazo vencido' },
                    cifras.observado > 0 && { texto: 'Observado', n: cifras.observado, formato: dinero, activa: puesto === 'observadas', alPulsar: () => alternar('observadas'), titulo: 'Lo que falta rendir en las observadas' },
                  ] : []} />
                <FilaTeselas etiqueta="Filtrar la lista" sx={{ gridTemplateColumns: { md: 'repeat(2, minmax(0, 1fr))' }, gridAutoRows: { md: '1fr' } }}>
                  <Tesela etiqueta="Abiertas" orden={2} {...tesela('abiertas', cifras.abiertas)}
                    nota={cifras.abiertas > 0 ? (cifras.comisiones === 1 ? 'en 1 comisión' : `en ${cifras.comisiones} comisiones`) : undefined} />
                  <Tesela etiqueta="Vencidas" orden={3} alerta={cifras.vencidas > 0} {...tesela('vencidas', cifras.vencidas)}
                    nota={cifras.vencidas > 0 ? `${dinero(cifras.vencido)} por rendir` : 'ninguna fuera de plazo'} />
                  <Tesela etiqueta="Por corregir" orden={4} alerta={cifras.corregir > 0} {...tesela('corregir', cifras.corregir)}
                    nota={cifras.corregir > 0 ? (cifras.errores === 1 ? '1 control' : `${cifras.errores} controles`) : 'sin errores'} />
                  <Tesela etiqueta="Observadas" orden={5} alerta={cifras.observadas > 0} {...tesela('observadas', cifras.observadas)}
                    nota={cifras.observadas > 0 ? 'se subsanan en 72 horas' : 'ninguna'} />
                </FilaTeselas>
              </Box>
            )}
            {puesto && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary', px: 0.5 }}>
                Viendo <Box component="b" sx={{ color: 'text.primary', fontWeight: 600 }}>{vistas.length} {NOMBRE_FILTRO[puesto][vistas.length === 1 ? 0 : 1]}</Box> de {cifras.total}
                {' · '}<ButtonBase onClick={() => setFiltro(null)} sx={{ font: 'inherit', color: 'text.primary', fontWeight: 600, textDecoration: 'underline', verticalAlign: 'baseline', minHeight: 24, borderRadius: 1 }}>ver todas</ButtonBase>
              </Typography>
            )}
            {abiertos.length > 0 && (
              <Box sx={rejilla}>
                {abiertos.map((g, i) => <TarjetaComision key={g.clave} g={g} hoy={hoy} orden={i + 6} alAbrir={abrir} />)}
              </Box>
            )}
            {cerrados.length > 0 && (
              <Box>
                <Typography component="h3" sx={{ m: 0, fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em', mb: 1.25, mt: 0.5, px: 0.5 }}>Presentadas y cerradas</Typography>
                <Box sx={rejilla}>
                  {cerrados.map((g, i) => <TarjetaComision key={g.clave} g={g} hoy={hoy} orden={abiertos.length + i + 6} alAbrir={abrir} />)}
                </Box>
              </Box>
            )}
          </>
        )}
      </Box>

      <NuevaRendicion
        abierto={nueva !== null}
        semanaInicial={nueva?.semana}
        usuarioInicial={nueva?.usuario}
        admin={admin}
        alCerrar={() => setNueva(null)}
        alCrear={(id) => { setNueva(null); abrir(id) }}
        alExiste={(id) => { setNueva(null); setAviso({ tipo: 'info', texto: 'Ya tiene una rendición de esa semana: se abre.' }); abrir(id) }}
        alError={(e) => setAviso({ tipo: 'error', texto: e instanceof ErrorApi || e instanceof Error ? e.message : 'No se pudo crear.' })}
      />
      <ParametrosDespacho abierto={consulta.get('parametros') === '1'} alCerrar={() => quitar('parametros')} alGuardar={() => setAviso({ tipo: 'success', texto: 'Parámetros guardados.' })} />
      <Snackbar open={aviso !== null} autoHideDuration={5000} onClose={() => setAviso(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {aviso ? <Alert severity={aviso.tipo} variant="filled" onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
      </Snackbar>
    </Marco>
  )
}
