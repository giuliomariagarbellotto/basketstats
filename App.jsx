import React, { useEffect, useMemo, useRef, useState } from 'react'
import './styles.css'
import { jsPDF } from 'jspdf'
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx'

function formatTime(ms) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts = [h > 0 ? String(h).padStart(2,'0') : null, String(m).padStart(2,'0'), String(s).padStart(2,'0')].filter(Boolean)
  return parts.join(':')
}

const ACTIONS = [
  { key: 'two_miss', label: 'Tiro da 2 sbagliato' },
  { key: 'two_make', label: 'Tiro da 2 segnato' },
  { key: 'three_miss', label: 'Tiro da 3 sbagliato' },
  { key: 'three_make', label: 'Tiro da 3 segnato' },
  { key: 'ft_miss', label: 'Tiro libero sbagliato' },
  { key: 'ft_make', label: 'Tiro libero segnato' },
  { key: 'turnover', label: 'Palla persa' },
  { key: 'steal', label: 'Palla rubata' },
  { key: 'block_for', label: 'Stoppata fatta' },
  { key: 'block_against', label: 'Stoppata subita' },
  { key: 'foul_committed', label: 'Fallo fatto' },
  { key: 'foul_drawn', label: 'Fallo subito' },
  { key: 'reb_def', label: 'Rimbalzo difesa' },
  { key: 'reb_off', label: 'Rimbalzo attacco' },
  { key: 'assist', label: 'Assist' },
]

const INITIAL = Object.fromEntries(ACTIONS.map(a => [a.key, 0]))

