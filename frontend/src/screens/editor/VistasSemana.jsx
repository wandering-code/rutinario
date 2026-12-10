import { Icon } from '../../ui/icons'
import { BotonIcono, Menu } from '../../ui/piezas'
import {
  DIAS, DIAS_CORTO, SERIE, TIPO, descansoDe, duracionDia, esEntreno, etiquetasSuperserie, formatoDescanso, formatoMinutos,
  heredaDescanso, resumenEntrada, seriesDia,
} from '../../domain/rutina'
import { menuDia } from './Dia'
import { useDescansoRutina } from './descanso'

// Otras formas de ver la semana, además de las tarjetas por columnas:
//  · Tabla: una fila por ejercicio, con series, reps, carga, RIR, descanso y
//    tempo en columnas, para comparar de un vistazo.
//  · Cuadrícula: la misma tabla en vertical, un día por columna y una fila
//    por hueco (1, 2, 3…), para ver de un vistazo cuántos ejercicios lleva cada día.
//  · Lista: toda la semana en una sola columna, compacta, como una hoja impresa.
// En todas, tocar un ejercicio abre su editor y cada día tiene su menú.

export const MODOS_SEMANA = [
  { id: 'tarjetas', name: 'Tarjetas', icono: 'layers' },
  { id: 'tabla', name: 'Tabla', icono: 'table' },
  { id: 'cuadricula', name: 'Cuadrícula', icono: 'calendar' },
  { id: 'lista', name: 'Lista', icono: 'note' },
]

// "12 / 10 / 8" si cambian, "10" si son iguales; '' si no hay nada.
const juntar = (valores) => {
  const v = valores.filter((x) => x !== '' && x != null)
  if (!v.length) return ''
  return v.every((x) => x === v[0]) && v.length === valores.length ? String(v[0]) : valores.map((x) => x || '—').join(' / ')
}

function columnas(e, def) {
  const ef = e.sets.filter((s) => s.kind !== 'calentamiento')
  const cal = e.sets.length - ef.length
  const base = ef.length ? ef : e.sets
  const especiales = [...new Set(base.map((s) => s.kind).filter((k) => k !== 'normal'))].map((k) => SERIE[k]?.name)
  const descansos = base.map((s) => descansoDe(s, def))
  return {
    series: `${base.length}${cal ? ` +${cal}C` : ''}`,
    reps: juntar(base.map((s) => s.reps)),
    carga: juntar(base.map((s) => s.load)),
    rir: juntar(base.map((s) => s.rir)),
    descanso: descansos.every((d) => d === descansos[0]) ? formatoDescanso(descansos[0]) : 'Variable',
    descansoHeredado: base.every(heredaDescanso),
    especiales: especiales.join(', '),
  }
}

function CabeceraDia({ dia, indice, acciones, onAnadir, def }) {
  const t = TIPO[dia.type]
  const series = seriesDia(dia)
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.color }} />
      <span className="font-semibold text-[14.5px]">{DIAS[indice]}</span>
      <span className="text-[13px] text-ink-dim truncate">{dia.title || t.name}</span>
      {series > 0 && <span className="text-[12px] text-ink-mute tabular whitespace-nowrap hidden sm:inline">· {series} series · ~{formatoMinutos(duracionDia(dia, def))}</span>}
      <div className="flex-1" />
      {esEntreno(dia.type) && <BotonIcono icono="plus" label={`Añadir ejercicio al ${DIAS[indice].toLowerCase()}`} tam={30} onClick={onAnadir} />}
      <Menu boton={<BotonIcono icono="more" label="Opciones del día" tam={30} />} items={menuDia({ dia, ...acciones })} />
    </div>
  )
}

function NotasDia({ dia }) {
  if (!dia.notes) return null
  return <p className="text-[12.5px] text-ink-dim whitespace-pre-line px-1 pt-1 flex gap-1.5"><Icon name="note" size={13} className="mt-0.5 shrink-0" />{dia.notes}</p>
}

// ── Tabla ────────────────────────────────────────────────────────────────

