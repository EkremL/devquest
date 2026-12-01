import { useState } from 'react'
import { Clock3, Fingerprint, Network, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './abuse-protection-lab.css'

type Activity = { report: ReportActivity }
const summaries = [
  { id:'shared', label:'Shared office', network:18, account:1, explanation:'Many people share this network. A narrow account decision avoids blocking the entire office in this fixture.' },
  { id:'account', label:'One account, several sources', network:2, account:8, explanation:'The account total sees a concentration distributed across sources.' },
  { id:'ordinary', label:'Quiet interval', network:2, account:1, explanation:'Neither budget is reached.' },
] as const
const modes = [{ id:'network', label:'Network only' }, { id:'account', label:'Account only' }, { id:'combined', label:'Both budgets' }] as const

export function LoginBudgets({ report }: Activity) {
  const [summary, setSummary] = useState<(typeof summaries)[number]['id']>('shared')
  const [mode, setMode] = useState<(typeof modes)[number]['id']>('network')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const row = summaries.find(item => item.id === summary)!
  const networkLimited = mode !== 'account' && row.network >= 18
  const accountLimited = mode !== 'network' && row.account >= 8
  const limited = networkLimited || accountLimited
  function change() { setChecked(false); report() }
  return <div className="mx-canvas browser-boundary-lab abuse-lab" data-work="abuse-budgets">
    <LabHeading label="Budget comparison" title="Which quota explains the next admission decision?">
      Compare both individual budgets on the shared-network and account-concentration summaries. Then evaluate the quiet interval with both budgets. Values are aggregate fixtures for one time window.
    </LabHeading>
    <Switcher label="Telemetry summary" options={summaries} value={summary} onChange={next=>{setSummary(next);change()}}/>
    <Switcher label="Active budgets" options={modes} value={mode} onChange={next=>{setMode(next);change()}}/>
    <div className="abuse-meters" aria-label="Fixed-window counters">
      {[{ name:'Trusted source attempts', value:row.network, cap:18 }, { name:'Account attempts', value:row.account, cap:8 }].map(counter=>
        <div key={counter.name}><label>{counter.name}<meter min={0} max={counter.cap} value={counter.value}/></label><strong>{counter.value} / {counter.cap}</strong></div>)}
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,summary+':'+mode])]
      setSeen(next);setChecked(true);report(['shared:network','shared:account','account:network','account:account','ordinary:combined'].every(item=>next.includes(item)))
    }}>Evaluate admission</button>
    {checked && <Feedback title={networkLimited ? 'Source budget reached' : accountLimited ? 'Account budget reached' : 'Request can continue to authentication'} tone={limited ? 'pending' : 'trusted'}>
      {row.explanation} Admission applies before the password decision. Passing this check establishes no identity.
    </Feedback>}
  </div>
}

const failures=[{id:'2',label:'2 consecutive failures'},{id:'3',label:'3 consecutive failures'},{id:'4',label:'4 consecutive failures'}] as const
const seconds=[{id:'0',label:'Time 0'},{id:'7',label:'Time 7 s'},{id:'8',label:'Time 8 s'}] as const
export function LockoutClock({ report }: Activity) {
  const [count,setCount]=useState<(typeof failures)[number]['id']>('2')
  const [time,setTime]=useState<(typeof seconds)[number]['id']>('0')
  const [result,setResult]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const wait=Number(count)<3?0:Math.min(8,4*2**(Number(count)-3))
  const remaining=Math.max(0,wait-Number(time))
  function change(){setResult(false);report()}
  return <div className="mx-canvas browser-boundary-lab abuse-lab" data-work="abuse-clock">
    <LabHeading label="Recovery clock" title="Recover at the exact end of a temporary hold">
      At time zero compare two, three and four failures, then test the four-failure case at second seven and second eight. This example caps its backoff at eight seconds.
    </LabHeading>
    <Switcher label="Failure count" options={failures} value={count} onChange={next=>{setCount(next);change()}}/>
    <Switcher label="Elapsed since hold begins" options={seconds} value={time} onChange={next=>{setTime(next);change()}}/>
    <TechnicalPath label="Temporary backoff window" nodes={[
      {id:'policy',label:'Policy',value:wait===0?'Below hold threshold':`${wait} seconds of backoff`,icon:ShieldCheck,tone:'identity'},
      {id:'clock',label:'Clock',value:`${time} seconds elapsed`,icon:Clock3,tone:'identity',boundary:true},
      {id:'decision',label:'Decision',value:!result?'Awaiting test':remaining>0?`${remaining} s left`:'Eligible for a new check',icon:Fingerprint,tone:!result?'quiet':remaining?'pending':'trusted'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,count+':'+time])]
      setSeen(next);setResult(true);report(['2:0','3:0','4:0','4:7','4:8'].every(value=>next.includes(value)))
    }}>Evaluate temporary hold</button>
    {result&&<Feedback title={remaining?'Temporary hold still active':'Temporary hold is clear'} tone={remaining?'pending':'trusted'}>
      {remaining?'Do not extend the timer merely because another denied request arrived.':'The time window no longer blocks this account. Normal verification still applies.'}
    </Feedback>}
  </div>
}

