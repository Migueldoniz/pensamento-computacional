'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { phasesFor, encodeChoice, isCorrect, isInteractive } from '@/lib/game'
import { getSnapshot, sendVote, postScore, claimCharacter, PlayerScore } from '@/lib/client'
import { Timeline } from '@/components/Timeline'
import { CHARACTERS, characterById } from '@/lib/characters'
import { CharAvatar } from '@/components/CharAvatar'
import { Rich } from '@/components/Rich'
import { SandwichArt, AnalogyArt } from '@/components/Art'
import { AnalogyDelta } from '@/components/AnalogyDelta'
import { AbstractionFlow } from '@/components/AbstractionFlow'
import { ReqDialogue } from '@/components/ReqDialogue'
import { ObjectivesPolygon } from '@/components/ObjectivesPolygon'
import { useCountdown } from '@/lib/useCountdown'
import { initSound, isMuted, setMuted, sfxCorrect, sfxWrong, sfxTick, sfxClick, sfxWin } from '@/lib/sound'

interface Score {
  score: number
  combo: number
}

function loadScore(room: string): Score {
  try {
    return JSON.parse(localStorage.getItem(`oa_score:${room}`) || '') as Score
  } catch {
    return { score: 0, combo: 0 }
  }
}
function saveScore(room: string, s: Score) {
  localStorage.setItem(`oa_score:${room}`, JSON.stringify(s))
}

function fmtTime(s: number) {
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s)
}