export function VistaTabla({ semana, accionesDe, onAbrirEntrada, onAnadir }) {
  const def = useDescansoRutina()
  const th = 'px-2.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-mute whitespace-nowrap'
  const td = 'px-2 sm:px-2.5 py-2 tabular align-top whitespace-nowrap'
  return (
    <div className="h-full overflow-y-auto px-4 lg:px-6 pb-28 lg:pb-8">
      <div className="rounded-xl3 bg-surface border border-line/70 sombra-1 overflow-hidden">
        <table className="w-full border-collapse text-[13px] [&_th+th]:border-l [&_th]:border-line/60 [&_tr.fila>td+td]:border-l [&_tr.fila>td]:border-line/60">
          <thead className="bg-surface-2/50 border-b border-line">
            <tr>
              <th className={`${th} w-9`}>#</th>
              <th className={th}>Ejercicio</th>
              <th className={th}>Series</th>
              <th className={th}>Reps</th>
              <th className={`${th} hidden sm:table-cell`}>Carga</th>
              <th className={`${th} hidden sm:table-cell`}>RIR</th>
              <th className={th}>Desc.</th>
              <th className={`${th} hidden lg:table-cell`}>Tempo</th>
              <th className={`${th} hidden lg:table-cell`}>Notas</th>
            </tr>
          </thead>
          {semana.days.map((dia, i) => {
            const et = etiquetasSuperserie(dia.entries)
            return (
              <tbody key={dia.id} className="border-b border-line last:border-b-0">
                <tr style={{ background: `color-mix(in srgb, ${TIPO[dia.type].color} 9%, transparent)` }}>
                  <td colSpan={9} className="px-2.5 py-1.5" style={{ borderLeft: `3px solid ${TIPO[dia.type].color}` }}>
                    <CabeceraDia dia={dia} indice={i} acciones={accionesDe(dia, i)} onAnadir={() => onAnadir(dia.id)} def={def} />
                    <NotasDia dia={dia} />
                  </td>
                </tr>
                {!dia.entries.length && (
                  <tr><td colSpan={9} className="px-4 py-2.5 text-[12.5px] text-ink-mute">{esEntreno(dia.type) ? 'Sin ejercicios' : 'Día de descanso'}</td></tr>
                )}
                {dia.entries.map((e, ei) => {
                  const c = e.mode === 'sets' ? columnas(e, def) : null
                  return (
                    <tr key={e.id} onClick={() => onAbrirEntrada(e.id)} className="fila border-t border-line/60 cursor-pointer hover:bg-surface-2/40 transition-colors">
                      <td className={`${td} text-ink-mute text-[12px] font-semibold`}>{et[e.id] || ei + 1}</td>
                      <td className="px-2.5 py-2 align-top">
                        <div className="font-medium leading-snug">{e.name}</div>
                        {c?.especiales && <div className="text-[11.5px] text-accent">{c.especiales}</div>}
                      </td>
                      {c ? (
                        <>
                          <td className={td}>{c.series}</td>
                          <td className={td}>{c.reps || '—'}</td>
                          <td className={`${td} hidden sm:table-cell`}>{c.carga || <span className="text-ink-mute">—</span>}</td>
                          <td className={`${td} hidden sm:table-cell`}>{c.rir || <span className="text-ink-mute">—</span>}</td>
                          <td className={`${td} whitespace-nowrap ${c.descansoHeredado ? 'text-ink-dim' : ''}`} title={c.descansoHeredado ? 'El descanso por defecto de la rutina' : 'Descanso propio'}>{c.descanso || '—'}</td>
                        </>
                      ) : (
                        <td colSpan={5} className={`${td} text-ink-dim`}>{resumenEntrada(e, def)}</td>
                      )}
                      <td className={`${td} hidden lg:table-cell`}>{e.tempo || <span className="text-ink-mute">—</span>}</td>
                      <td className="px-2.5 py-2 align-top hidden lg:table-cell text-ink-dim text-[12.5px] max-w-64"><span className="line-clamp-2">{e.notes}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            )
          })}
        </table>
      </div>
    </div>
  )
}

// ── Cuadrícula ───────────────────────────────────────────────────────────

export function VistaCuadricula({ semana, accionesDe, onAbrirEntrada, onAnadir }) {
  const def = useDescansoRutina()
  const filas = Math.max(1, ...semana.days.map((d) => d.entries.length))
  const etiquetas = semana.days.map((d) => etiquetasSuperserie(d.entries))
  const borde = 'border-line/60'
  return (
    // En el móvil las siete columnas no caben: la cuadrícula se desliza dentro
    // de su caja (la página no), con la columna del número fija.
    <div className="h-full overflow-y-auto px-4 lg:px-6 pb-28 lg:pb-8">
      <div className="rounded-xl3 bg-surface border border-line/70 sombra-1 overflow-x-auto">
        <table className="w-full border-collapse text-[13px] table-fixed min-w-[980px]">
          <colgroup><col className="w-9" />{semana.days.map((d) => <col key={d.id} />)}</colgroup>
          <thead>
            <tr>
              <th className={`sticky left-0 z-10 bg-surface border-b ${borde}`} />
              {semana.days.map((dia, i) => {
                const t = TIPO[dia.type]
                const series = seriesDia(dia)
                return (
                  <th key={dia.id} className={`text-left align-top font-normal border-b border-l ${borde} px-2.5 pt-2 pb-2`}
                    style={{ background: `color-mix(in srgb, ${t.color} 10%, transparent)`, borderTop: `3px solid ${t.color}` }}>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-[13.5px]">{DIAS_CORTO[i]}</span>
                      <span className="text-[12px] text-ink-dim truncate">{dia.title || t.name}</span>
                      <div className="flex-1" />
                      <Menu boton={<BotonIcono icono="more" label={`Opciones del ${DIAS[i].toLowerCase()}`} tam={26} />} items={menuDia({ dia, ...accionesDe(dia, i) })} />
                    </div>
                    <div className="text-[12px] font-semibold tabular mt-0.5">
                      {dia.entries.length ? `${dia.entries.length} ${dia.entries.length === 1 ? 'ejercicio' : 'ejercicios'}` : <span className="font-normal text-ink-mute">{esEntreno(dia.type) ? 'Sin ejercicios' : '—'}</span>}
                    </div>
                    <div className="text-[11.5px] text-ink-mute tabular truncate">
                      {series ? `${series} series · ~${formatoMinutos(duracionDia(dia, def))}` : '\u00a0'}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: filas }, (_, f) => (
              <tr key={f} className={`border-b ${borde}`}>
                <td className="sticky left-0 z-10 bg-surface text-center text-[11.5px] font-semibold text-ink-mute tabular align-top pt-2.5">{f + 1}</td>
                {semana.days.map((dia, i) => {
                  const e = dia.entries[f]
                  if (!e) return <td key={dia.id} className={`border-l ${borde} bg-surface-2/25`} />
                  return (
                    <td key={dia.id} onClick={() => onAbrirEntrada(e.id)} className={`border-l ${borde} align-top px-2.5 py-2 cursor-pointer hover:bg-surface-2/50 transition-colors`}>
                      <div className="flex items-start gap-1">
                        {etiquetas[i][e.id] && <span className="shrink-0 text-[10px] font-bold tabular rounded-md px-1 py-px bg-accent-soft text-accent mt-px">{etiquetas[i][e.id]}</span>}
                        <span className="font-medium leading-snug line-clamp-2">{e.name}</span>
                      </div>
                      <div className="text-[11.5px] text-ink-dim tabular leading-snug mt-0.5">{resumenEntrada(e, def)}</div>
                    </td>
                  )
                })}
              </tr>
            ))}
            <tr>
              <td className="sticky left-0 z-10 bg-surface" />
              {semana.days.map((dia, i) => (
                <td key={dia.id} className={`border-l ${borde} px-1.5 py-1.5`}>
                  {esEntreno(dia.type) && (
                    <button onClick={() => onAnadir(dia.id)} aria-label={`Añadir ejercicio al ${DIAS[i].toLowerCase()}`}
                      className="w-full h-8 rounded-lg text-[12.5px] text-ink-mute hover:text-accent hover:bg-accent-soft inline-flex items-center justify-center gap-1 transition-colors">
                      <Icon name="plus" size={14} /> Añadir
                    </button>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Lista ────────────────────────────────────────────────────────────────

export function VistaLista({ semana, accionesDe, onAbrirEntrada, onAnadir }) {
  const def = useDescansoRutina()
  return (
    <div className="h-full overflow-y-auto px-4 lg:px-6 pb-28 lg:pb-8">
      <div className="max-w-3xl mx-auto space-y-3">
        {semana.days.map((dia, i) => {
          const et = etiquetasSuperserie(dia.entries)
          return (
            <section key={dia.id} className="rounded-2xl bg-surface border border-line/70 sombra-1 px-3 py-2.5" style={{ borderLeft: `4px solid ${TIPO[dia.type].color}` }}>
              <CabeceraDia dia={dia} indice={i} acciones={accionesDe(dia, i)} onAnadir={() => onAnadir(dia.id)} def={def} />
              <NotasDia dia={dia} />
              {dia.entries.length > 0 && (
                <ol className="mt-1.5">
                  {dia.entries.map((e, ei) => (
                    <li key={e.id}>
                      <button onClick={() => onAbrirEntrada(e.id)} className="w-full flex items-baseline gap-2.5 text-left rounded-lg px-1.5 py-1.5 hover:bg-surface-2/50 transition-colors">
                        <span className="w-6 shrink-0 text-[11.5px] font-semibold text-ink-mute tabular">{et[e.id] || ei + 1}</span>
                        <span className="flex-1 min-w-0 sm:flex sm:items-baseline sm:gap-2.5">
                          <span className="block text-[14px] font-medium">{e.name}</span>
                          <span className="flex-1 border-b border-dotted border-line translate-y-[-3px] min-w-4 hidden sm:block" />
                          <span className="block text-[12.5px] text-ink-dim tabular sm:text-right">{resumenEntrada(e, def)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              {!dia.entries.length && <p className="text-[12.5px] text-ink-mute px-1.5 pt-1">{esEntreno(dia.type) ? 'Sin ejercicios' : 'Día de descanso'}</p>}
            </section>
          )
        })}
      </div>
    </div>
  )
}
