import { useState } from 'react'
import { ArrowDown, BookOpenCheck, LockKeyhole } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './sign-in-ledger.css'

type Props={report:ReportActivity}
type Proof='matching'|'mismatch'

export function LoginReceiptBuilder({report}:Props) {
  const [proof,select]=useState<Proof>('matching')
  const [step,advance]=useState(0)
  const [seen,observe]=useState<Proof[]>([])
  const accepted=proof==='matching'
  function next(){
    if(step===3){advance(0);return}
    advance(step+1)
    const observed=step===2?[...new Set([...seen,proof])]:seen
    observe(observed)
    report(observed.length===2)
  }
  return <section className="sign-in-ledger" data-sign-in="command">
    <header><LockKeyhole size={25} aria-hidden="true"/><div><p>Sign-in record / credential boundary</p><h3>What can a login receipt actually prove?</h3>
      <p>Choose a fictional input, create the unverified token and ask the manager for a decision before issuing a minimal response.</p></div></header>
    <div className="si-choices" role="group" aria-label="Login credential fixture">
      <button type="button" aria-pressed={accepted} onClick={()=>{select('matching');advance(0)}}>Matching proof</button>
      <button type="button" aria-pressed={!accepted} onClick={()=>{select('mismatch');advance(0)}}>Rejected proof</button>
    </div>
    <div className="si-forms">
      <div><span>Private · supplied command</span><code>identifier = iris</code><code>password = [withheld]</code>
        <p>{step>0?'UsernamePasswordAuthenticationToken · unverified input':'Command received'}</p></div>
      <div><span>Private · manager result</span><strong>{step<2?'Awaiting verification':accepted?'Trusted Authentication':'BadCredentialsException'}</strong>
        <p>{step<2?'The DTO does not establish identity.':accepted?'Principal iris · credentials erased in this fixture':'No authenticated return'}</p></div>
      <div><span>Public · bounded receipt</span><code>{step<3?'Awaiting response':accepted?'{"status":"accepted"}':'{"code":"login_failed"}'}</code>
        <p>{step<3?'Public response excludes credentials.':accepted?'The provider accepted the proof. Session persistence is a separate observation.':'The provider result stays in restricted diagnostics.'}</p></div>
    </div>
    <button type="button" onClick={next}>{['Create request token','Ask authentication manager','Issue bounded receipt','Replay this command'][step]}</button>
    <p className="si-status" role="status">{step===1?'Token created. It still carries unverified evidence.':step>=2?accepted?
      'The trusted result is separate from the submitted request.':'Verification failed. No caller was established.':'Check both proof fixtures.'} {seen.length} of 2 receipts reviewed.</p>
  </section>
}

type Evidence = {code:string;manager:string;save:string;later:string;id:string}
const attempts=[
  {id:'without-save',code:'200 · sign-in claimed',manager:'Authentication accepted',save:'No session context saved',later:'Anonymous · protected route challenged'},
  {id:'stored',code:'200 · sign-in accepted',manager:'Authentication accepted',save:'SecurityContextRepository saved',later:'Restored iris · protected route reached'},
  {id:'failure',code:'Generic credential failure',manager:'Verification refused',save:'No authenticated context to save',later:'Anonymous · protected route challenged'},
] as const

export function LoginContinuityLedger({report}:Props) {
  const [persist,repair]=useState(false)
  const [first,run]=useState<Evidence>()
  const [followUp,confirm]=useState(false)
  const [seen,observe]=useState<string[]>([])
  function login(proof:Proof) {
    run(proof==='mismatch'?attempts[2]:persist?attempts[1]:attempts[0])
    confirm(false)
    report()
  }
  function openNext(){
    if(!first)return
    confirm(true)
    const recorded=[...new Set([...seen,first.id])]
    observe(recorded)
    report(recorded.length===3)
  }
  return <section className="sign-in-ledger si-continuity" data-sign-in="continuity">
    <header><BookOpenCheck size={25} aria-hidden="true"/><div><p>Sign-in audit / two HTTP requests</p><h3>Reconcile the green login with the next request.</h3>
      <p>The session-backed fixture reports a manager success even when its login integration omits an explicit context save. Gather that discrepancy and verify the repair with accepted and rejected proof.</p></div></header>
    <div className="si-audit-chain">
      <div className="si-audit-head"><span>Request 1</span><strong>Authentication receipt</strong>
        <div className="si-choices"><button type="button" onClick={()=>login('matching')}>Send verified proof</button><button type="button" onClick={()=>login('mismatch')}>Send rejected proof</button></div>
        <dl><div><dt>Manager observation</dt><dd>{first?.manager??'Pending'}</dd></div><div><dt>Public outcome</dt><dd>{first?.code??'Pending'}</dd></div></dl></div>
      <div className="si-storage"><span><ArrowDown size={16} aria-hidden="true"/> Between requests</span>
        <button type="button" aria-pressed={persist} onClick={()=>{repair(!persist);run(undefined);confirm(false);report()}}>{persist?'Omit explicit context save':'Wire explicit context save'}</button>
        <strong>{first?.save??'No save observed yet'}</strong></div>
      <div className="si-audit-tail"><span>Request 2 · same client · no new proof</span><strong>{followUp?first?.later:'Awaiting follow-up'}</strong>
        <button type="button" disabled={!first||followUp} onClick={openNext}>Open protected follow-up</button></div>
    </div>
    <p className="si-status" role="status">{!followUp?'Use the second request as independent evidence.':first?.id==='without-save'?
      'A manager acceptance did not establish a usable session. No context was saved.':first?.id==='stored'?
      'The saved context supplied the later identity. Resource permissions still apply.':
      'Rejected proof established no identity or authenticated session.'} {seen.length} of 3 sign-in journeys verified.</p>
  </section>
}
