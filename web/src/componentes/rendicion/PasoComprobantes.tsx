/**
 * Paso «Comprobantes» (2026-10-18): boletas y facturas por día, con su foto. Entrada doble
 * (`ElegirEntrada`): con ayuda de la IA (pegar lo que leyó de las fotos) o a mano; y «Subir comprobantes»
 * (2026-10-18; antes «Subir fotos») para tomar todas las fotos o PDF primero desde el celular y completarlos
 * después (el pegado los llena en orden).
 * Cada día dice cuánto lleva de su viático; lo que tiene un control pendiente lleva su marca.
 *
 * 2026-12-13 (Edison, con paneles de ejemplo a la vista; en neutros): arriba, las cifras de la rendición, que llegan
 * contando (`CifrasRendicion`); al lado (arriba en una pantalla angosta), los topes con su barra y lo que lleva cada rubro.
 * Tocar «por revisar», un rubro o el nombre de un día deja solo esas filas, con el filtro puesto a la vista y lo que
 * suman; un toque lo quita. Cada día lleva la barra de su viático (comprobantes y declaración jurada frente a lo asignado);
 * lo que hay que revisar de un comprobante se lee en su fila, sin abrirlo, y los importes van alineados a la derecha.
 */
import { useEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import AddIcon from '@mui/icons-material/Add'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import { api, subirArchivo } from '@qillqa/tiqsi'
import { DURA, PALETA, entrada } from '@qillqa/tiqsi'
import { ElegirEntrada, hay } from '@qillqa/tiqsi'
import FormComprobante from './FormComprobante'
import PegarComprobantes from './PegarComprobantes'
import { colorNivel } from './estilo'
import { Seccion, Siguiente, useImagen, type PropsPaso } from './paso'
import CifrasRendicion from './CifrasRendicion'
import Topes, { FilaTope } from './Topes'
import { cifrasComprobantes, conceptoDe, diaCorto, filtrarComprobantes, lineasTope, mismoFiltro, numeroCorto, porDia, soles, sumaDe, textoFiltro, topeDelDia, type Comprobante, type Control, type FiltroComprobantes, type Rendicion } from './modelo'

/** El texto del control sin el nombre del comprobante (ya está en la fila): «Está dos veces.». */
function sinNombre(texto: string, nombre: string): string {
  if (!texto.startsWith(nombre)) return texto
  const resto = texto.slice(nombre.length).replace(/^[:\s]+/, '')
  return resto.charAt(0).toUpperCase() + resto.slice(1)
}

function Miniatura({ rid, c }: { rid: number; c: Comprobante }) {
  const esPdf = c.archivo.endsWith('.pdf')
  const url = useImagen(c.archivo && !esPdf ? `/api/rendiciones/${rid}/comprobantes/${c.id}/archivo` : null)
  return (
    <Box sx={{ width: 44, height: 56, borderRadius: 1, flexShrink: 0, overflow: 'hidden', bgcolor: PALETA.superficieMedia, display: 'grid', placeItems: 'center' }}>
      {url ? <Box component="img" src={url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : esPdf ? <PictureAsPdfOutlinedIcon sx={{ color: PALETA.textoTenue }} /> : <ReceiptOutlinedIcon sx={{ color: PALETA.apagado }} />}
    </Box>
  )
}

/** Una fila de la lista: su foto, qué es, de quién, lo que tiene por revisar (legible sin abrir) y el importe a la derecha. */
function Fila({ rid, c, controles, alAbrir }: { rid: number; c: Comprobante; controles: Control[]; alAbrir: () => void }) {
  // Lo grave primero; dos renglones a la vista y el resto contado.
  const orden = [...controles].sort((a, b) => Number(b.nivel === 'error') - Number(a.nivel === 'error'))
  const sinDatos = !c.numero && !c.importe
  return (
    <ButtonBase onClick={alAbrir} focusRipple
      sx={{ display: 'flex', width: '100%', gap: 1.25, alignItems: 'center', textAlign: 'left', py: 1, px: 1, borderRadius: 1.5, position: 'relative',
        transition: `background-color ${DURA.toque}ms`, '&:hover, &:focus-visible': { bgcolor: PALETA.velo },
        // La raya entre filas va dentro del margen: la fila redondeada no la tuerce.
        '&::before': { content: '""', position: 'absolute', top: 0, left: 8, right: 8, height: '1px', bgcolor: 'divider' } }}>
      <Miniatura rid={rid} c={c} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{sinDatos ? 'Foto por completar' : numeroCorto(c)}</Typography>
        <Typography variant="caption" color="text.secondary" component="div" noWrap>
          {sinDatos && c.nota ? c.nota.replace(/^Archivo:\s*/, '') : <>{conceptoDe(c.concepto)}{c.proveedor ? ` · ${c.proveedor}` : ''}</>}
        </Typography>
        {orden.slice(0, 2).map((x, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, mt: 0.25 }}>
            <Box component="span" aria-hidden sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: colorNivel(x.nivel), flexShrink: 0, transform: 'translateY(-1px)' }} />
            <Typography sx={{ fontSize: 12, color: colorNivel(x.nivel), lineHeight: 1.35, minWidth: 0 }}>{sinNombre(x.texto, c.documento)}</Typography>
          </Box>
        ))}
        {orden.length > 2 && <Typography sx={{ fontSize: 12, color: 'text.secondary', pl: 1.5 }}>y {orden.length - 2} más</Typography>}
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0, minWidth: 76, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: sinDatos ? 'text.disabled' : 'text.primary' }}>{soles(c.importe)}</Typography>
    </ButtonBase>
  )
}

