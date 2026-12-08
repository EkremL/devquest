import { useState } from 'react'
import { ArrowDown, ArrowRight, Link2, Unlink, Workflow } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './authentication-handoff.css'

type Props = { report: ReportActivity }
const proofCases = ['Matching evidence','Wrong password','Locked account'] as const
type Proof = typeof proofCases[number]
const checkpoints = ['HTTP command','Submitted token','Manager decision','Public receipt']

export function ProviderPrism({ report }:Props) {
  const [sample,setSample] = useState<Proof>(proofCases[0])
  const [step,setStep] = useState(0)
  const [observed,setObserved] = useState<Proof[]>([])
  const accepted = sample === 'Matching evidence'
  const failure = sample === 'Locked account' ? 'LockedException' : 'BadCredentialsException'
  function advance() {
    const nextStep = step+1
    setStep(nextStep)
    if(nextStep !== 3) { report();return }
    const next = [...new Set([...observed,sample])]
    setObserved(next)
    report(next.length === 3)
  }
  const data = ['identifier + credential evidence','UsernamePasswordAuthenticationToken · unauthenticated',
    accepted ? 'Authentication · verified principal and authorities' : failure,
    accepted ? '200 · sign-in accepted' : '401 · login failed']
  return <section className="als ah-provider" aria-label="Login token and provider evidence">
    <h3><Workflow className="als-workbench-icon" aria-hidden="true"/> Follow the proof, then look at the receipt.</h3>
    <div className="als-controls" role="group" aria-label="Login fixture">
      {proofCases.map(proof => <button type="button" key={proof} aria-pressed={sample === proof}
        onClick={() => {setSample(proof);setStep(0)}}>{proof}</button>)}
    </div>
    <ol className="ah-trace">
      {checkpoints.map((name,index) => <li key={name} data-phase={index === step ? 'active' : index < step ? 'seen' : 'pending'}
        data-failure={index === 2 && step >= 2 && !accepted}>
        <span>{index + 1}</span><div><strong>{name}</strong><code>{index <= step ? data[index] : 'Awaiting this frame'}</code></div>
      </li>)}
    </ol>
    <div className="als-controls"><button type="button" disabled={step === 3} onClick={advance}>Advance to {checkpoints[step+1] ?? 'end'}</button>
      <button type="button" onClick={() => setStep(0)}>Replay request</button></div>
    <p role="status">{step === 3 ? accepted ? 'The result is authenticated. The receipt carries a bounded status.' :
      'The public receipt stays uniform across credential and account refusals.' :
      'A submitted token is a carrier for the learner’s fictional evidence.'}</p>
  </section>
}

export function SessionCrossing({ report }:Props) {
  const [wire,setWire] = useState(false)
  const [first,setFirst] = useState<'accepted'|'rejected'>()
  const [stored,setStored] = useState(false)
  const [second,setSecond] = useState<'restored'|'anonymous'>()
  const [proof,setProof] = useState<string[]>([])
  function login(valid:boolean) {
    setFirst(valid ? 'accepted' : 'rejected')
    setStored(valid && wire)
    setSecond(undefined)
    report()
  }
  function follow() {
    setSecond(stored ? 'restored' : 'anonymous')
    const observation = stored ? 'restored' : first === 'accepted' ? 'omitted' : 'rejected'
    const next = [...new Set([...proof,observation])]
    setProof(next)
    report(next.length === 3)
  }
  return <section className="als ah-crossing" aria-label="Two-request identity bridge">
    <h3>Did the identity make it into the next request?</h3>
    <p>Run the same client with and without the repository connection. Send a rejected proof as your control.</p>
    <div className="ah-bridge">
      <div className="ah-request"><span>First request</span><code>POST /login</code>
        <button type="button" onClick={() => login(true)}>Send matching evidence</button>
        <button type="button" onClick={() => login(false)}>Send wrong password</button>
        <strong>{first === 'accepted' ? '200 · Authenticated result' : first === 'rejected' ? '401 · Login failed' : 'Waiting for evidence'}</strong>
      </div>
      <div className="ah-link" data-stored={stored} data-connected={wire}>
        <ArrowRight aria-hidden="true" className="ah-arrow"/>
        <div><span>Between requests</span>
          <button type="button" aria-pressed={wire} onClick={() => {
            setWire(!wire);setFirst(undefined);setStored(false);setSecond(undefined);report()
          }}>{wire ? <Link2 aria-hidden="true"/> : <Unlink aria-hidden="true"/>} {wire ? 'Context save connected' : 'Context save missing'}</button>
          <strong>{stored ? 'Stored context: iris' : 'Stored context: empty'}</strong></div>
        <ArrowDown aria-hidden="true" className="ah-down"/>
      </div>
      <div className="ah-request"><span>Second request</span><code>GET /tickets</code>
        <button type="button" disabled={!first} onClick={follow}>Observe next request</button>
        <strong>{second === 'restored' ? 'Restored principal: iris' : second === 'anonymous' ? 'Anonymous · challenge' : 'No new password supplied'}</strong></div>
    </div>
    <p role="status">{second === 'restored' ? 'The configured repository restored a previously saved identity. The endpoint still evaluates authorization.' :
      second === 'anonymous' ? first === 'accepted' ? 'The manager accepted the first request. The missing save left the second request anonymous.' :
        'Rejected proof produced no authenticated context to restore.' : 'Trace a fresh client context through both HTTP frames.'}</p>
  </section>
}
