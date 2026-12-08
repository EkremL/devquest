import { useState } from 'react'
import { ArrowDown, ArrowRight, Database, Split } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './registration-press.css'

type Props = { report: ReportActivity }

export function IntakeStencil({ report }: Props) {
  const [extra,setExtra] = useState(true)
  const [receipt,setReceipt] = useState<'accepted' | 'rejected'>()
  const [history,setHistory] = useState<string[]>([])
  function feed() {
    const result = extra ? 'rejected' : 'accepted'
    const next = [...new Set([...history,result])]
    setReceipt(result)
    setHistory(next)
    report(next.length === 2)
  }
  return <section className="als rp-stencil" aria-label="Registration intake stencil">
    <h3>What makes it through the intake?</h3>
    <p>Feed this envelope through strict binding. Then change the payload and try again.</p>
    <div className="rp-envelope">
      <span><code>email</code><strong>iris@example.test</strong></span>
      <span><code>password</code><strong>Fixture value withheld</strong></span>
      <button type="button" aria-pressed={extra} onClick={() => {setExtra(!extra);setReceipt(undefined);report()}}>
        <code>role</code> {extra ? '· Remove from envelope' : '· Put back in envelope'}
      </button>
    </div>
    <div className="rp-aperture" data-receipt={receipt}><ArrowDown aria-hidden="true"/><button type="button" onClick={feed}>Feed request</button><ArrowDown aria-hidden="true"/></div>
    <div className="rp-output" aria-live="polite">
      {receipt === 'accepted' ? <><strong>202 · Intake accepted</strong><code>{'{"status":"request-received"}'}</code><span>Queue command: email and password</span></> :
        receipt === 'rejected' ? <><strong>400 · Envelope rejected</strong><span>Unknown property. No command reached the queue.</span></> :
          <span>Waiting for binding and validation</span>}
    </div>
  </section>
}

type Stage = 'start' | 'empty' | 'present' | 'staged' | 'committed' | 'duplicate' | 'rolled-back'
type Writer = 0 | 1
const blank: [Stage,Stage] = ['start','start']
const stageLabel: Record<Stage,string> = {
  start:'No observation',empty:'Key absent',present:'Key already present',staged:'Pair staged',
  committed:'Pair committed',duplicate:'Unique key refused', 'rolled-back':'Pair rolled back',
}
const nextLabel: Partial<Record<Stage,string>> = {start:'Read canonical key',empty:'Stage two rows',staged:'Commit staged pair'}