export default function App() {
  const [stats, setStats] = useState(INITIAL)
  const [events, setEvents] = useState([]) // {timeMs, key, label}
  const [started, setStarted] = useState(false)
  const [ended, setEnded] = useState(false)
  const [running, setRunning] = useState(false)
  const [startEpoch, setStartEpoch] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef(null)
  const lastTick = useRef(0)

  useEffect(() => {
    if (running) {
      lastTick.current = performance.now()
      intervalRef.current = requestAnimationFrame(tick)
    }
    return () => { if (intervalRef.current) cancelAnimationFrame(intervalRef.current) }
  }, [running])

  function tick() {
    const now = performance.now()
    setElapsed(prev => prev + (now - lastTick.current))
    lastTick.current = now
    intervalRef.current = requestAnimationFrame(tick)
  }

  const box = useMemo(() => {
    const FGM = stats.two_make + stats.three_make
    const FGA = FGM + stats.two_miss + stats.three_miss
    const FGp = FGA ? (FGM / FGA) : 0

    const TPM = stats.three_make
    const TPA = stats.three_make + stats.three_miss
    const TPp = TPA ? (TPM / TPA) : 0

    const TWM = stats.two_make
    const TWA = stats.two_make + stats.two_miss
    const TWp = TWA ? (TWM / TWA) : 0

    const FTM = stats.ft_make
    const FTA = stats.ft_make + stats.ft_miss
    const FTp = FTA ? (FTM / FTA) : 0

    const REB = stats.reb_def + stats.reb_off
    const PTS = stats.two_make * 2 + stats.three_make * 3 + stats.ft_make * 1

    const eFG = FGA ? ((FGM + 0.5 * TPM) / FGA) : 0
    const TS = (FGA || FTA) ? (PTS / (2 * (FGA + 0.44 * FTA))) : 0

    const FGmiss = stats.two_miss + stats.three_miss
    const PIR = PTS + REB + stats.assist + stats.steal + stats.block_for + stats.foul_drawn
      - FGmiss - stats.ft_miss - stats.turnover - stats.block_against - stats.foul_committed

    return { FGM, FGA, FGp, TWM, TWA, TWp, TPM, TPA, TPp, FTM, FTA, FTp, REB, PTS, eFG, TS, PIR }
  }, [stats])

  function addAction(key, label) {
    if (!started || ended) return
    setStats(s => ({ ...s, [key]: (s[key] || 0) + 1 }))
    setEvents(e => [...e, { timeMs: elapsed, key, label }])
  }

  function handleStart() {
    if (started) return
    setStarted(true)
    setEnded(false)
    setStats(INITIAL)
    setEvents([])
    setElapsed(0)
    setStartEpoch(Date.now())
    setRunning(true)
  }

  function togglePause() {
    if (!started || ended) return
    setRunning(r => !r)
  }

  function handleEnd() {
    if (!started || ended) return
    setRunning(False)
  }

  function handleEnd() {
    if (!started || ended) return
    setRunning(false)
    setEnded(true)
  }

  function handleReset() {
    setStarted(false)
    setEnded(false)
    setRunning(false)
    setStats(INITIAL)
    setEvents([])
    setElapsed(0)
    setStartEpoch(0)
  }

  function buildReportLines() {
    const pct = (v) => `${(v * 100).toFixed(1)}%`
    const lines = []
    lines.push('REPORT PARTITA – Statistiche Giocatore')
    if (startEpoch) {
      const d = new Date(startEpoch)
      lines.push(`Data: ${d.toLocaleDateString()} Ora: ${d.toLocaleTimeString()}`)
    }
    lines.push(`Durata: ${formatTime(elapsed)}`)
    lines.push('')

    lines.push(`Tiri da 2 segnati: ${stats.two_make}`)
    lines.push(`Tiri da 2 sbagliati: ${stats.two_miss}`)
    lines.push(`Tiri da 3 segnati: ${stats.three_make}`)
    lines.push(`Tiri da 3 sbagliati: ${stats.three_miss}`)
    lines.push(`Tiri liberi segnati: ${stats.ft_make}`)
    lines.push(`Tiri liberi sbagliati: ${stats.ft_miss}`)
    lines.push(`Assist: ${stats.assist}`)
    lines.push(`Rimbalzi attacco: ${stats.reb_off}`)
    lines.push(`Rimbalzi difesa: ${stats.reb_def}`)
    lines.push(`Rimbalzi totali: ${stats.reb_off + stats.reb_def}`)
    lines.push(`Palle rubate: ${stats.steal}`)
    lines.push(`Palle perse: ${stats.turnover}`)
    lines.push(`Stoppate fatte: ${stats.block_for}`)
    lines.push(`Stoppate subite: ${stats.block_against}`)
    lines.push(`Falli fatti: ${stats.foul_committed}`)
    lines.push(`Falli subiti: ${stats.foul_drawn}`)
    lines.push('')

    lines.push('— RIEPILOGO TIRI —')
    lines.push(`FG: ${box.FGM}/${box.FGA} (${pct(box.FGp)})`)
    lines.push(`2PT: ${box.TWM}/${box.TWA} (${pct(box.TWp)})`)
    lines.push(`3PT: ${box.TPM}/${box.TPA} (${pct(box.TPp)})`)
    lines.push(`FT: ${box.FTM}/${box.FTA} (${pct(box.FTp)})`)
    lines.push(`eFG%: ${pct(box.eFG)}`)
    lines.push(`TS%: ${pct(box.TS)}`)
    lines.push(`Punti: ${box.PTS}`)
    lines.push(`Rimbalzi: ${box.REB}`)
    lines.push(`PIR (Eurolega): ${box.PIR}`)

    return lines
  }

  function exportPDF() {
    const doc = new jsPDF()
    const lines = buildReportLines()
    let y = 10
    doc.setFontSize(14)
    doc.text(lines[0], 10, y)
    doc.setFontSize(11)
    y += 8
    lines.slice(1).forEach((line) => {
      if (y > 280) { doc.addPage(); y = 10 }
      doc.text(line, 10, y); y += 7
    })
    doc.save('report-partita.pdf')
  }

  async function exportDOCX() {
    const lines = buildReportLines()
    const children = []
    children.push(new Paragraph({ text: lines[0], heading: HeadingLevel.HEADING_1 }))
    lines.slice(1).forEach(line => children.push(new Paragraph({ children: [new TextRun(line)] })))
    const doc = new Document({ sections: [{ properties: {}, children }] })
    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'report-partita.docx'; a.click()
    URL.revokeObjectURL(url)
  }

  const pct = (v) => (v * 100).toFixed(1) + '%'

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1 className="h1">Tracker Azioni Giocatore – Basket</h1>
          <div className="muted">Premi “Inizio partita” e registra ogni azione. Premi “Fine partita” per ottenere il report.</div>
        </div>
        <div className="row">
          <button className="btn-icon btn-success" onClick={handleStart} disabled={started}>Inizio partita</button>
          <button className="btn-icon btn-secondary" onClick={togglePause} disabled={!started || ended}>
            {running ? 'Pausa' : 'Riprendi'}
          </button>
          <button className="btn-icon btn-danger" onClick={handleEnd} disabled={!started || ended}>Fine partita</button>
          <button className="btn-icon btn-outline" onClick={handleReset}>Nuova partita</button>
        </div>
      </div>

      <div className="card row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="timer">{formatTime(elapsed)}</div>
        <div className="badge">
          Stato: {started ? (ended ? 'Terminata' : (running ? 'In corso' : 'In pausa')) : 'In attesa'}
        </div>
      </div>

      <div className="card">
        <div className="grid grid-actions">
          {ACTIONS.map(({ key, label }) => (
            <button key={key} className="btn" disabled={!started || ended} title={label} onClick={() => addAction(key, label)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="row" style={{ alignItems: 'stretch' }}>
        <div className="card" style={{ flex: 2 }}>
          <h3 style={{ marginTop: 0 }}>Riepilogo statistico</h3>
          <div className="info-box">
            <Info label="Punti" value={box.PTS} />
            <Info label="Rimbalzi" value={box.REB} />
            <Info label="Assist" value={stats.assist} />
            <Info label="Palle perse" value={stats.turnover} />
            <Info label="Rubate" value={stats.steal} />
            <Info label="Stoppate fatte" value={stats.block_for} />
            <Info label="Stoppate subite" value={stats.block_against} />
            <Info label="Falli fatti" value={stats.foul_committed} />
            <Info label="Falli subiti" value={stats.foul_drawn} />
            <Info label="PIR (Eurolega)" value={box.PIR} />
          </div>

          <div className="grid" style={{ marginTop: 8, gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
            <BoxLine title="Tiri dal campo (FG)" value={`${box.FGM}/${box.FGA}`} extra={pct(box.FGp)} />
            <BoxLine title="2 Punti" value={`${box.TWM}/${box.TWA}`} extra={pct(box.TWp)} />
            <BoxLine title="3 Punti" value={`${box.TPM}/${box.TPA}`} extra={pct(box.TPp)} />
            <BoxLine title="Tiri liberi (FT)" value={`${box.FTM}/${box.FTA}`} extra={pct(box.FTp)} />
            <BoxLine title="eFG%" value={pct(box.eFG)} />
            <BoxLine title="TS%" value={pct(box.TS)} />
          </div>
        </div>

        <div className="card" style={{ flex: 1 }}>
          <h3 style={{ marginTop: 0 }}>Log azioni</h3>
          <div className="list">
            {events.length === 0 && <div className="muted">Nessuna azione registrata.</div>}
            {events.map((e, idx) => (
              <div key={idx} className="list-item">
                <div className="ts">{formatTime(e.timeMs)}</div>
                <div>{e.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card footer-actions">
        <button className="btn-icon" onClick={exportPDF} disabled={!ended}>Esporta PDF</button>
        <button className="btn-icon" onClick={exportDOCX} disabled={!ended}>Esporta Word (.docx)</button>
        {!ended && <span className="muted">Concludi la partita per abilitare l'esportazione.</span>}
      </div>
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div className="info">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  )
}

function BoxLine({ title, value, extra }) {
  return (
    <div className="info" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <div className="label">{title}</div>
        {extra && <div className="muted">{extra}</div>}
      </div>
      <div className="value">{value}</div>
    </div>
  )
}