export default function PasoComprobantes({ r, setR, recargar, avisar, ir, soloLectura, textoPegar, alConsumirPegar }: PropsPaso & { textoPegar?: string; alConsumirPegar?: () => void }) {
  const [ancla, setAncla] = useState<HTMLElement | null>(null)
  const [editando, setEditando] = useState<Comprobante | null | undefined>(undefined)   // undefined = cerrado; null = nuevo
  const [pegando, setPegando] = useState(false)
  const [textoInicial, setTextoInicial] = useState('')
  const fotos = useRef<HTMLInputElement | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [filtro, setFiltro] = useState<FiltroComprobantes | null>(null)

  useEffect(() => {
    if (!textoPegar) return
    setTextoInicial(textoPegar)
    setPegando(true)
    alConsumirPegar?.()
  }, [textoPegar, alConsumirPegar])

  const subirFotos = async (archivos: FileList | null) => {
    if (!archivos?.length) return
    setSubiendo(true)
    try {
      const datos = new FormData()
      Array.from(archivos).forEach((a) => datos.append('archivos', a))
      await subirArchivo(`/api/rendiciones/${r.id}/fotos`, datos)
      await recargar()
      avisar('success', `${archivos.length} comprobante(s) subidos. Complételos a mano o pegue lo que leyó la IA.`)
    } catch (e) {
      avisar('error', e instanceof Error ? e.message : 'No se pudieron subir.')
    } finally {
      setSubiendo(false)
      if (fotos.current) fotos.current.value = ''
    }
  }

  const porRef = (id: number) => r.controles.filter((x) => x.ref === `comprobante:${id}`)
  const dia = new Map(r.liquidacion.dias.map((d) => [d.fecha, d]))
  // Las cifras se suman de las filas; el filtro puesto (lo por revisar, un rubro o un día) deja solo las suyas.
  const cifras = cifrasComprobantes(r.comprobantes, r.dias, r.controles)
  const visibles = filtrarComprobantes(r.comprobantes, filtro, r.controles)
  const alternar = (f: FiltroComprobantes) => setFiltro(mismoFiltro(filtro, f) ? null : f)
  const sinDatos = visibles.filter((c) => !c.numero && !c.importe)
  const conDatos = visibles.filter((c) => c.numero || c.importe)
  const deViatico = conDatos.filter((c) => !['pasaje_terrestre', 'otro_recurso'].includes(c.concepto))
  const otrasSecciones = conDatos.filter((c) => ['pasaje_terrestre', 'otro_recurso'].includes(c.concepto))
  const liq = r.liquidacion
  // «Se entregaron en físico» (2026-10-18): la foto deja de faltar en los controles.
  const enFisico = ['si', 'sí'].includes(String(r.datos_propios.en_fisico ?? '').toLowerCase())
  const cambiarFisico = async (v: boolean) => {
    try {
      setR(await api<Rendicion>(`/api/rendiciones/${r.id}`, { method: 'PUT', body: JSON.stringify({ datos: { en_fisico: v ? 'si' : '' } }) }))
    } catch (e) { avisar('error', e instanceof Error ? e.message : 'No se pudo guardar.') }
  }

  return (
    <>
      {!soloLectura && (
        <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={(e) => (hay('ElegirEntrada') ? setAncla(e.currentTarget) : setEditando(null))}>Agregar</Button>
          <Button variant="outlined" startIcon={<AddAPhotoOutlinedIcon />} disabled={subiendo} onClick={() => fotos.current?.click()}>{subiendo ? 'Subiendo…' : 'Subir comprobantes'}</Button>
          <input ref={fotos} hidden type="file" multiple accept="image/*,application/pdf" onChange={(e) => void subirFotos(e.target.files)} />
        </Box>
      )}
      <CifrasRendicion r={r} cifras={cifras} filtro={filtro} alFiltrar={setFiltro}>
        <FormControlLabel sx={{ mr: 0, ml: 'auto', '& .MuiFormControlLabel-label': { fontSize: 13, color: 'text.secondary' } }}
          control={<Switch size="small" checked={enFisico} disabled={soloLectura} onChange={(e) => void cambiarFisico(e.target.checked)} />}
          label="Entregados en físico (sin foto)" />
      </CifrasRendicion>

      {/* Al lado en una pantalla ancha y arriba en una angosta (un panel de la vista dividida incluido): el orden lo da
          el ancho que hay, no el de la ventana. */}
      <Box sx={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 1.5, alignItems: 'flex-start' }}>
        <Box sx={{ flex: '1 1 300px', maxWidth: '100%', minWidth: 0, ...entrada(0) }}>
          <Seccion titulo="Topes" sx={{ mb: 0 }}>
            <Topes lineas={lineasTope(liq)} />
            {cifras.rubros.length > 0 && (
              <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>Por rubro</Typography>
                {cifras.rubros.map((x) => {
                  const puesto = filtro?.clase === 'concepto' && filtro.valor === x.v
                  return (
                    <ButtonBase key={x.v} focusRipple aria-pressed={puesto} title={puesto ? 'Quitar este filtro' : 'Ver solo estos'}
                      onClick={() => alternar({ clase: 'concepto', valor: x.v })}
                      sx={{ display: 'flex', width: 'calc(100% + 16px)', mx: -1, px: 1, gap: 1, alignItems: 'baseline', textAlign: 'left', minHeight: 32, borderRadius: 1.5,
                        bgcolor: puesto ? PALETA.veloMedio : 'transparent', transition: `background-color ${DURA.toque}ms`,
                        '&:hover, &:focus-visible': { bgcolor: puesto ? PALETA.veloFuerte : PALETA.velo } }}>
                      <Typography sx={{ fontSize: 13, fontWeight: puesto ? 600 : 400, minWidth: 0 }} noWrap>{x.t}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary', flex: 1 }}>{x.cuantos}</Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: puesto ? 600 : 400, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{soles(x.total / 100)}</Typography>
                    </ButtonBase>
                  )
                })}
              </Box>
            )}
          </Seccion>
        </Box>

        <Box sx={{ flex: '999 1 420px', minWidth: 0, maxWidth: '100%' }}>
          {filtro && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap', ...entrada(0) }}>
              <Chip label={textoFiltro(filtro)} onClick={() => setFiltro(null)} onDelete={() => setFiltro(null)} title="Quitar este filtro" sx={{ height: 28, fontWeight: 600 }} />
              <Typography sx={{ fontSize: 13, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{sumaDe(conDatos).texto}{sinDatos.length ? ` · ${sinDatos.length} foto(s) por completar` : ''}</Typography>
            </Box>
          )}
          {filtro && visibles.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>Ya no queda nada con este filtro.</Typography>
          )}

          {sinDatos.length > 0 && (
            <Seccion titulo={`Fotos por completar (${sinDatos.length})`} acciones={!soloLectura && <Button size="small" onClick={() => setPegando(true)}>Pegar lo que leyó la IA</Button>} sx={entrada(1)}>
              {sinDatos.map((c) => <Fila key={c.id} rid={r.id} c={c} controles={porRef(c.id)} alAbrir={() => setEditando(c)} />)}
            </Seccion>
          )}

          {porDia(deViatico, r.dias).map((g, i) => {
            const d = dia.get(g.fecha)
            const puesto = filtro?.clase === 'dia' && filtro.valor === g.fecha
            return (
              <Seccion key={g.fecha || 'sin'} sx={entrada(i + 1)}
                titulo={g.fecha ? (
                  <ButtonBase focusRipple aria-pressed={puesto} title={puesto ? 'Ver todos los días' : 'Ver solo este día'} onClick={() => alternar({ clase: 'dia', valor: g.fecha })}
                    sx={{ font: 'inherit', minHeight: 24, px: 0.75, mx: -0.75, borderRadius: 1, '&:hover, &:focus-visible': { bgcolor: PALETA.velo } }}>
                    {diaCorto(g.fecha)}
                  </ButtonBase>
                ) : 'Sin fecha'}
                acciones={g.fuera
                  ? <Chip size="small" variant="outlined" label="Fuera de la comisión" sx={{ color: PALETA.error, borderColor: PALETA.error }} />
                  : <Typography sx={{ fontSize: 13, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{sumaDe(g.filas).texto}</Typography>}>
                {!g.fuera && d && <Box sx={{ mb: 1 }}><FilaTope t={topeDelDia(d)} sinRotulo /></Box>}
                {g.filas.map((c) => <Fila key={c.id} rid={r.id} c={c} controles={porRef(c.id)} alAbrir={() => setEditando(c)} />)}
              </Seccion>
            )
          })}

          {otrasSecciones.length > 0 && (
            <Seccion titulo="Pasajes terrestres y otros recursos" sx={entrada(4)}
              acciones={<Typography sx={{ fontSize: 13, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{sumaDe(otrasSecciones).texto}</Typography>}>
              {otrasSecciones.map((c) => <Fila key={c.id} rid={r.id} c={c} controles={porRef(c.id)} alAbrir={() => setEditando(c)} />)}
            </Seccion>
          )}

          {r.comprobantes.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
              <ReceiptOutlinedIcon sx={{ fontSize: 40, color: PALETA.apagado }} />
              <Typography variant="body2">Aún no hay comprobantes. Tome las fotos o agréguelos.</Typography>
            </Box>
          )}
        </Box>
      </Box>
      <Siguiente ir={ir} a="movilidad" texto="Movilidad" />

      <ElegirEntrada
        ancla={ancla}
        alCerrar={() => setAncla(null)}
        tipo="comprobantes-gasto"
        etiquetaManual="Uno por uno"
        ayudaManual="Escriba los datos de cada comprobante y tome su foto."
        ayudaPrompt="Su IA lee las fotos de los comprobantes; pegue lo que responda y se agregan todos."
        alManual={() => setEditando(null)}
        alPrompt={() => { setTextoInicial(''); setPegando(true) }}
      />
      <FormComprobante
        r={r} comprobante={editando ?? null} abierto={editando !== undefined} soloLectura={soloLectura}
        alCerrar={() => setEditando(undefined)}
        alGuardar={(t) => { setEditando(undefined); void recargar(); avisar('success', t) }}
        alSerie={() => void recargar()}
      />
      <PegarComprobantes
        r={r} abierto={pegando} textoInicial={textoInicial}
        alCerrar={() => setPegando(false)}
        alAplicar={(nueva, t) => { setPegando(false); setR(nueva); avisar('success', t) }}
      />
    </>
  )
}
