import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './intent-proof-desk.css'

type Props = { report: ReportActivity }
const requests = [
  { label:'Current browser tab', credential:'Eligible session cookie', expected:'Revision B', proof:'B' },
  { label:'Tab after sign-in', credential:'New session cookie', expected:'Revision C', proof:'B' },
  { label:'Cookie-free native client', credential:'Explicit bearer only', expected:'Outside this token check', proof:'None' },
] as const
const proofChoices = ['B','C','None'] as const

export function IntentProofDesk({ report }: Props) {
  const [selected, setSelected] = useState(0)
  const [proof, setProof] = useState<(typeof proofChoices)[number]>('None')
  const [observations, setObservations] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const request = requests[selected]
  const requires = selected !== 2
  const allowed = !requires || (selected === 0 ? proof === 'B' : proof === 'C')
  function inspect() {
    const observation = selected === 0 && allowed ? 'current' : selected === 1 && proof === 'B' ? 'stale' :
      selected === 1 && allowed ? 'fresh' : selected === 2 && proof === 'None' ? 'native' : ''
    const next = observation ? [...new Set([...observations, observation])] : observations
    setObservations(next)
    setChecked(true)
    report(next.length === 4)
  }
  return (
    <section className="so intent-desk" aria-label="Request intent proof desk">
      <h3>Find the proof that belongs to this request.</h3>
      <p>Reuse the older tab’s proof after sign-in, then repair it. Compare that browser flow with the cookie-free client.</p>
      <div className="so-controls">{requests.map(({label,proof},index) => <button type="button" key={label} aria-pressed={selected === index}
        onClick={() => { setSelected(index); setProof(proof); setChecked(false); report() }}>{label}</button>)}</div>
      <div className="intent-fold">
        <div><small>Credential delivery</small><strong>{request.credential}</strong></div>
        <div><small>Server’s expected proof</small><strong>{request.expected}</strong></div>
        <div className="intent-received"><small>Independently submitted proof</small>
          <div className="so-controls">{proofChoices.map(value => <button key={value} type="button" aria-pressed={proof === value}
            onClick={() => { setProof(value); setChecked(false); report() }}>{value === 'None' ? 'No proof' : 'Proof '+value}</button>)}</div>
        </div>
        <div data-state={checked ? allowed ? 'accepted' : 'refused' : 'waiting'}>
          <small>Intent decision</small><strong>{!checked ? 'Awaiting check' : !requires ? 'Continue to bearer checks' : allowed ? 'Proof matched' : 'Request stopped'}</strong>
        </div>
      </div>
      <div className="so-controls"><button type="button" onClick={inspect}>Compare with expected proof</button></div>
      <p className="so-note" role="status">{checked ? !requires ? 'The native route accepts no ambient credentials. Its bearer authorization is a separate check.' :
        allowed ? 'The submitted proof belongs to the current session. Authorization still follows.' :
          'The browser still has an eligible credential. The current session does not accept this proof.' : 'Identity evidence and request intent come from separate inputs.'} {observations.length}/4 observations.</p>
    </section>
  )
}

const integrityProbes = ['Browser without proof','Browser with current proof','Cookie-free native write'] as const
export function IntentRelease({ report }: Props) {
  const [protect, setProtect] = useState(false)
  const [clientUpdated, setClientUpdated] = useState(false)
  const [outcomes, setOutcomes] = useState<Record<string,string>>({})
  function change(action:()=>void) {
    action()
    setOutcomes({})
    report()
  }
  function run(index:number) {
    const outcome = index === 2 ? 'Native write permitted by bearer policy' :
      index === 0 ? protect ? 'Refused · stored report unchanged' : 'Unsafe · missing proof accepted' :
      protect && !clientUpdated ? 'Legitimate request refused · representation mismatch' : 'Authorized browser write confirmed'
    const next = {...outcomes,[integrityProbes[index]]:outcome}
    setOutcomes(next)
    report(protect && clientUpdated && integrityProbes.every(key=>key in next))
  }
  return (
    <section className="so intent-release" aria-label="Browser and native request integrity regression">
      <h3>Protect the browser route and keep its client working.</h3>
      <p>Repair the required server check and the client’s submitted proof. The native route remains bearer-only.</p>
      <div className="so-controls">
        <button type="button" aria-pressed={protect} onClick={() => change(()=>setProtect(!protect))}>Require browser intent proof</button>
        <button type="button" aria-pressed={clientUpdated} onClick={() => change(()=>setClientUpdated(!clientUpdated))}>Submit current request representation</button>
      </div>
      <div className="intent-regression">{integrityProbes.map((name,index)=><div key={name}>
        <button type="button" onClick={()=>run(index)}>{name}</button><span>{outcomes[name]??'No evidence for this configuration'}</span>
      </div>)}</div>
      <p className="so-note" role="status">{Object.keys(outcomes).length}/3 checked. {protect && clientUpdated && Object.keys(outcomes).length===3 ?
        'Both legitimate paths work. The missing-proof request leaves protected state unchanged.' : 'Each repair starts a fresh set of observations.'}</p>
    </section>
  )
}
