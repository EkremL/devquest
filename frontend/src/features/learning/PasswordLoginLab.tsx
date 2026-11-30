import { useState } from 'react'
import { Database, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './module-three-outcomes.css'

type Activity = { report: ReportActivity }
const envelopes=[{id:'input',label:'Inbound command'},{id:'output',label:'Public success receipt'}] as const
export function LoginCommand({report}:Activity) {
  const [view,setView]=useState<'input'|'output'>('input')
  const [trust,setTrust]=useState(true)
  const [expose,setExpose]=useState(true)
  const [seen,setSeen]=useState<string[]>([])
  const [result,setResult]=useState('')
  function clear(){setResult('');report()}
  return <div className="mx-canvas m3-lab m3-login" data-work="login-command">
    <LabHeading label="Boundary inspector" title="A JSON body arrived. Has anyone verified it?">
      Inspect both sides of the API. Build an unverified request token and project a narrow success receipt.
    </LabHeading>
    <Switcher label="Login boundary" options={envelopes} value={view} onChange={id=>{setView(id);clear()}}/>
    <div className="ir-split"><div className="ir-controls">
      {view==='input'?<label><input type="checkbox" checked={trust} onChange={e=>{setTrust(e.target.checked);clear()}}/> Treat the submitted command as authenticated</label>:
        <label><input type="checkbox" checked={expose} onChange={e=>{setExpose(e.target.checked);clear()}}/> Serialize the entire framework result</label>}
    </div><pre className="ir-code" aria-label="Selected contract preview">{view==='input'?
      '{\n  "identifier": "iris@example.test",\n  "password": "[fictional fixture]"\n}':
      expose?'{\n  "principal": "[internal object]",\n  "authorities": "[internal grants]"\n}':'{ "status": "signed-in" }'}</pre></div>
    <button className="primary-button" type="button" onClick={()=>{
      const good=view==='input'?!trust:!expose
      const next=good?[...new Set([...seen,view])]:seen
      setSeen(next);setResult(view==='input'?(good?'Unverified token prepared':'Trusted state assigned too early'):
        (good?'Public receipt verified':'Internal state exposed'));report(next.length===2)
    }}>Validate selected contract</button>
    {result&&<Feedback title={result} tone={(view==='input'?!trust:!expose)?'trusted':'rejected'}>
      {view==='input'?(trust?'The password and identifier still need verification.':'The input token can go to AuthenticationManager as unverified evidence.'):
        (expose?'A framework principal should stay inside the application.':'The public receipt is independent of the authentication object.')}
    </Feedback>}
  </div>
}

const stages=[
  {id:'manager',label:'AuthenticationManager',icon:KeyRound,value:'Select the DAO provider',tone:'identity'},
  {id:'lookup',label:'UserDetailsService',icon:Database,value:'Read detached stored account',tone:'identity'},
  {id:'match',label:'PasswordEncoder',icon:Fingerprint,value:'Compare using matches(raw, stored)',tone:'pending'},
  {id:'result',label:'Provider result',icon:ShieldCheck,value:'Return verified Authentication',tone:'trusted'},
] as const
export function ManagerTrace({report}:Activity) {
  const [step,setStep]=useState(-1)
  const [selected,setSelected]=useState('')
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab m3-login" data-work="login-manager">
    <LabHeading label="Provider trace" title="Follow the success result back to its caller">
      Advance the valid fixture, then inspect the ownership of each reached stage. The diagram focuses on credential comparison; account checks are explored below.
    </LabHeading>
    <TechnicalPath label="Manager → stored account → password comparison → result" nodes={stages.map((node,i)=>i<=step?node:{...node,value:'Waiting',tone:'quiet'})}
      selected={selected} onSelect={id=>{
        if(stages.findIndex(node=>node.id===id)>step){setSelected('');return}
        const next=[...new Set([...seen,id])]
        setSelected(id);setSeen(next);report(next.length===stages.length)
      }}/>
    <button className="primary-button" type="button" disabled={step===3} onClick={()=>{setStep(step+1);report()}}>Advance authentication</button>
    <Feedback title={seen.length+' of 4 stages inspected'} tone={seen.length===4?'trusted':'identity'}>
      {selected==='result'?'The caller receives a verified object. Within this trace no session has been committed.':
        stages.find(node=>node.id===selected)?.value??'Select a reached stage to inspect its responsibility.'}
    </Feedback>
  </div>
}

const accounts=[{id:'active',label:'Active account'},{id:'locked',label:'Locked account'},{id:'disabled',label:'Disabled account'}] as const
type Account=typeof accounts[number]['id']
export function AccountGate({report}:Activity) {
  const [account,setAccount]=useState<Account>('active')
  const [matches,setMatches]=useState(true)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const label=account==='active'?(matches?'Authentication accepted':'Password mismatch'):
    account==='locked'?'Locked account rejected':'Disabled account rejected'
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab m3-login" data-work="login-account">
    <LabHeading label="Decision fixtures" title="Hold the evidence steady and change the account">
      Compare the active account with matching and wrong evidence. Keep matching evidence for both status rejections.
    </LabHeading>
    <Switcher label="Account fixture" options={accounts} value={account} onChange={id=>{setAccount(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={matches} onChange={e=>{setMatches(e.target.checked);clear()}}/> Submitted fixture would match the verifier</label>
    <div className="m3-lanes">
      <div><strong>Stored status</strong><code>{account}</code></div>
      <div><strong>Evidence fixture</strong><code>{matches?'Matching':'Wrong'}</code></div>
      <div><strong>Manager outcome</strong><code>{checked?label:'Awaiting evaluation'}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,account+(matches?':match':':wrong')])]
      setSeen(next);setChecked(true);report(['active:match','active:wrong','locked:match','disabled:match'].every(value=>next.includes(value)))
    }}>Run authentication decision</button>
    {checked&&<Feedback title={label} tone={account==='active'&&matches?'trusted':'rejected'}>
      {account!=='active'?'Status blocks the outcome even if the supplied fixture would match. The model makes no claim about invocation order.':
        matches?'The status and credential conditions pass.':'The account was eligible, but the credential did not verify.'}
    </Feedback>}
  </div>
}

