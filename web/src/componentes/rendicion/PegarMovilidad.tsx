/**
 * La movilidad con ayuda de la IA (2026-11-10, formato `movilidad-rendicion`, prompt 28 de `06 legislativo`). Edison:
 * «un prompt que convierta las agendas de la semana en los tramos de la rendición con montos aproximados… con un solo
 * prompt llenar todas las movilidades diarias, una y otra vez, completando lo que falta».
 *
 * Tres pasos en la misma ventana: copiar el prompt (va con las actividades, el tope y los tramos ya registrados), pegar
 * la respuesta y ver día por día qué se pondrá. Los días vacíos, propuestos por el sistema o del prompt anterior vienen
 * marcados; los escritos a mano, no (se marcan solo si se quiere actualizarlos). Un día que pasa el tope se avisa y, por
 * omisión, baja al tope al aplicarse.
 */
import { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import LinearProgress from '@mui/material/LinearProgress'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import { api, PALETA } from '@qillqa/tiqsi'
import { copiarPromptCon, mensajePegado } from './apoyo'
import { diaCorto, soles, type Rendicion } from './modelo'

interface DiaPegado {
  fecha: string
  estado: 'vacio' | 'automatico' | 'prompt' | 'a_mano'
  estado_nombre: string
  fuera: boolean
  accion: 'poner' | 'dejar'
  tramos: { hora: string; desde: string; hasta: string; monto: number; actividad: string }[]
  total: number
  actual: number
  actuales: number
  pasa_tope: boolean
  tope: number
}
interface Lectura { dias: DiaPegado[]; tope_dj: number; observaciones: string[]; lectura: { avisos: string[] } }

export default function PegarMovilidad({ r, abierto, alCerrar, alAplicar }: {
  r: Rendicion
  abierto: boolean
  alCerrar: () => void
  alAplicar: (nueva: Rendicion, texto: string) => void
}) {
  const [texto, setTexto] = useState('')
  const [lectura, setLectura] = useState<Lectura | null>(null)
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [alTope, setAlTope] = useState(true)
  const [aviso, setAviso] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setTexto('')
    setLectura(null)
    setAviso(null)
    setAlTope(true)
  }, [abierto])

  const copiar = async () => {
    setOcupado(true)
    try {
      setAviso({ tipo: 'success', texto: await copiarPromptCon('movilidad-rendicion', `/api/rendiciones/${r.id}/movilidad/contexto-ia`) })
    } catch (e) {
      setAviso({ tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudo copiar.' })
    } finally {
      setOcupado(false)
    }
  }
  const leer = async () => {
    setOcupado(true)
    setAviso(null)
    try {
      const l = await api<Lectura>(`/api/rendiciones/${r.id}/movilidad/pegar`, { method: 'POST', body: JSON.stringify({ texto }) })
      setLectura(l)
      setMarcados(new Set(l.dias.filter((d) => d.accion === 'poner').map((d) => d.fecha)))
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajePegado(e) })
    } finally {
      setOcupado(false)
    }
  }
  const aplicar = async () => {
    setOcupado(true)
    try {
      const res = await api<{ rendicion: Rendicion; dias: number; tramos: number; recortados: string[] }>(`/api/rendiciones/${r.id}/movilidad/aplicar-pegado`, {
        method: 'POST', body: JSON.stringify({ texto, fechas: [...marcados], ajustar_tope: alTope }),
      })
      const recorte = res.recortados.length ? ` Bajaron al tope: ${res.recortados.map(diaCorto).join(', ')}.` : ''
      alAplicar(res.rendicion, `${res.tramos} tramo(s) en ${res.dias} día(s).${recorte}`)
    } catch (e) {
      setAviso({ tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudo aplicar.' })
    } finally {
      setOcupado(false)
    }
  }
  const alternar = (f: string) => { const s = new Set(marcados); if (s.has(f)) s.delete(f); else s.add(f); setMarcados(s) }
  const pasan = lectura?.dias.filter((d) => marcados.has(d.fecha) && d.pasa_tope) ?? []

  return (
    <Dialog open={abierto} onClose={alCerrar} fullWidth maxWidth="sm">
      <DialogTitle>Movilidad con ayuda de la IA</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: '8px !important' }}>
        {!lectura && (
          <>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ flex: 1, minWidth: 220 }}>
                1. Copie el prompt: va con las actividades de la semana, el tope y los tramos ya registrados.
              </Typography>
              <Button size="small" variant="outlined" startIcon={<ContentCopyOutlinedIcon fontSize="small" />} disabled={ocupado} onClick={() => void copiar()}>
                Copiar el prompt
              </Button>
            </Box>
            <Typography variant="body2">2. Péguelo en su IA (ChatGPT, Gemini, Claude…). 3. Pegue aquí lo que responda.</Typography>
            <TextField multiline minRows={6} maxRows={14} fullWidth value={texto} onChange={(e) => setTexto(e.target.value)}
              placeholder="La respuesta completa de la IA (el bloque que empieza con «tipo: movilidad-rendicion»)." />
          </>
        )}
        {ocupado && <LinearProgress />}
        {aviso && <Alert severity={aviso.tipo} sx={{ py: 0 }}>{aviso.texto}</Alert>}
        {lectura && (
          <>
            <Typography variant="caption" color="text.secondary">
              Se ponen los días marcados; un día escrito a mano se marca solo si quiere actualizarlo. Se puede deshacer.
            </Typography>
            {lectura.lectura.avisos.slice(0, 2).map((a) => <Alert key={a} severity="warning" sx={{ py: 0 }}>{a}</Alert>)}
            {lectura.dias.map((d) => (
              <Box key={d.fecha} onClick={() => !d.fuera && alternar(d.fecha)}
                sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', p: 1, borderRadius: 1.5, border: '1px solid',
                  borderColor: marcados.has(d.fecha) ? 'primary.main' : 'divider', cursor: d.fuera ? 'default' : 'pointer', opacity: d.fuera ? 0.6 : 1 }}>
                <Checkbox size="small" checked={marcados.has(d.fecha)} disabled={d.fuera} sx={{ p: 0.25 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>{diaCorto(d.fecha)}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: d.pasa_tope ? PALETA.error : undefined }}>{soles(d.total)}</Typography>
                  </Box>
                  <Typography variant="caption" component="div" sx={{ color: d.estado === 'a_mano' ? PALETA.avisoOscuro : 'text.secondary' }}>
                    {d.fuera ? 'Fuera de la comisión: no se pone.'
                      : d.estado === 'vacio' ? 'Sin tramos: se completa.'
                        : `${d.estado_nombre} (${d.actuales} tramo(s), ${soles(d.actual)})${d.estado === 'a_mano' ? ': se deja, salvo que lo marque.' : ': se actualiza.'}`}
                    {d.pasa_tope && <Box component="span" sx={{ color: PALETA.error }}> Pasa el tope de {soles(d.tope)}.</Box>}
                  </Typography>
                  {d.tramos.map((t, i) => (
                    <Typography key={i} variant="caption" component="div" color="text.secondary" noWrap>
                      {t.hora || '—'} · {t.desde} → {t.hasta} · {soles(t.monto)}
                    </Typography>
                  ))}
                </Box>
              </Box>
            ))}
            {pasan.length > 0 && (
              <FormControlLabel sx={{ mr: 0 }} control={<Switch size="small" checked={alTope} onChange={(e) => setAlTope(e.target.checked)} />}
                label={<Typography variant="body2">Bajar al tope {pasan.length === 1 ? 'el día que lo pasa' : `los ${pasan.length} días que lo pasan`}</Typography>} />
            )}
            {lectura.observaciones.length > 0 && (
              <Typography variant="caption" color="text.secondary" component="div">La IA dice: {lectura.observaciones.slice(0, 4).join(' · ')}</Typography>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        {lectura && <Button onClick={() => setLectura(null)}>Volver a pegar</Button>}
        <Box sx={{ flex: 1 }} />
        <Button onClick={alCerrar}>Cancelar</Button>
        {lectura
          ? <Button variant="contained" disabled={ocupado || marcados.size === 0} onClick={() => void aplicar()}>Poner {marcados.size} día(s)</Button>
          : <Button variant="contained" disabled={ocupado || !texto.trim()} onClick={() => void leer()}>Leer</Button>}
      </DialogActions>
    </Dialog>
  )
}
