import { useState } from 'react'
import { Factory, GitMerge } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './authority-foundry.css'

type Props = {report: ReportActivity}

export function AuthorityFoundry({report}: Props) {
  const [hierarchy,setHierarchy]=useState(false)
  const [capability,setCapability]=useState(false)
  const [roleRule,setRoleRule]=useState(true)
  const [seen,setSeen]=useState<string[]>([])
  const need=roleRule?'ROLE_REVIEWER':'review:write'
  const allowed=roleRule?hierarchy:capability
  function observe(edge: boolean, grant: boolean, role: boolean) {
    const next=[...new Set([...seen,`${edge}:${grant}:${role}`])]
    setSeen(next)
    report(['false:false:true','true:false:true','true:false:false','true:true:false'].every(item=>next.includes(item)))
  }
  return <section className="ac af-forge" aria-label="Authority foundry">
    <header><Factory aria-hidden="true"/><div><h3>What does the rule actually receive?</h3><p>Inspect the role decision, connect the explicit hierarchy, then test a capability separately.</p></div></header>
    <div className="af-layers">
      <div className="af-layer"><small>01 · Direct Authentication authorities</small><div className="af-pieces"><code>ROLE_LEAD</code>
        <button type="button" aria-pressed={capability} onClick={()=>{setCapability(!capability);observe(hierarchy,!capability,roleRule)}}>
          {capability?'Remove review:write':'Assign review:write'}</button></div></div>
      <div className="af-layer"><small>02 · Effective role expansion</small><div className="af-pieces">
        <button type="button" aria-pressed={hierarchy} onClick={()=>{setHierarchy(!hierarchy);observe(!hierarchy,capability,roleRule)}}>
          {hierarchy?'Disconnect lead → reviewer':'Connect lead → reviewer'}</button>
        <code>{hierarchy?'ROLE_REVIEWER derived':'No derived role'}</code></div></div>
      <div className="af-layer" data-allowed={seen.length>0?allowed:undefined}><small>03 · Exact check</small><div className="af-pieces">
        <button type="button" aria-pressed={roleRule} onClick={()=>{setRoleRule(!roleRule);observe(hierarchy,capability,!roleRule)}}>
          {roleRule?'Use exact capability check':'Use role check'}</button>
        <code>{roleRule?'hasRole("REVIEWER")':'hasAuthority("review:write")'}</code>
        <button type="button" onClick={()=>observe(hierarchy,capability,roleRule)}>Inspect decision</button>
      </div></div>
    </div>
    <p role="status">{seen.length===0?'The fixed identity starts with only ROLE_LEAD.':`${allowed?'Permit':'Deny'} · requires ${need}. The declared hierarchy can add an effective role, while the write capability remains independent here.`}</p>
    <small>The fixture uses Spring’s default ROLE_ convention for its role check and a hierarchy explicitly connected to the decision manager.</small>
  </section>
}

const sources=['JWT converter','Database mapper'] as const
const candidates=[
  {title:'Verified reviewer token',source:0,entitled:true},
  {title:'Stored reviewer account',source:1,entitled:true},
  {title:'Verified read-only token',source:0,entitled:false},
  {title:'Stored read-only account',source:1,entitled:false},
] as const

export function AuthorityProjectionReview({report}: Props) {
  const [normalized,setNormalized]=useState([false,false])
  const [active,setActive]=useState<number>()
  const [initial,setInitial]=useState(false)
  const [observations,setObservations]=useState<number[]>([])
  const emitted=(index: number)=>{
    const source=candidates[index]
    return source.entitled?(normalized[source.source]?'review:write':source.source===0?'SCOPE_review:write':'REVIEW_WRITE'):'review:read'
  }
  function tryFixture(index: number){
    const fixture=candidates[index]
    const allowed=emitted(index)==='review:write'
    if(fixture.entitled&&!allowed)setInitial(true)
    const next=normalized.every(Boolean)?[...new Set([...observations,index])]:[]
    setActive(index);setObservations(next);report(initial&&next.length===4)
  }
  return <section className="ac af-projection" aria-label="Authority producer reconciliation">
    <header><GitMerge aria-hidden="true"/><div><h3>Two producers. One permission vocabulary.</h3><p>Compare a known rejected eligible caller, then align both sources without granting write to read-only accounts.</p></div></header>
    <div className="af-junction">
      {sources.map((source,i)=><button type="button" key={source} aria-pressed={normalized[i]} onClick={()=>{
        setNormalized(normalized.map((value,index)=>index===i?!value:value));setActive(undefined);setObservations([]);report()
      }}><small>{source}</small><strong>{normalized[i]?'Canonical grant':'Legacy grant'}</strong></button>)}
      <div className="af-guard"><small>Unchanged Java guard</small><code>hasAuthority("review:write")</code></div>
    </div>
    <ol className="af-trials">{candidates.map((item,i)=><li key={item.title}><button type="button" aria-pressed={active===i}
      onClick={()=>tryFixture(i)}>{item.title}</button><code>{emitted(i)}</code><span>{observations.includes(i)?'Verified':item.entitled?'Expect permit':'Expect deny'}</span></li>)}</ol>
    <p role="status">{active===undefined?'Select an identity fixture to check the exact emitted authority.':
      `${candidates[active].title} · ${emitted(active)==='review:write'?'permit':'deny'} · ${observations.length} / 4 cases verified.`}</p>
    <small>The mappings use approved entitlements from a trusted identity source. The source labels illustrate this application’s contract.</small>
  </section>
}
