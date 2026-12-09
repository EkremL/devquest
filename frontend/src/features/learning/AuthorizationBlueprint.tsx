import { useState } from 'react'
import { FileSearch, GitFork, Radio } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './authorization-blueprint.css'

type Props = {report: ReportActivity}
const channels=['HTTP intake','Queue worker'] as const
type Channel=typeof channels[number]
const decisions=[
  {channel:'HTTP intake',eligible:true,label:'HTTP · eligible'},
  {channel:'HTTP intake',eligible:false,label:'HTTP · outside scope'},
  {channel:'Queue worker',eligible:true,label:'Worker · eligible'},
  {channel:'Queue worker',eligible:false,label:'Worker · outside scope'},
] as const

export function EnforcementBlueprint({report}: Props) {
  const [bound,setBound]=useState(false)
  const [gateway,setGateway]=useState(true)
  const [chosen,setChosen]=useState<number>()
  const [foundGap,setFoundGap]=useState(false)
  const [saved,setSaved]=useState<number[]>([])
  const fixture=chosen===undefined?undefined:decisions[chosen]
  const blockedBy=fixture&&!fixture.eligible?(bound?'Shared domain policy':fixture.channel==='HTTP intake'&&gateway?'HTTP entrance':undefined):undefined
  function run(index:number){
    const item=decisions[index]
    const problem=!bound&&!item.eligible&&(item.channel==='Queue worker'||!gateway)
    const next=bound?[...new Set([...saved,index])]:[]
    setChosen(index);setFoundGap(foundGap||problem);setSaved(next);report(foundGap&&next.length===4)
  }
  return <section className="ac ap-map" aria-label="Authorization enforcement blueprint">
    <header><GitFork aria-hidden="true"/><div><h3>Find the guard every caller actually crosses.</h3><p>Probe the two entrances, then connect a shared rule immediately before the protected operation.</p></div></header>
    <div className="ap-path">
      <div className="ap-entry">
        <span data-path={fixture?.channel==='HTTP intake'}><Radio aria-hidden="true"/><strong>HTTP intake</strong><small>Web and gateway policy</small></span>
        <span data-path={fixture?.channel==='Queue worker'}><Radio aria-hidden="true"/><strong>Queue worker</strong><small>Internal entry</small></span>
      </div>
      <svg viewBox="0 0 120 110" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 25H25C65 25 57 55 95 55H120" data-path={fixture?.channel==='HTTP intake'}/>
        <path d="M0 85H25C65 85 57 55 95 55H120" data-path={fixture?.channel==='Queue worker'}/>
      </svg>
      <div className="ap-boundaries">
        <button type="button" aria-pressed={gateway} onClick={()=>{setGateway(!gateway);setChosen(undefined);report()}}>{gateway?'HTTP entrance gate attached':'Attach HTTP entrance gate'}</button>
        <button type="button" aria-pressed={bound} onClick={()=>{setBound(!bound);setChosen(undefined);setSaved([]);report()}}>{bound?'Shared domain guard connected':'Connect shared domain guard'}</button>
        <span data-blocked={Boolean(blockedBy)}><strong>Protected operation</strong><small>{!fixture?'Awaiting a probe':blockedBy?'Withheld before execution':fixture.eligible?'Eligible in this contract':'Missing a required boundary'}</small></span>
      </div>
    </div>
    <div className="ac-controls" role="group" aria-label="Rehearse a protected request">{decisions.map((item,index)=><button type="button" key={item.label}
      aria-pressed={chosen===index} onClick={()=>run(index)}>{item.label}</button>)}</div>
    <p role="status">{fixture?(blockedBy?`${blockedBy} withheld the operation.`:fixture.eligible?'Eligible caller reached the operation.':'This configuration leaves the operation without a matching scope guard in the model.'):'The same domain policy should apply even when an entry point does not traverse HTTP.'} {saved.length} / 4 shared-policy cases verified.</p>
  </section>
}

const evidence=['Actor reference','Operation and outcome','Policy revision','Short decision reason','Raw credential','Record payload'] as const

export function AuditReceiptBench({report}: Props) {
  const [channel,setChannel]=useState<Channel>('HTTP intake')
  const [fields,setFields]=useState([true,true,false,false,true,true])
  const [scope,setScope]=useState(false)
  const [show,setShow]=useState(false)
  const [audited,setAudited]=useState<string[]>([])
  const [observedUnsafe,setObservedUnsafe]=useState(false)
  const safe=fields.every((on,i)=>on===(i<4))
  function change(action:()=>void){action();setShow(false);report()}
  function verify(){
    setShow(true)
    if(!safe)setObservedUnsafe(true)
    const next=safe?[...new Set([...audited,`${channel}:${scope}`])]:[]
    setAudited(next);report(observedUnsafe&&next.length===4)
  }
  return <section className="ac ap-audit" aria-label="Authorization decision audit receipt">
    <header><FileSearch aria-hidden="true"/><div><h3>Keep the decision. Leave the payload behind.</h3><p>Remove sensitive fields and add the evidence that explains outcomes across both entrances.</p></div></header>
    <div className="ac-controls">
      <button type="button" onClick={()=>change(()=>setChannel(channel==='HTTP intake'?'Queue worker':'HTTP intake'))}>Source: {channel}</button>
      <button type="button" aria-pressed={scope} onClick={()=>change(()=>setScope(!scope))}>{scope?'Trusted scope matches':'Trusted scope does not match'}</button>
    </div>
    <div className="ap-tape">
      <div role="group" aria-label="Receipt projection">{evidence.map((text,index)=><button type="button" aria-pressed={fields[index]} key={text}
        onClick={()=>change(()=>{setFields(fields.map((on,i)=>i===index?!on:on));setAudited([])})}>{text}</button>)}</div>
      <dl aria-label="Projected audit receipt">
        {fields[0]&&<><dt>Actor</dt><dd>account-ref-36</dd></>}
        {fields[1]&&<><dt>Action</dt><dd>brief:review · {scope?'PERMITTED':'DENIED'}</dd></>}
        {fields[2]&&<><dt>Revision</dt><dd>policy-v2</dd></>}
        {fields[3]&&<><dt>Reason</dt><dd>{scope?'verified same workspace':'outside approved scope'}</dd></>}
        {fields[4]&&<><dt>Credential</dt><dd>[fixture credential · sensitive]</dd></>}
        {fields[5]&&<><dt>Payload</dt><dd>[fixture body · sensitive]</dd></>}
      </dl>
    </div>
    <div className="ac-controls"><button type="button" onClick={verify}>Validate this receipt</button><span>{audited.length} / 4 decision receipts verified</span></div>
    <p role="status">{show?safe?`${scope?'Allowed':'Denied'} by the domain policy. The restricted receipt is usable without sensitive values.`:
      'Receipt withheld. The candidate omits provenance or includes data outside the audit contract.':
      'The public response and the restricted audit record serve different audiences.'}</p>
  </section>
}
