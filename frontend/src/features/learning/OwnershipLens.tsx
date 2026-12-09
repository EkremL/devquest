import { useState } from 'react'
import { Fingerprint, Layers3, ShieldCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './ownership-lens.css'

type Props = {report: ReportActivity}
const tasks=[
  {id:'N-16',title:'North intake',owner:'ada-12',state:'Queued'},
  {id:'N-27',title:'North audit',owner:'ivo-31',state:'Queued'},
] as const
const operations=['Read','Update','Delete'] as const
type Operation=typeof operations[number]

export function OwnershipLens({report}: Props) {
  const [selected,setSelected]=useState(0)
  const [alternate,setAlternate]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const task=tasks[selected]
  const owner=task.owner==='ada-12'
  function inspect(index:number, note:boolean) {
    const next=[...new Set([...seen,`${index}:${note}`])]
    setSeen(next);report(['0:false','1:false','1:true'].every(value=>next.includes(value)))
  }
  return <section className="ac ol-lens" aria-label="Ownership evidence lens">
    <header><Fingerprint aria-hidden="true"/><div><h3>Look through the record to its stored owner.</h3><p>Compare two records with the same verified caller. Change the untrusted request note and compare again.</p></div></header>
    <div className="ol-records" role="group" aria-label="Stored work record">{tasks.map((row,i)=><button type="button" key={row.id}
      aria-pressed={selected===i} onClick={()=>{setSelected(i);inspect(i,alternate)}}><small>{row.id}</small><strong>{row.title}</strong></button>)}</div>
    <div className="ol-glass" data-matches={owner}>
      <div><small>Verified caller</small><code>ada-12</code></div>
      <div className="ol-compare"><Fingerprint aria-hidden="true"/><strong>{owner?'IDs match':'IDs differ'}</strong></div>
      <div><small>Stored owner · {task.id}</small><code>{task.owner}</code></div>
    </div>
    <div className="ac-controls"><button type="button" aria-pressed={alternate} onClick={()=>{setAlternate(!alternate);inspect(selected,!alternate)}}>
      {alternate?'Clear untrusted ownership note':'Show alternate client note'}</button>{alternate&&<code>request note owner = ada-12 · ignored</code>}</div>
    <p role="status">{task.id} · {owner?'ownership confirmed':'ownership rejected'}. The stored owner stays {task.owner}.</p>
    <small>Fictional authorized read grant held constant. The authoritative comparison uses the established caller and stored owner.</small>
  </section>
}

export function OwnershipLedger({report}: Props) {
  const [selected,setSelected]=useState(0)
  const [admin,setAdmin]=useState(false)
  const [deleteGrant,setDeleteGrant]=useState(false)
  const [rows,setRows]=useState<string[]>(tasks.map(task=>task.state))
  const [outcome,setOutcome]=useState('')
  const [seen,setSeen]=useState<string[]>([])
  function attempt(op:Operation){
    const owner=!admin&&selected===0
    const permitted=rows[selected]!=='Removed'&&((op==='Read'&&(owner||admin))||(op==='Update'&&owner)||(op==='Delete'&&owner&&deleteGrant))
    const transition=op==='Delete'?'Removed':'Reviewed'
    const next=permitted&&op!=='Read'&&rows[selected]!==transition?rows.map((row,i)=>i===selected?transition:row):rows
    setRows(next)
    const evidence=`${admin?'auditor':'owner'}:${selected}:${op}${op==='Delete'&&deleteGrant?':granted':''}`
    const findings=[...new Set([...seen,evidence])]
    setSeen(findings)
    setOutcome(`${op} ${tasks[selected].id} · ${permitted?'permitted':'denied'} · ${rows===next?'stored rows unchanged':'only the selected record status changed'}.`)
    report(['owner:0:Update','owner:0:Delete','owner:1:Update','auditor:1:Read','auditor:1:Delete','owner:0:Delete:granted'].every(x=>findings.includes(x)))
  }
  return <section className="ac ol-ledger" aria-label="Before and after ownership ledger">
    <header><Layers3 aria-hidden="true"/><div><h3>Observe the record, including when nothing changes.</h3><p>Update an owned record, prove a neighboring update denied, and compare the explicitly read-only audit override.</p></div></header>
    <div className="ac-controls"><button type="button" aria-pressed={admin} onClick={()=>{setAdmin(!admin);setOutcome('');report()}}>
      {admin?'Use Ada’s owner rule':'Use read-only administrator override'}</button>
      <button type="button" aria-pressed={deleteGrant} onClick={()=>{setDeleteGrant(!deleteGrant);setOutcome('');report()}}>
      {deleteGrant?'Remove Ada’s own-delete grant':'Assign Ada an own-delete grant'}</button></div>
    <ol className="ol-snapshots">{tasks.map((t,i)=><li key={t.id} data-changed={rows[i]!==t.state}>
      <button type="button" aria-pressed={selected===i} onClick={()=>{setSelected(i);setOutcome('');report()}}>{t.id} · {t.title}</button>
      <span>{t.state}</span><strong>{rows[i]}</strong></li>)}</ol>
    <div className="ac-controls" role="group" aria-label="Allowed fixture operations">
      {operations.map(op=><button type="button" key={op} onClick={()=>attempt(op)}>{op}</button>)}</div>
    <p role="status">{outcome||'Start with owned updates and no delete permission. Verify the denied delete before enabling the independent own-delete grant.'}</p>
  </section>
}

export function OwnershipResponseReview({report}: Props) {
  const [conceal,setConceal]=useState(true)
  const [scoped,setScoped]=useState(true)
  const [outcome,setOutcome]=useState<string>()
  const [evidence,setEvidence]=useState<string[]>([])
  const probes=['Owned update','Out-of-scope update','Missing record update'] as const
  function run(index:number) {
    const code=index===0?200:index===2||conceal?404:403
    const writer=index===0?'1 scoped update':scoped?'0 affected rows':'0 committed changes'
    const seen=[...new Set([...evidence,`${conceal}:${scoped}:${index}`])]
    setEvidence(seen)
    setOutcome(`${probes[index]} · HTTP ${code} · ${writer}.`)
    report(['true:true:0','true:true:1','true:true:2','false:false:1'].every(item=>seen.includes(item)))
  }
  return <section className="ac ol-boundary" aria-label="Ownership enforcement comparison">
    <header><ShieldCheck aria-hidden="true"/><div><h3>A public response and a write outcome are separate.</h3><p>Prove both refused cases leave state untouched. Preserve the owned write and compare the other response policy.</p></div></header>
    <div className="ol-switches">
      <button type="button" aria-pressed={scoped} onClick={()=>{setScoped(!scoped);setOutcome(undefined);report()}}>
        <small>Enforcement boundary</small>{scoped?'Scoped query predicate':'Transactional service guard'}</button>
      <button type="button" aria-pressed={conceal} onClick={()=>{setConceal(!conceal);setOutcome(undefined);report()}}>
        <small>Public contract</small>{conceal?'Conceal refused records with 404':'Return 403 to a known caller'}</button>
    </div>
    <div className="ac-controls" role="group" aria-label="Update fixtures">{probes.map((item,index)=><button key={item} type="button" onClick={()=>run(index)}>{item}</button>)}</div>
    <p role="status">{outcome??'Both modeled paths keep the update conditional on the stored relationship.'}</p>
    <small>The transactional guard compares current state before the write. The example assumes it protects the mutation against a concurrent ownership change.</small>
  </section>
}