const clients=[{id:'standard',label:'Supported client'},{id:'assist',label:'Challenge unavailable'}] as const
const friction=[{id:'verify',label:'Use approved challenge'},{id:'alternative',label:'Use accessible alternative'},{id:'deny',label:'Block the entire flow'}] as const
export function ChallengeReview({ report }: Activity) {
  const [client,setClient]=useState<'standard'|'assist'>('standard')
  const [choice,setChoice]=useState<(typeof friction)[number]['id']>()
  const [seen,setSeen]=useState<string[]>([])
  const accepted=client==='standard'?choice==='verify':choice==='alternative'
  return <div className="mx-canvas browser-boundary-lab abuse-lab" data-work="abuse-challenge">
    <LabHeading label="Step-up review" title="Keep a protected path available when a challenge cannot run">
      Compare clients that can and cannot complete the extra check. Validate one supported path and one approved accessible alternative. The underlying throttles remain active.
    </LabHeading>
    <Switcher label="Client capability" options={clients} value={client} onChange={next=>{setClient(next);setChoice(undefined);report()}}/>
    <div className="lifetime-actions">{friction.map(item=><button type="button" className="secondary-button" key={item.id} onClick={()=>{
      const correct=client==='standard'?item.id==='verify':item.id==='alternative'
      const next=correct?[...new Set([...seen,client])]:seen
      setSeen(next);setChoice(item.id);report(correct&&next.length===clients.length)
    }}>{item.label}</button>)}</div>
    {choice&&<Feedback title={accepted?'Protected path available':'Review the selected path'} tone={accepted?'trusted':'pending'}>
      {accepted?'A successful step-up permits the next check. It supplies no proof that the password is correct.':client==='assist'?'An unavailable challenge needs an approved alternative or a defined recovery channel.':'The selected flow does not meet the stated rollout policy for this client.'}
    </Feedback>}
  </div>
}

const incidents=[
  {id:'office',label:'Office burst',evidence:'One shared source · broad employee access · normal success ratio',resolution:'observe'},
  {id:'abuse',label:'Multi-account anomaly',evidence:'Unusual failures across multiple accounts and sources · unexpected successes flagged',resolution:'investigate'},
  {id:'unknown',label:'Incomplete counters',evidence:'Partial event collection · no reliable success ratio',resolution:'repair'},
] as const
const actions=[{id:'observe',label:'Observe service health'},{id:'investigate',label:'Escalate for account protection'},{id:'repair',label:'Repair missing evidence'}] as const
export function LoginTelemetry({ report }: Activity) {
  const [caseId,setCaseId]=useState<(typeof incidents)[number]['id']>('office')
  const [result,setResult]=useState<boolean>()
  const [seen,setSeen]=useState<string[]>([])
  const item=incidents.find(incident=>incident.id===caseId)!
  return <div className="mx-canvas browser-boundary-lab abuse-lab" data-work="abuse-telemetry">
    <LabHeading label="Operations inbox" title="Separate a service burst from a protection incident">
      Inspect the summaries and assign each one an operational response. These aggregates support triage without establishing an attacker’s identity.
    </LabHeading>
    <Switcher label="Login telemetry case" options={incidents} value={caseId} onChange={next=>{setCaseId(next);setResult(undefined);report()}}/>
    <p className="abuse-evidence">{item.evidence}</p>
    <div className="lifetime-actions">{actions.map(action=><button className="secondary-button" type="button" key={action.id} onClick={()=>{
      const correct=action.id===item.resolution
      const next=correct?[...new Set([...seen,caseId])]:seen
      setSeen(next);setResult(correct);report(correct&&next.length===incidents.length)
    }}>{action.label}</button>)}</div>
    {result!==undefined&&<Feedback title={result?'Triage decision recorded':'Review the evidence'} tone={result?'trusted':'pending'}>
      {caseId==='office'?'A shared source and normal outcome ratio support observation before any broad restriction.':caseId==='abuse'?'A broad anomaly with suspicious successes warrants incident review and protective follow-up. The pattern is evidence, not attribution.':'Restore telemetry before interpreting an absent or incomplete outcome ratio.'}
    </Feedback>}
  </div>
}

const releaseGates=[
  {id:'budget',label:'Share atomic admission budgets across replicas'},
  {id:'recovery',label:'Keep the temporary hold bounded'},
  {id:'response',label:'Emit a generic 429 with an applicable Retry-After'},
] as const
export function AbuseRelease({ report }: Activity) {
  const [enabled,setEnabled]=useState<string[]>([])
  const [tested,setTested]=useState(false)
  const passed=enabled.length===releaseGates.length
  return <div className="mx-canvas browser-boundary-lab abuse-lab" data-work="abuse-final">
    <LabHeading label="Admission release" title="Protect the service while keeping recovery predictable">
      Integrate the shared budget, time-bounded recovery, and public response contract. Run the synthetic checks before release.
    </LabHeading>
    <div className="boundary-controls">{releaseGates.map(item=><label key={item.id}><input type="checkbox" checked={enabled.includes(item.id)} onChange={event=>{
      setEnabled(event.target.checked?[...enabled,item.id]:enabled.filter(id=>id!==item.id));setTested(false);report()
    }}/>{item.label}</label>)}</div>
    <TechnicalPath label="Admission policy release gates" nodes={releaseGates.map((item,index)=>({
      id:item.id,label:['Admission','Recovery','Wire response'][index],value:enabled.includes(item.id)?'Configured':'Still required',
      icon:[Network,Clock3,ShieldCheck][index],tone:enabled.includes(item.id)?'trusted':'pending',
    }))}/>
    <button type="button" className="primary-button" onClick={()=>{setTested(true);report(passed)}}>Verify admission release</button>
    {tested&&<Feedback title={passed?'Admission release verified':'Admission policy incomplete'} tone={passed?'trusted':'rejected'}>
      {passed?'Every replica follows the same budget, recovery has a fixed deadline, and a limited request receives a generic, non-cacheable response.':'Check the highlighted stages. A locally correct counter alone does not establish a distributed policy.'}
    </Feedback>}
  </div>
}
