/**
 * Las actividades de la semana en la rendición (2026-11-09; Edison: «que la agenda alimente sola la rendición, con un solo
 * lugar de verdad para cada actividad»).
 *
 * Vienen de la Semana de representación, que las toma de la Agenda: un evento de tipo «Semana de representación»,
 * confirmado o realizado, dentro del periodo, entra solo. Lo que quedó fuera se muestra con su motivo (una reunión en el
 * despacho de alguien que no viajó no se cuela, pero tampoco se esconde), y un confirmado que ya pasó sin marcarse como
 * realizado se avisa. Corregir el nombre, la hora o el lugar aquí lo corrige en la Agenda y en la Semana: no es una copia.
 *
 * El LUGAR arma la movilidad (2026-11-09; Edison: «que puedan poner el lugar o la dirección en la rendición y se
 * actualice en la agenda, y al revés»): los días que nadie trabajó (tramos sin monto, propuestos por el sistema) se
 * rearman solos con el lugar, la hora y el estado vigentes de las actividades; cancelar una reunión en la agenda la saca
 * de la ruta. Un día con montos no se toca: si una de sus actividades salió, se avisa aquí.
 */
import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { api, ListaCatalogo, type ItemCatalogo } from '@qillqa/tiqsi'
import { Seccion } from './paso'
import { diaCorto, type ActividadSemana, type Rendicion } from './modelo'

function FormActividad({ r, a, alCerrar, alGuardar }: { r: Rendicion; a: ActividadSemana | null; alCerrar: () => void; alGuardar: () => void }) {
  const [f, setF] = useState({ titulo: '', fecha: '', hora_inicio: '', hora_fin: '', lugar: '' })
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    if (a) setF({ titulo: a.titulo, fecha: a.fecha, hora_inicio: a.hora_inicio, hora_fin: a.hora_fin, lugar: a.lugar })
    setError('')
  }, [a])
  if (!a) return null
  const guardar = async () => {
    setOcupado(true)
    try {
      await api(`/api/rendiciones/${r.id}/actividades/${encodeURIComponent(a.codigo)}`, { method: 'PUT', body: JSON.stringify(f) })
      alGuardar()
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.') } finally { setOcupado(false) }
  }
  const poner = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value })
  return (
    <Dialog open onClose={alCerrar} fullWidth maxWidth="xs">
      <DialogTitle>Actividad {a.codigo} · {diaCorto(a.fecha)}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: '8px !important' }}>
        <Typography variant="caption" color="text.secondary">
          {a.evento ? 'Se corrige en la agenda y en la Semana de representación: es la misma actividad.' : 'Se corrige en la Semana de representación.'}
        </Typography>
        <TextField label="Nombre" value={f.titulo} onChange={poner('titulo')} size="small" multiline autoFocus />
        <TextField select label="Día" value={f.fecha} onChange={poner('fecha')} size="small"
          helperText="Cambiarlo la mueve en la agenda y en la Semana; los tramos sin montos se rearman en los dos días.">
          {[...new Set([...r.dias, a.fecha])].sort().map((d) => <MenuItem key={d} value={d}>{diaCorto(d)}</MenuItem>)}
        </TextField>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <TextField type="time" label="Inicio" value={f.hora_inicio} onChange={poner('hora_inicio')} size="small" InputLabelProps={{ shrink: true }} sx={{ flex: 1 }} />
          <TextField type="time" label="Fin" value={f.hora_fin} onChange={poner('hora_fin')} size="small" InputLabelProps={{ shrink: true }} sx={{ flex: 1 }} />
        </Box>
        <TextField label="Lugar o dirección" value={f.lugar} onChange={poner('lugar')} size="small" placeholder="Ej.: Local de la UGEL Huamanga, Jr. Lima 123"
          helperText="Se guarda también en la agenda. Con él se arman los tramos de movilidad del día que aún no tienen montos." />
        {error && <Typography variant="body2" color="error">{error}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={alCerrar}>Cancelar</Button>
        <Button variant="contained" disabled={!f.titulo.trim() || ocupado} onClick={() => void guardar()}>Guardar</Button>
      </DialogActions>
    </Dialog>
  )
}