export function CommitSpool({ report }: Props) {
  const [stages,setStages] = useState<[Stage,Stage]>(blank)
  const [missingRole,setMissingRole] = useState(false)
  const [evidence,setEvidence] = useState<Stage[]>([])
  const committed = stages.includes('committed')
  function advance(writer:Writer) {
    const stage = stages[writer]
    const next:Stage | undefined = stage === 'start' ? committed ? 'present' : 'empty' :
      stage === 'empty' ? 'staged' :
      stage === 'staged' ? committed ? 'duplicate' : missingRole ? 'rolled-back' : 'committed' : undefined
    if(!next) return
    const updated:[Stage,Stage] = [...stages]
    updated[writer] = next
    setStages(updated)
    const history = [...new Set([...evidence,next])]
    setEvidence(history)
    report(history.includes('duplicate') && history.includes('rolled-back'))
  }
  return <section className="als rp-spool" aria-label="Concurrent registration commit canvas">
    <h3>Two writers. One canonical address.</h3>
    <p>Try reading both keys before either transaction commits. Then replay with a missing default role.</p>
    <div className="rp-key"><code>iris@example.test</code><span>Canonical key shared by both writers</span></div>
    <div className="rp-staging">
      {([0,1] as const).map(writer => <div className="rp-worker" key={writer} data-stage={stages[writer]}>
        <header><strong>Writer {writer === 0 ? 'A' : 'B'}</strong><code>{writer === 0 ? 'Iris@EXAMPLE.TEST' : 'iris@example.test'}</code></header>
        <div className="rp-buffer" aria-live="polite">
          <strong>{stageLabel[stages[writer]]}</strong>
          {stages[writer] === 'staged' ? <><span>account</span><span>membership</span></> :
            <span>{stages[writer] === 'duplicate' ? 'Named UNIQUE constraint' : stages[writer] === 'rolled-back' ?
              'Required MEMBER unavailable' : 'No pending rows'}</span>}
        </div>
        <button type="button" aria-label={`Writer ${writer === 0 ? 'A' : 'B'}: ${nextLabel[stages[writer]] ?? 'finished'}`}
          disabled={!nextLabel[stages[writer]]} onClick={() => advance(writer)}>{nextLabel[stages[writer]] ?? 'Finished'}</button>
      </div>)}
    </div>
    <div className="rp-commit-line"><span>COMMIT BOUNDARY</span><ArrowDown aria-hidden="true"/></div>
    <div className="rp-store" aria-live="polite"><Database aria-hidden="true"/><div><strong>Durable PostgreSQL rows</strong>
      <p>{committed ? '1 account · 1 membership' : '0 accounts · 0 memberships'}</p></div></div>
    <div className="als-controls">
      <button type="button" aria-pressed={missingRole} disabled={stages.some(stage => stage !== 'start')}
        onClick={() => {setMissingRole(!missingRole);report()}}>{missingRole ? 'Default MEMBER missing' : 'Default MEMBER present'}</button>
      <button type="button" onClick={() => setStages(blank)}>Replay schedule</button>
    </div>
    <p role="status">{evidence.includes('duplicate') && evidence.includes('rolled-back') ?
      'Both boundaries verified. Uniqueness kept one pair. Missing membership kept neither row.' :
      'The simulation stages a pair and publishes it only at commit.'}</p>
  </section>
}

export function ReceiptLens({ report }: Props) {
  const [mode,setMode] = useState<'revealing' | 'uniform'>('revealing')
  const [checked,setChecked] = useState<string[]>([])
  const [active,setActive] = useState<'new' | 'duplicate'>()
  const equal = mode === 'uniform' && checked.includes('new') && checked.includes('duplicate')
  function project(which:'new' | 'duplicate') {
    const next = [...new Set([...checked,which])]
    setChecked(next)
    setActive(which)
    report(mode === 'uniform' && next.length === 2)
  }
  return <section className="als rp-receipts" aria-label="Registration receipt comparison">
    <h3><Split className="als-workbench-icon" aria-hidden="true"/> Same intake. Different durable outcomes.</h3>
    <div className="als-controls">
      <button type="button" aria-pressed={mode === 'uniform'} onClick={() => {
        setMode(mode === 'revealing' ? 'uniform' : 'revealing');setChecked([]);setActive(undefined);report()
      }}>{mode === 'revealing' ? 'Fit bounded response' : 'Restore revealing response'}</button>
    </div>
    <div className="rp-receipt-grid">
      {(['new','duplicate'] as const).map(kind => <div key={kind}>
        <span>Restricted evidence</span>
        <strong>{kind === 'new' ? 'Pair committed' : 'Duplicate refused'}</strong>
        <button type="button" aria-pressed={active === kind} onClick={() => project(kind)}>
          <ArrowRight aria-hidden="true"/> Expose {kind === 'new' ? 'new-account' : 'duplicate'} receipt</button>
        <code>{checked.includes(kind) ? mode === 'uniform' ? '202 · {"status":"request-received"}' :
          kind === 'new' ? '201 · {"status":"created"}' : '409 · {"status":"existing-account"}' : 'No public observation'}</code>
      </div>)}
    </div>
    <p role="status">{equal ? 'Both public observations match. The storage outcomes still differ.' :
      'Compare changes in the observable status and body across the two worker outcomes.'}</p>
  </section>
}
