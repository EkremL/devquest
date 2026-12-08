import { useState } from 'react'
import { ArrowDownRight, Braces, Clock3 } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-snapshot.css'

type Props={report:ReportActivity}
const cases = [
  {id:'active',label:'Active record',key:'iris@example.test',account:'A-071',locked:false},
  {id:'locked',label:'Locked record',key:'ren@example.test',account:'A-088',locked:true},
  {id:'missing',label:'Missing record',key:'absent@example.test',account:null,locked:false},
] as const
type Fixture=typeof cases[number]
type Field='identity'|'grants'|'status'
const fieldIds=['identity','grants','status'] as const

export function UserDetailsProjection({report}:Props) {
  const [position,choose]=useState(0)
  const [loaded,load]=useState(false)
  const [fields,project]=useState<Field[]>([])
  const [seen,observe]=useState<string[]>([])
  const row=cases[position]
  const includes=(field:Field)=>fields.includes(field)
  const options=[
    {id:'identity',source:row.key,target:'getUsername()',value:row.key,action:'Copy identity'},
    {id:'grants',source:'SUPPORT · ticket:read × 2',target:'getAuthorities()',value:'ROLE_SUPPORT · ticket:read',action:'Map and deduplicate grants'},
    {id:'status',source:'enabled: true · locked: '+row.locked,target:'isEnabled() / isAccountNonLocked()',value:'true / '+!row.locked,action:'Map account flags'},
  ] as const
  function verify(next:string[]) {
    const completed=[...new Set(next)]
    observe(completed)
    report(completed.length===cases.length)
  }
  function pin(field:Field) {
    const next=[...new Set([...fields,field])]
    project(next)
    verify(next.length===fieldIds.length?[...seen,row.id]:seen)
  }
  return <section className="account-snapshot" data-snapshot="projection">
    <header><Braces size={25} aria-hidden="true"/><div><p>Repository handoff / detached UserDetails</p>
      <h3>Build the object the provider reads.</h3><p>Read both stored accounts and map each one. Then look up a missing key. Nothing here verifies password proof.</p></div></header>
    <div className="sn-selector" role="group" aria-label="Repository fixtures">{cases.map((entry,index)=>
      <button key={entry.id} type="button" aria-pressed={index===position} onClick={()=>{choose(index);load(false);project([])}}>{entry.label}</button>)}</div>
    <div className="sn-lookup"><code>findByKey("{row.key}")</code>
      <button type="button" onClick={()=>{load(true);verify(row.account?seen:[...seen,row.id])}}>Read repository</button>
      {loaded&&<strong>{row.account?'Found '+row.account:'UsernameNotFoundException · no row'}</strong>}</div>
    {loaded&&row.account&&<div className="sn-values"><ol aria-label="Field projection">
      {options.map(item=><li key={item.id} data-copied={includes(item.id)}><div><code>{item.source}</code><button type="button" aria-pressed={includes(item.id)} onClick={()=>pin(item.id)}>{item.action}</button></div>
        <ArrowDownRight size={17} aria-hidden="true"/><div><small>{item.target}</small><code>{includes(item.id)?item.value:'Pending'}</code></div></li>)}
    </ol><p><strong>Provider-only field</strong> · encoded verifier is withheld in this display.</p></div>}
    <p className="sn-feedback" role="status">{loaded?row.account?
      'The projection is authentication input. The provider still owns the proof and eligibility decision.':'No UserDetails can be built for this lookup.': 'Read the active fixture to inspect its stored fields.'} {seen.length} of 3 lookup outcomes established.</p>
  </section>
}

type Placement = 'lazy'|'detached'
function inspectAtProvider(fixture:Fixture, placement:Placement) {
  if (fixture.id==='missing') return {internal:'UsernameNotFoundException',publicLabel:'login_failed',key:'missing'}
  if (placement==='lazy') return {internal:'Grant read failed after context close',publicLabel:'Operational failure',key:'lazy'}
  if (fixture.locked) return {internal:'LockedException',publicLabel:'login_failed',key:'locked'}
  return {internal:'Copied grants remain readable',publicLabel:'Verified in this fixture',key:'active'}
}

export function PersistenceWindow({report}:Props) {
  const [placement,move]=useState<Placement>('lazy')
  const [receipt,show]=useState<ReturnType<typeof inspectAtProvider>>()
  const [seen,mark]=useState<string[]>([])
  function probe(fixture:Fixture) {
    const result=inspectAtProvider(fixture,placement)
    const next=[...new Set([...seen,result.key])]
    mark(next)
    show(result)
    report(placement==='detached'&&next.length===4)
  }
  return <section className="account-snapshot sn-window" data-snapshot="window">
    <header><Clock3 size={25} aria-hidden="true"/><div><p>Persistence window / controlled harness</p>
      <h3>Which values cross the transaction boundary?</h3><p>Start with a retained lazy collection. Probe it after closure, then materialize scalar data inside the window and compare the three outcomes.</p></div></header>
    <div className="sn-boundary">
      <div><h4>Context open</h4><code>findByKey()</code>
        <button type="button" aria-pressed={placement==='detached'} onClick={()=>{move('detached');show(undefined);report()}}>{placement==='detached'?'Authority strings copied here':'Move grant materialization here'}</button></div>
      <div><h4>Context closed</h4><code>inspect(getAuthorities())</code>
        <button type="button" aria-pressed={placement==='lazy'} onClick={()=>{move('lazy');show(undefined);report()}}>{placement==='lazy'?'Lazy collection read here':'Retain lazy collection instead'}</button></div>
    </div>
    <div className="sn-selector" role="group" aria-label="Closed-context checks">
      {cases.map(fixture=><button type="button" key={fixture.id} onClick={()=>probe(fixture)}>Probe {fixture.label.toLowerCase()}</button>)}
    </div>
    <dl className="sn-outcomes"><div><dt>Restricted diagnostic</dt><dd>{receipt?.internal??'Pending'}</dd></div>
      <div><dt>Public outcome</dt><dd>{receipt?.publicLabel??'Pending'}</dd></div></dl>
    <p className="sn-feedback" role="status">{receipt?.key==='lazy'?'A retained lazy association needs its persistence context. Fetch and copy the needed values before closure.':receipt?
      'The harness inspects the copied data before the provider evaluates the fictional credential and account state.':'Compare the read across the context boundary.'} {seen.length} of 4 outcomes verified.</p>
  </section>
}