export default function ActividadesSemana({ r, recargar, avisar, editable }: {
  r: Rendicion
  recargar: () => Promise<void>
  avisar: (tipo: 'success' | 'error' | 'info', texto: string) => void
  editable: boolean
}) {
  const [editar, setEditar] = useState<ActividadSemana | null>(null)
  if (!r.semana) return null
  const agenda = r.agenda_semana
  const fuera = agenda?.fuera ?? []
  const items: ItemCatalogo[] = [
    ...r.actividades.map((a) => ({
      clave: `a:${a.codigo}`,
      grupo: diaCorto(a.fecha),
      titulo: a.titulo || '(sin nombre)',
      descripcion: [a.hora_inicio && (a.hora_fin ? `${a.hora_inicio} a ${a.hora_fin}` : a.hora_inicio), a.lugar].filter(Boolean).join(' · '),
      meta: a.por_revisar ? 'Por revisar' : !a.lugar ? 'Sin lugar' : a.codigo,
    })),
    ...fuera.map((f) => ({
      clave: `f:${f.id}`,
      grupo: 'Quedaron fuera de la rendición',
      titulo: f.titulo,
      descripcion: `${diaCorto(f.fecha)} · ${f.motivo}`,
    })),
  ]
  const elegir = (i: ItemCatalogo) => {
    if (i.clave.startsWith('f:')) {
      avisar('info', 'Se incluye o se excluye desde la Semana de representación, en Actividades.')
      return
    }
    const a = r.actividades.find((x) => `a:${x.codigo}` === i.clave)
    if (a && editable) setEditar(a)
  }
  const revisar = agenda?.por_revisar ?? []
  const sinLugar = r.actividades.filter((a) => !a.lugar).length
  const huerfanos = r.tramos_huerfanos ?? []
  return (
    <Seccion titulo={`Actividades de la semana (${r.actividades.length})`}>
      {revisar.length > 0 && (
        <Alert severity="warning" sx={{ mb: 1, py: 0.25 }}>
          {revisar.length === 1 ? 'Una actividad confirmada ya pasó' : `${revisar.length} actividades confirmadas ya pasaron`} sin
          marcarse como realizadas: confírmelo en la Semana de representación antes de presentar.
        </Alert>
      )}
      {sinLugar > 0 && (
        <Alert severity="info" sx={{ mb: 1, py: 0.25 }}>
          {sinLugar === 1 ? 'Una actividad no tiene' : `${sinLugar} actividades no tienen`} lugar o dirección: tóquela{sinLugar === 1 ? '' : 's'} para
          ponerlo; mientras, su tramo usa el nombre de la actividad. Se guarda también en la agenda.
        </Alert>
      )}
      {huerfanos.length > 0 && (
        <Alert severity="warning" sx={{ mb: 1, py: 0.25 }}>
          {huerfanos.map((t) => `${diaCorto(t.fecha)} ${t.hora} ${t.desde} → ${t.hasta}`).join('; ')}: {huerfanos.length === 1 ? 'el tramo va' : 'los tramos van'} a
          una actividad que salió de la semana (cancelada o excluida). Como ese día ya tiene montos, no se quitó solo: quítelo o corríjalo en la movilidad.
        </Alert>
      )}
      {agenda && !agenda.automatica && (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1 }}>
          La agenda no alimenta esta semana: se apagó en la Semana de representación.
        </Typography>
      )}
      <ListaCatalogo items={items} alElegir={elegir} gruposCerrados buscar={false}
        vacio="La semana aún no tiene actividades: se agendan como «Semana de representación» y entran solas." />
      <FormActividad r={r} a={editar} alCerrar={() => setEditar(null)}
        alGuardar={() => { setEditar(null); void recargar(); avisar('success', 'Actividad corregida en la agenda y en la Semana.') }} />
    </Seccion>
  )
}