function PlayerInner() {
  const params = useSearchParams()
  const room = (params.get('room') || '').toUpperCase()

  const [playerId, setPlayerId] = useState('')
  const [charId, setCharId] = useState('')
  const [ready, setReady] = useState(false)
  const [muted, setMutedState] = useState(false)

  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [showFilter, setShowFilter] = useState(false)
  const [showAlgo, setShowAlgo] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [scores, setScores] = useState<Record<string, PlayerScore>>({})
  const [takenChars, setTakenChars] = useState<Record<string, string>>({})
  const [season, setSeason] = useState<'1' | '2' | '3'>('1')

  const [sent, setSent] = useState<string | null>(null)
  const [multi, setMulti] = useState<string[]>([])
  const [seq, setSeq] = useState<string[]>([])
  const [score, setScore] = useState<Score>({ score: 0, combo: 0 })
  const [wrong, setWrong] = useState<string[]>([])

  // revelações do slide CONCEITO voltam ao início ao trocar de fase
  useEffect(() => {
    setShowFilter(false)
    setShowAlgo(false)
  }, [index])

  const prevIndex = useRef(-1)
  const prevRevealed = useRef(false)
  const prevSec = useRef<number | null>(null)
  const scored = useRef<Set<string>>(new Set())

  useEffect(() => {
    initSound()
    setMutedState(isMuted())
    let id = localStorage.getItem('oa_player')
    if (!id) {
      id = Math.random().toString(36).slice(2, 9)
      localStorage.setItem('oa_player', id)
    }
    setPlayerId(id)
    try {
      // chave antiga (global): não é mais usada — apaga para não confundir
      localStorage.removeItem('oa_name')
    } catch {
      /* ignore */
    }
    // o personagem é guardado POR SALA: em sala nova o aluno escolhe de novo
    const savedChar = room ? localStorage.getItem(`oa_char:${room}`) || '' : ''
    if (savedChar) {
      setCharId(savedChar)
      setReady(true)
    } else {
      setCharId('')
      setReady(false)
    }
  }, [room])

  // "epoch" da sala: se o apresentador limpar a sala, o aluno volta a escolher
  const epochRef = useRef<number | null>(null)
  const roomEpochRef = useRef(0)
  const readyRef = useRef(false)
  useEffect(() => {
    readyRef.current = ready
  }, [ready])
  useEffect(() => {
    if (!room) return
    const raw = localStorage.getItem(`oa_epoch:${room}`)
    epochRef.current = raw == null ? null : Number(raw)
  }, [room])

  // Pontuação e fases já pontuadas isoladas POR SALA.
  useEffect(() => {
    if (!room) return
    setScore(loadScore(room))
    try {
      scored.current = new Set(JSON.parse(localStorage.getItem(`oa_scored:${room}`) || '[]'))
    } catch {
      scored.current = new Set()
    }
    try {
      setWrong(JSON.parse(localStorage.getItem(`oa_wrong:${room}`) || '[]'))
    } catch {
      setWrong([])
    }
  }, [room])

  useEffect(() => {
    if (!room) return
    let alive = true
    const tick = async () => {
      const s = await getSnapshot(room)
      if (!alive) return
      if (!s) {
        setNotFound(true)
        return
      }
      if (s.index !== prevIndex.current) {
        prevIndex.current = s.index
        setSent(null)
        setMulti([])
      }
      // sala limpa pelo apresentador → pede para escolher o personagem de novo
      const ep = s.epoch ?? 0
      roomEpochRef.current = ep
      if (readyRef.current && epochRef.current != null && ep !== epochRef.current) {
        epochRef.current = null
        setReady(false)
        setCharId('')
        return
      }
      setIndex(s.index)
      setSeason(s.season || '1')
      setRevealed(s.revealed)
      setDeadline(s.deadline ?? null)
      setScores(s.scores || {})
      setTakenChars(s.characters || {})
      setOffset(s.serverNow - Date.now())
    }
    tick()
    const t = setInterval(tick, 1500)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [room])

  const phases = phasesFor(season)
  const phase = phases[index] || phases[0]
  const flow = phase.flow

  // inicia a lista de ordenação já completa (o aluno reordena arrastando / ▲▼)
  useEffect(() => {
    const p = phasesFor(season)[index]
    if (p?.kind === 'order') setSeq((p.options || []).map((o) => o.id))
  }, [index, season])

  function moveSeq(i: number, dir: number) {
    setSeq((s) => {
      const j = i + dir
      if (j < 0 || j >= s.length) return s
      const n = [...s]
      const [m] = n.splice(i, 1)
      n.splice(j, 0, m)
      return n
    })
  }
  const char = characterById(charId)
  const name = char?.name || 'Anônimo'
  const countdown = useCountdown(deadline, offset)
  const locked = revealed || (countdown !== null && countdown <= 0)

  useEffect(() => {
    if (!revealed || !isInteractive(phase.kind)) return
    if (scored.current.has(phase.id)) return
    scored.current.add(phase.id)
    try {
      localStorage.setItem(`oa_scored:${room}`, JSON.stringify([...scored.current]))
    } catch {
      /* ignore */
    }
    const good = isCorrect(phase, sent)
    const next: Score = {
      score: score.score + (good ? 10 : 0),
      combo: good ? score.combo + 1 : 0,
    }
    setScore(next)
    saveScore(room, next)
    if (good) sfxCorrect()
    else {
      sfxWrong()
      setWrong((w) => {
        const nw = w.includes(phase.id) ? w : [...w, phase.id]
        try {
          localStorage.setItem(`oa_wrong:${room}`, JSON.stringify(nw))
        } catch {
          /* ignore */
        }
        return nw
      })
    }
    if (room && playerId) postScore(room, playerId, name, next.score, next.combo)
  }, [revealed, phase.id, phase.kind, sent, score.score, score.combo, room, playerId, name])

  // (a ficha da pesquisa foi substituída por uma resposta única — fase PESQUISA)

  useEffect(() => {
    if (countdown == null) {
      prevSec.current = null
      return
    }
    if (countdown !== prevSec.current) {
      prevSec.current = countdown
      if (countdown > 0 && countdown <= 3) sfxTick()
    }
  }, [countdown])

  const myRank = Object.entries(scores)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.score - a.score)
    .findIndex((r) => r.id === playerId)

  async function pickCharacter(id: string) {
    if (!room || !playerId) return
    const res = await claimCharacter(room, playerId, id)
    if (!res.ok) {
      return
    }
    try {
      localStorage.setItem(`oa_char:${room}`, id)
      localStorage.setItem(`oa_epoch:${room}`, String(roomEpochRef.current))
      epochRef.current = roomEpochRef.current
    } catch {
      /* ignore */
    }
    setCharId(id)
    setReady(true)
    sfxClick()
    if (room && playerId) postScore(room, playerId, characterById(id)?.name || 'Anônimo', score.score, score.combo)
  }

  if (!room) {
    return (
      <div className="wrap">
        <h2>Falta o código da sala</h2>
        <p className="muted">Volte e entre digitando o código de 4 letras.</p>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="wrap">
        <h2>Sala não encontrada</h2>
        <p className="muted">Confira o código com o apresentador.</p>
      </div>
    )
  }

  if (!ready) {
    const available = CHARACTERS.filter((c) => {
      const takenBy = takenChars[c.id]
      return !takenBy || takenBy === playerId
    })
    return (
      <div className="wrap col" style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div>
          <div className="act">Operação Agenda · sala {room}</div>
          <h1 style={{ marginBottom: 4 }}>Escolha seu personagem</h1>
          <p className="muted" style={{ margin: '0 0 8px' }}>
            Ele será o seu nickname no jogo. Personagens já escolhidos somem da lista.
          </p>
        </div>
        <div className="chars">
          {available.map((c) => (
            <button key={c.id} className="char" onClick={() => pickCharacter(c.id)}>
              <CharAvatar c={c} size={56} />
              <span className="char-text">
                <b>{c.name}</b>
                <small className="muted">({c.movie})</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const diff = sent !== null
  const timerClass = countdown == null ? '' : countdown <= 3 ? 'timer warn' : 'timer'

  return (
    <div className="wrap col" style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="row spread">
        <span className="act">Operação Agenda · plateia</span>
        <span className="row">
          <button
            className="ghost"
            onClick={() => {
              const m = !muted
              setMuted(m)
              setMutedState(m)
            }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <span className="pill">sala {room}</span>
        </span>
      </div>

      <div className="row spread">
        <span className="pill">
          <CharAvatar c={char} size={20} /> {name}
        </span>
        <span className="row">
          <span className="pill">{score.score} pts{score.combo > 1 ? ` · combo ${score.combo}` : ''}</span>
          {myRank >= 0 && <span className="pill">{myRank + 1}º lugar</span>}
        </span>
      </div>

      <div className="card col">
        <div className="row spread">
          <div className="row" style={{ gap: 8 }}>
            <span className="act">{phase.act}</span>
          </div>
          {countdown != null && (
            <div className={timerClass}>
              <span>{fmtTime(countdown)}</span>
              <small>s</small>
            </div>
          )}
        </div>
        <h2>{phase.title}</h2>
        {phase.prompt && <p style={{ whiteSpace: 'pre-line' }}>{phase.prompt}</p>}
        {phase.recap && (
          <div className="col" style={{ gap: 8 }}>
            <div className="act">O que ficou da Aula 1</div>
            {phase.recap.map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="pill on" style={{ flex: 'none' }}>{i + 1}</span>
                <div>
                  <b>{r.name}</b>
                  {r.detail && <div className="muted small">{r.detail}</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {phase.definition && <div className="quote">{phase.definition}</div>}
        {phase.analogyDelta?.map((k) => (
          <AnalogyDelta key={k} kind={k} />
        ))}
        {phase.artList?.map((k) => (
          <AnalogyArt key={k} kind={k} />
        ))}
        {phase.table && (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  {phase.table.head.map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {phase.table.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) => (
                      <td key={ci}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {phase.kind === 'objetivos' && (
          <div className="col" style={{ gap: 8 }}>
            {flow ? (
              <div className="row" style={{ justifyContent: 'center' }}>
                <ObjectivesPolygon items={flow} size={340} />
              </div>
            ) : phase.objectivesText ? (
              <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6 }}>
                <Rich text={phase.objectivesText} />
              </p>
            ) : (
              phase.objectives?.map((o, i) => (
                <div key={i} className="row spread">
                  <span>{o.text}</span>
                  <span className="pill on">{o.cell}</span>
                </div>
              ))
            )}
          </div>
        )}

        {phase.kind === 'conceito' && (
          <div className="col" style={{ gap: 16 }}>
            {phase.art === 'sandwich' && <SandwichArt />}
            {phase.journey && <AbstractionFlow steps={phase.journey} />}
            {phase.dialogue && <ReqDialogue d={phase.dialogue} />}
            {(phase.filter || phase.algorithm) && (
              <div className="col" style={{ gap: 12 }}>
                <div className="row ccc-flow" style={{ gap: 10, alignItems: 'stretch' }}>
                  <div className="ccc">
                    <div className="ccc-tag">1 · Intenção</div>
                    <div className="ccc-big">“Prepare um sanduíche”</div>
                    <div className="small muted">define o objetivo, não o como</div>
                  </div>
                  {showFilter && (
                    <>
                      <span className="ccc-arrow">→</span>
                      <div className="ccc">
                        <div className="ccc-tag">2 · O que importa?</div>
                        <div className="col" style={{ gap: 6 }}>
                          {phase.filter?.map((f, i) => (
                            <div key={i} className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                              <span style={{ color: f.ok ? 'var(--ok)' : 'var(--bad)', fontWeight: 800 }}>
                                {f.ok ? '✓' : '✗'}
                              </span>
                              <span>{f.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                  {showAlgo && (
                    <>
                      <span className="ccc-arrow">→</span>
                      <div className="ccc">
                        <div className="ccc-tag">3 · Como organizar</div>
                        <ol className="steps">
                          {phase.algorithm?.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ol>
                      </div>
                    </>
                  )}
                </div>

                <div className="row" style={{ gap: 10 }}>
                  {!showFilter && (
                    <button className="primary" onClick={() => setShowFilter(true)}>
                      🔍 O que importa para o preparo?
                    </button>
                  )}
                  {!showAlgo && (
                    <button className="primary" onClick={() => setShowAlgo(true)}>
                      🧩 Como organizar a solução?
                    </button>
                  )}
                  {(showFilter || showAlgo) && (
                    <button
                      className="ghost"
                      onClick={() => {
                        setShowFilter(false)
                        setShowAlgo(false)
                      }}
                    >
                      recolher
                    </button>
                  )}
                </div>
              </div>
            )}
            {phase.contrast && (
              <div className="col" style={{ gap: 12 }}>
                <div className="idea">
                  <div className="idea-tag">{phase.contrast.leftTitle}</div>
                  <div className="idea-big">{phase.contrast.leftText}</div>
                  {phase.contrast.leftNote && <div className="small muted">{phase.contrast.leftNote}</div>}
                </div>
                <div className="idea-arrow">↓</div>
                <div className="idea">
                  <div className="idea-tag">{phase.contrast.rightTitle}</div>
                  <div className="idea-big mono">{phase.contrast.rightText}</div>
                  {phase.contrast.rightNote && <div className="small muted">{phase.contrast.rightNote}</div>}
                </div>
              </div>
            )}
            {phase.concept?.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span className="pill on" style={{ flex: 'none' }}>{i + 1}</span>
                <div>
                  <b>{s.label}</b>
                  {s.detail && <div className="muted small">{s.detail}</div>}
                </div>
              </div>
            ))}
            {phase.bullets && (
              <div className="row" style={{ gap: 8 }}>
                {phase.bullets.map((b, i) => (
                  <span key={i} className="chip">{b}</span>
                ))}
              </div>
            )}
            {phase.questions && (
              <div className="col" style={{ gap: 6 }}>
                <div className="act">Perguntas-guia</div>
                <ol className="big-list">
                  {phase.questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ol>
              </div>
            )}
            {phase.analogies && (
              <div className="col" style={{ gap: 8 }}>
                <div className="act">Analogias</div>
                {phase.analogies.map((a, i) => (
                  <div key={i} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 20 }}>{a.icon}</span>
                    <div>
                      <b>{a.title}</b>
                      <div className="muted small">{a.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {phase.strategies && (
              <div className="col" style={{ gap: 8 }}>
                <div className="act">Estratégias</div>
                <ol className="big-list">
                  {phase.strategies.map((s, i) => (
                    <li key={i}>{s.name}</li>
                  ))}
                </ol>
              </div>
            )}
            {phase.note && <div className="small muted">{phase.note}</div>}
          </div>
        )}

        {phase.kind === 'debrief' && (
          <div className="col" style={{ gap: 10 }}>
            <div className="col" style={{ gap: 8 }}>
              {phase.pillars?.map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span className="pill on" style={{ flex: 'none' }}>{i + 1}</span>
                  <div>
                    <b>{p.name}</b>
                    {p.detail && <div className="muted small">{p.detail}</div>}
                  </div>
                </div>
              ))}
            </div>
            {phase.quote && <div className="quote">{phase.quote}</div>}
            {phase.question && (
              <div className="bubble" style={{ borderColor: 'var(--accent)' }}>
                <strong>Para pensar:</strong> {phase.question}
              </div>
            )}
          </div>
        )}

        {phase.kind === 'regras' && (
          <div className="col" style={{ gap: 6 }}>
            {phase.rules?.map((r, i) => (
              <div key={i} className="rule-row">
                <span className="pill on">{i + 1}</span>
                <span className="rule-text">{r}</span>
              </div>
            ))}
          </div>
        )}

        {phase.kind === 'pesquisa' && phase.research && (
          <div className="col" style={{ gap: 14 }}>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>
              <Rich text={phase.research.prompt} />
            </p>

            {phase.research.sourceUrl && (
              <div className="col" style={{ gap: 8 }}>
                <a
                  className="btn"
                  href={
                    phase.research.sourceUrl.startsWith('/') && room
                      ? `${phase.research.sourceUrl}?room=${room}`
                      : phase.research.sourceUrl
                  }
                >
                  📄 {phase.research.sourceLabel || 'Abrir a fonte'}
                </a>
                {phase.research.template && (
                  <span className="mono small muted">{phase.research.template}</span>
                )}
              </div>
            )}

            {phase.research.scaffold && (
              <div className="col" style={{ gap: 6 }}>
                <div className="act">Passo a passo</div>
                <ol className="steps">
                  {phase.research.scaffold.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            )}

            {phase.research.example && (
              <div className="model">
                <div className="act">Exemplo de resposta</div>
                <div className="model-body">
                  {phase.research.example.map((l, i) => (
                    <div key={i} className="model-row">
                      <span className="model-label">{l.label}</span>
                      <span>{l.value}</span>
                    </div>
                  ))}
                </div>
                {phase.research.exampleNote && (
                  <div className="small muted" style={{ marginTop: 8 }}>
                    {phase.research.exampleNote}
                  </div>
                )}
              </div>
            )}

            {phase.research.hint && <div className="small muted">{phase.research.hint}</div>}
          </div>
        )}

        {phase.timeline && <Timeline spec={phase.timeline} />}

        {phase.kind === 'single' && (
          <div className="col" style={{ gap: 12, marginTop: 8 }}>
            {phase.options?.map((o) => {
              const selected = sent === o.id
              const showCorrect = revealed && (phase.correctIds || []).includes(o.id)
              const showWrong = revealed && selected && !(phase.correctIds || []).includes(o.id)
              const cls = ['opt', selected ? 'sel' : '', showCorrect ? 'correct' : '', showWrong ? 'wrong' : '']
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  key={o.id}
                  className={cls}
                  disabled={locked}
                  onClick={() => {
                    setSent(o.id)
                    sfxClick()
                    sendVote(room, playerId || 'anon', phase.id, o.id)
                  }}
                >
                  <span>{o.label}</span>
                  <span>{selected ? '👉' : ''}</span>
                </button>
              )
            })}
          </div>
        )}

        {phase.kind === 'multi' && (
          <div className="col" style={{ gap: 12, marginTop: 8 }}>
            {phase.options?.map((o) => {
              const on = multi.includes(o.id)
              const missing = revealed && !multi.includes(o.id) && (phase.correctIds || []).includes(o.id)
              const extra = revealed && multi.includes(o.id) && !(phase.correctIds || []).includes(o.id)
              const cls = ['opt', on ? 'sel' : '', revealed && (phase.correctIds || []).includes(o.id) ? 'correct' : '', extra ? 'wrong' : '']
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  key={o.id}
                  className={cls}
                  disabled={locked}
                  onClick={() => setMulti((m) => (m.includes(o.id) ? m.filter((x) => x !== o.id) : [...m, o.id]))}
                >
                  <span>{o.label}</span>
                  <span>{on ? '✅' : missing ? '＋' : ''}</span>
                </button>
              )
            })}
            <button
              className="primary"
              disabled={locked || multi.length === 0}
              onClick={() => {
                const enc = encodeChoice('multi', multi)
                setSent(enc)
                sfxClick()
                sendVote(room, playerId || 'anon', phase.id, enc)
              }}
            >
              {diff ? 'reenviar seleção' : 'enviar seleção'}
            </button>
          </div>
        )}

        {phase.kind === 'order' && (
          <div className="col" style={{ gap: 10, marginTop: 8 }}>
            <div className="small muted">Arraste para reordenar — ou use ▲ ▼.</div>
            {seq.map((id, i) => {
              const o = phase.options?.find((x) => x.id === id)
              return (
                <div
                  key={id}
                  className="order-row"
                  draggable={!locked}
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const from = Number(e.dataTransfer.getData('text/plain'))
                    if (from === i || Number.isNaN(from)) return
                    setSeq((s) => {
                      const n = [...s]
                      const [m] = n.splice(from, 1)
                      n.splice(i, 0, m)
                      return n
                    })
                  }}
                >
                  <span className="order-num">{i + 1}</span>
                  <span className="order-label">{o?.label}</span>
                  <span className="order-ctrl">
                    <button onClick={() => moveSeq(i, -1)} disabled={locked || i === 0}>
                      ▲
                    </button>
                    <button onClick={() => moveSeq(i, 1)} disabled={locked || i === seq.length - 1}>
                      ▼
                    </button>
                  </span>
                </div>
              )
            })}
            <button
              className="primary"
              disabled={locked || seq.length !== (phase.options?.length || 0)}
              onClick={() => {
                const enc = encodeChoice('order', seq)
                setSent(enc)
                sfxClick()
                sendVote(room, playerId || 'anon', phase.id, enc)
              }}
            >
              {diff ? 'reenviar ordem' : 'enviar ordem'}
            </button>
          </div>
        )}

        {phase.kind === 'premiacao' && (
          <div className="col" style={{ gap: 12, alignItems: 'center' }}>
            <CharAvatar c={char} size={120} />
            <div style={{ fontSize: 22, fontWeight: 800 }}>
              {myRank >= 0 ? `${myRank + 1}º lugar` : 'Parabéns!'}
            </div>
            <div className="bubble" style={{ textAlign: 'center' }}>
              Parabéns, {name}! {myRank === 0 ? 'Você foi o 1º! 🏆' : 'Você jogou muito bem. 🎉'}
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className="pill">{score.score} pts</span>
              {myRank >= 0 && <span className="pill">{myRank + 1}º lugar</span>}
            </div>
            {wrong.length > 0 && (
              <div className="col" style={{ gap: 6, width: '100%' }}>
                <div className="act">Para revisitar</div>
                {wrong.map((id) => (
                  <div key={id} className="small muted">
                    • {phases.find((p) => p.id === id)?.title || id}
                  </div>
                ))}
              </div>
            )}
            <div className="small muted" style={{ textAlign: 'center' }}>{phase.prompt}</div>
          </div>
        )}

        {phase.kind === 'info' && <p className="muted">Aguarde o apresentador.</p>}
        {countdown === 0 && !revealed && <p className="pill off">⏱ tempo esgotado</p>}
        {diff && !revealed && countdown !== 0 && (
          <p className="muted small">Resposta enviada. Olhe a tela do apresentador.</p>
        )}
        {revealed && isInteractive(phase.kind) && (
          <p className={isCorrect(phase, sent) ? 'pill on' : 'pill off'}>
            {isCorrect(phase, sent) ? 'Você acertou! +10' : 'Não foi dessa vez.'}
          </p>
        )}
        {revealed && phase.explain && (
          <div className="bubble" style={{ borderColor: 'var(--ok)' }}>
            <strong>Por quê:</strong> {phase.explain}
          </div>
        )}

        {phase.sources && (
          <div className="small muted" style={{ marginTop: 4 }}>
            <strong>Fontes:</strong> {phase.sources.join(' · ')}
          </div>
        )}
      </div>
    </div>
  )
}

export default function PlayPage() {
  return (
    <Suspense fallback={<div className="wrap">carregando…</div>}>
      <PlayerInner />
    </Suspense>
  )
}