export function ContextContinuity({report}:Activity) {
  const [accepted,setAccepted]=useState(true)
  const [persist,setPersist]=useState(false)
  const [stage,setStage]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const nextIdentity=accepted&&persist
  function clear(){setStage(0);report()}
  return <div className="mx-canvas m3-lab m3-login" data-work="login-context">
    <LabHeading label="Two-request timeline" title="A successful login response can still leave the next request anonymous">
      Compare success with a request-local context, success with a saved context, and a failed credential attempt. Assume the next request carries the resulting session ID when one exists.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={accepted} onChange={e=>{setAccepted(e.target.checked);clear()}}/> Manager returns verified identity</label>
      <label><input type="checkbox" checked={persist} onChange={e=>{setPersist(e.target.checked);clear()}}/> Apply session policy and save the context</label>
    </div>
    <div className="m3-lanes">
      <div><strong>Sign-in request</strong><code>{stage===0?'Ready':accepted?'Verified current context':'Credential failure'}</code></div>
      <div><strong>Repository</strong><code>{stage===0?'Ready':nextIdentity?'Saved context':'No new saved context'}</code></div>
      <div><strong>Next request</strong><code>{stage<2?'Waiting':nextIdentity?'Restored verified identity':'Anonymous'}</code></div>
    </div>
    <button className="primary-button" type="button" disabled={stage===2} onClick={()=>{
      const next=stage===1?[...new Set([...seen,accepted?(persist?'saved':'current'):'failed'])]:seen
      setSeen(next);setStage(stage+1);report(next.length===3)
    }}>Advance request timeline</button>
    {stage===2&&<Feedback title={nextIdentity?'Identity restored':'No identity restored'} tone={nextIdentity?'trusted':'pending'}>
      {nextIdentity?'The configured repository restored the saved context using the session.':
        accepted?'The current request succeeded, but the context was never saved.':'A failed credential attempt cannot save a new authenticated context.'}
    </Feedback>}
  </div>
}

export function LoginAudit({report}:Activity) {
  const [neutral,setNeutral]=useState(false)
  const [safe,setSafe]=useState(false)
  const [committed,setCommitted]=useState(false)
  const [checked,setChecked]=useState(false)
  const good=neutral&&safe&&committed
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab m3-login" data-work="login-audit">
    <LabHeading label="Incident review" title="The success counter rose while session writes were failing">
      Repair the public failure response, event fields and success boundary. Inspect the projected audit outcome for a context write failure.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={neutral} onChange={e=>{setNeutral(e.target.checked);clear()}}/> Use consistent public credential failures</label>
      <label><input type="checkbox" checked={safe} onChange={e=>{setSafe(e.target.checked);clear()}}/> Log only approved audit fields</label>
      <label><input type="checkbox" checked={committed} onChange={e=>{setCommitted(e.target.checked);clear()}}/> Record completion after context save</label>
    </div><dl className="ir-display">
      <div><dt>Locked / unknown credential response</dt><dd>{neutral?'Generic failure / generic failure':'Account locked / account missing'}</dd></div>
      <div><dt>Projected event fields</dt><dd>{safe?'event category · correlation ID':'event category · raw request body'}</dd></div>
      <div><dt>Storage failure audit</dt><dd>{committed?'Manager accepted · context save failed':'Sign-in completed'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(good)}}>Verify sign-in incident repair</button>
    {checked&&<Feedback title={good?'Sign-in incident repair verified':'Sign-in incident repair incomplete'} tone={good?'trusted':'rejected'}>
      {good?'The credential contract stays neutral, the event excludes secrets, and a failed write does not count as a completed sign-in.':
        [neutral?'':'The client can distinguish account states.',safe?'':'The event admits the credential body.',committed?'':'Completion counts a failed context write.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
