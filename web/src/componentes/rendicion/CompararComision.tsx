/**
 * Revisión: COMPARAR a los comisionados de la misma comisión (2026-10-18, Edison: «una vista que compare lado a
 * lado a los comisionados: día por día, comprobantes por concepto, movilidad (la misma) y saldo; totales; y las
 * diferencias resaltadas. Sirve para la última revisión y ajuste, y para levantar observaciones de la oficina
 * que recibe»). Los datos, de `GET /api/rendiciones/{id}/comparar` (solo las rendiciones que la cuenta puede
 * ver); la comparación, pura, en `modelo.ts::compararComision`.
 *
 * En escritorio (≥ 900 px), una tabla con una columna por persona; más angosto, una tarjeta por concepto con el valor
 * de cada persona (2026-11-13). «Solo lo distinto» deja solo las filas que difieren.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { api } from '@qillqa/tiqsi'
import { PALETA } from '@qillqa/tiqsi'
import { COLOR_ESTADO } from './estilo'
import { Seccion } from './paso'
import { compararComision, diaCorto, valorComparar, type FilaComparar, type PersonaComparar, type Rendicion } from './modelo'

const marca = { bgcolor: PALETA.avisoFondo, color: PALETA.avisoOscuro, fontWeight: 600 }

export default function CompararComision({ r }: { r: Rendicion }) {
  const ancha = useMediaQuery(useTheme().breakpoints.up('md'))
  const navegar = useNavigate()
  const [datos, setDatos] = useState<{ personas: PersonaComparar[]; sin_acceso: string[] } | null>(null)
  const [soloDistinto, setSoloDistinto] = useState(false)
  const varios = r.comision.miembros.length > 1

  // Se vuelve a pedir cuando cambia esta rendición (cada guardado sube su versión) o la movilidad compartida.
  const huella = `${r.id}|${r.version}|${r.liquidacion.dj}|${r.comision.ultimo_cambio?.lote ?? ''}`
  useEffect(() => {
    if (!varios) return
    let vivo = true
    api<{ personas: PersonaComparar[]; sin_acceso: string[] }>(`/api/rendiciones/${r.id}/comparar`)
      .then((d) => vivo && setDatos(d))
      .catch(() => vivo && setDatos({ personas: [], sin_acceso: [] }))
    return () => { vivo = false }
  }, [huella, varios, r.id])

  const c = useMemo(() => (datos && datos.personas.length > 1 ? compararComision(datos.personas) : null), [datos])
  if (!varios) return null
  if (!datos) return <Seccion titulo="Comparar con la comisión"><LinearProgress /></Seccion>
  if (!c) {
    return datos.sin_acceso.length ? (
      <Seccion titulo="Comparar con la comisión">
        <Typography variant="body2" color="text.secondary">La rendición de {datos.sin_acceso.join(' y ')} la hace esa persona: solo ella, quien la hizo como encargado o Administración pueden compararla.</Typography>
      </Seccion>
    ) : null
  }
  const personas = datos.personas
  const ver = (f: FilaComparar) => !soloDistinto || f.difiere
  const nombres = personas.map((p) => p.comisionado)
  const resumen = c.diferencias
    ? `${c.diferencias} diferencia${c.diferencias === 1 ? '' : 's'} entre ${nombres.join(' y ')}.`
    : `Sin diferencias entre ${nombres.join(' y ')}.`

  const cabecera = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1 }}>
      <Typography variant="body2" sx={{ flex: 1, minWidth: 200, color: c.diferencias ? PALETA.avisoOscuro : 'text.secondary' }}>{resumen}</Typography>
      <FormControlLabel sx={{ mr: 0, '& .MuiFormControlLabel-label': { fontSize: 13, color: 'text.secondary' } }}
        control={<Switch size="small" checked={soloDistinto} onChange={(e) => setSoloDistinto(e.target.checked)} />} label="Solo lo distinto" />
    </Box>
  )

  if (ancha) {
    const celda = (f: FilaComparar, i: number) => (
      <td key={i} style={{ textAlign: 'right' }}>
        <Box component="span" sx={{ px: 0.75, py: 0.25, borderRadius: 1, ...(f.difiere ? marca : {}), fontWeight: f.fuerte ? 700 : f.difiere ? 600 : 400 }}>
          {valorComparar(f.valores[i], f.formato)}
        </Box>
        {f.cuantos && f.cuantos[i] > 1 && <Box component="span" sx={{ fontSize: 11, color: 'text.secondary', ml: 0.5 }}>({f.cuantos[i]})</Box>}
      </td>
    )
    const filas = (fs: FilaComparar[]) => fs.filter(ver).map((f) => (
      <tr key={f.clave}><td style={{ paddingLeft: 16 }}>{f.rotulo}</td>{personas.map((_, i) => celda(f, i))}</tr>
    ))
    return (
      <Seccion titulo="Comparar con la comisión">
        {cabecera}
        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, tableLayout: 'fixed',
          '& td, & th': { borderBottom: '1px solid', borderColor: 'divider', px: 1, py: 0.5 }, '& th': { color: 'text.secondary', fontWeight: 600, textAlign: 'right' } }}>
          <colgroup><col style={{ width: '34%' }} />{personas.map((p) => <col key={p.id} />)}</colgroup>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Concepto</th>
              {personas.map((p) => (
                <th key={p.id}>
                  <ButtonBase onClick={() => !p.propia && navegar(`/rendiciones/${p.id}?ver=revision`)} disabled={p.propia}
                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, borderRadius: 1, px: 0.5, maxWidth: '100%' }}>
                    <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: COLOR_ESTADO[p.estado], flexShrink: 0 }} />
                    <Box component="span" sx={{ color: 'text.primary', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.comisionado}</Box>
                    <Box component="span" sx={{ fontWeight: 400 }}>{p.codigo}{p.propia ? ' · esta' : ''}</Box>
                  </ButtonBase>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.dias.map((d) => {
              const visibles = d.filas.filter(ver)
              if (!visibles.length) return null
              return [
                <tr key={`t-${d.fecha}`}>
                  <td colSpan={personas.length + 1} style={{ background: PALETA.superficieTenue }}>
                    <b>{diaCorto(d.fecha)}</b>
                    {d.diferencias > 0 && <Box component="span" sx={{ ml: 1, fontSize: 12, color: PALETA.avisoOscuro }}>{d.diferencias} distinto{d.diferencias === 1 ? '' : 's'}</Box>}
                  </td>
                </tr>,
                ...filas(d.filas),
              ]
            })}
            {c.totales.some(ver) && (
              <tr><td colSpan={personas.length + 1} style={{ background: PALETA.superficieTenue }}><b>Totales</b></td></tr>
            )}
            {filas(c.totales)}
          </tbody>
        </Box>
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.75 }}>
          Resaltado: lo que no coincide. Entre paréntesis, cuántos comprobantes hay de ese concepto ese día. La movilidad es la misma para todos.
        </Typography>
      </Seccion>
    )
  }

  // Celular y tableta angosta (2026-11-13): una tarjeta por concepto con el valor de cada persona, una debajo de otra
  // (antes se alternaba entre personas y lo de los demás salía solo cuando difería): lado a lado, pero hacia abajo.
  const tarjetas = (fs: FilaComparar[]) => fs.filter(ver).map((f) => (
    <Box key={f.clave} sx={{ py: 0.75, borderTop: '1px solid', borderColor: 'divider' }}>
      <Typography variant="body2" sx={{ fontWeight: f.fuerte ? 700 : 600, mb: 0.25 }}>{f.rotulo}</Typography>
      {personas.map((p, j) => (
        <Box key={p.id} sx={{ display: 'flex', alignItems: 'baseline', gap: 1, py: 0.125 }}>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, minWidth: 0 }}>
            {p.comisionado}{f.cuantos && f.cuantos[j] > 1 ? ` (${f.cuantos[j]})` : ''}
          </Typography>
          <Box component="span" sx={{ px: 0.75, borderRadius: 1, fontSize: 14, fontVariantNumeric: 'tabular-nums', fontWeight: f.fuerte ? 700 : 400, ...(f.difiere ? marca : {}) }}>
            {valorComparar(f.valores[j], f.formato)}
          </Box>
        </Box>
      ))}
    </Box>
  ))
  return (
    <Seccion titulo="Comparar con la comisión">
      {cabecera}
      <Box sx={{ display: 'flex', flexDirection: 'column', mb: 1 }}>
        {personas.map((p) => (
          <ButtonBase key={p.id} onClick={() => !p.propia && navegar(`/rendiciones/${p.id}?ver=revision`)} disabled={p.propia}
            sx={{ justifyContent: 'flex-start', gap: 0.75, borderRadius: 1, px: 0.5, py: 0.5, textAlign: 'left' }}>
            <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: COLOR_ESTADO[p.estado], flexShrink: 0 }} />
            <Typography component="span" variant="body2" sx={{ fontWeight: 600, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.comisionado}</Typography>
            <Typography component="span" variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{p.codigo}{p.propia ? ' · esta' : ''}</Typography>
          </ButtonBase>
        ))}
      </Box>
      {c.dias.map((d) => {
        if (!d.filas.some(ver)) return null
        return (
          <Box key={d.fecha} sx={{ mb: 1, px: 1, pt: 1, pb: 0.25, borderRadius: 1.5, bgcolor: PALETA.superficieTenue }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>
              {diaCorto(d.fecha)}
              {d.diferencias > 0 && <Box component="span" sx={{ ml: 1, fontWeight: 400, fontSize: 12, color: PALETA.avisoOscuro }}>{d.diferencias} distinto{d.diferencias === 1 ? '' : 's'}</Box>}
            </Typography>
            {tarjetas(d.filas)}
          </Box>
        )
      })}
      {c.totales.some(ver) && (
        <Box sx={{ px: 1, pt: 1, pb: 0.25, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>Totales</Typography>
          {tarjetas(c.totales)}
        </Box>
      )}
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.75 }}>
        Resaltado: lo que no coincide. Entre paréntesis, cuántos comprobantes hay de ese concepto ese día.
      </Typography>
    </Seccion>
  )
}
