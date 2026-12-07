/**
 * Una referencia APA 7 con su título en cursiva (2026-11-16, qillqa/docs/decisiones.md §Toda fuente, en APA 7): el servidor
 * marca el título con las marcas `CURSIVA` de `@qillqa/tiqsi/apa` (`yupay/rendicion.py` `referencias`); aquí se pintan.
 */
import { CURSIVA } from '@qillqa/tiqsi/apa'

export default function ConCursiva({ texto }: { texto: string }) {
  const trozos = texto.split(new RegExp(`(${CURSIVA[0]}[^${CURSIVA[1]}]*${CURSIVA[1]})`))
  return <>{trozos.map((t, i) => (t.startsWith(CURSIVA[0]) ? <i key={i}>{t.slice(1, -1)}</i> : t))}</>
}
