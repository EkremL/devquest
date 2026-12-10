import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './integration-readiness-board.css'

type Props={report:ReportActivity}
const gates=['Runtime available','Mapped database endpoint','Expected schema migrated','Repository query'] as const
export function IntegrationReadinessBoard({report}:Props){
  const [stage,setStage]=useState(0)
  const [mapping,setMapping]=useState(false)
  const [schema,setSchema]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const [result,setResult]=useState<{ message:string, blocked:boolean }>()
  function advance(){
    const issue=stage===1&&!mapping?'endpoint':stage===2&&!schema?'schema':''
    const result=issue==='endpoint'?'Listener exists, but the Spring context points outside its assigned database.':
      issue==='schema'?'The isolated database answers. The required schema has not migrated.':
      stage===3?'The repository query returned the expected synthetic row.':gates[stage]+' verified.'
    const key=issue||(stage===3?'ready':'')
    setResult({message:result,blocked:Boolean(issue)})
    if(!issue)setStage(stage+1)
    const next=key?[...new Set([...seen,key])]:seen
    setSeen(next)
    report(['endpoint','schema','ready'].every(item=>next.includes(item)))
  }
  return <section className="engr integration-readiness" aria-label="Integration readiness gate evidence">
    <h3>Find the first dependency that is actually missing.</h3>
    <p>The container runtime is available in this model. The Spring context starts with a stale target and no migrated schema.</p>
    <div className="engr-controls">
      <button type="button" onClick={advance} disabled={stage===4}>Verify next readiness gate</button>
      <button type="button" aria-pressed={mapping} onClick={()=>{setMapping(!mapping);setStage(0);setResult(undefined);report()}}>Bind mapped endpoint</button>
      <button type="button" aria-pressed={schema} onClick={()=>{setSchema(!schema);setStage(Math.min(stage,2));setResult(undefined);report()}}>Select migrated fixture schema</button>
    </div>
    <ol className="integration-gates">{gates.map((label,index)=><li key={label}
      data-gate={index<stage?'verified':index>stage?'waiting':result?.blocked?'blocked':'next'}>
      <small>{index+1}</small><b>{label}</b><span>{index<stage?'Verified':index>stage?'Awaiting earlier evidence':result?.blocked?'Blocked here':'Next boundary'}</span></li>)}</ol>
    <p className="engr-result" role="status">{result?.message??'A process exists. Pair each later claim with its own observation.'} {seen.length}/3 boundaries explained.</p>
    <small>This simulation does not start Docker or connect to a database.</small>
  </section>
}
const journeys=[
  {name:'Registration',effect:'One committed account',counter:'No duplicate account'},
  {name:'Login',effect:'Trusted session established',counter:'Refused login establishes none'},
  {name:'Protected report',effect:'One authorized report',counter:'Unentitled write creates none'},
  {name:'Renewal',effect:'One committed successor',counter:'Refused renewal adds none'},
] as const
export function JourneyEvidenceBoard({report}:Props){
  const [chosen,setChosen]=useState(0)
  const [isolated,setIsolated]=useState(false)
  const [seen,setSeen]=useState<number[]>([])
  const [tested,setTested]=useState(false)
  const journey=journeys[chosen]
  function inspect(){
    setTested(true)
    const next=isolated?[...new Set([...seen,chosen])]:seen
    setSeen(next)
    report(next.length===journeys.length)
  }
  return <section className="engr integration-journey" aria-label="Integration outcomes and stored counterparts">
    <h3>Attach a stored observation to every public outcome.</h3>
    <p>Enable the per-suite database boundary. Compare ordinary and refused journeys without sharing account state.</p>
    <div className="engr-controls">{journeys.map(({name},index)=><button key={name} type="button" aria-pressed={chosen===index} onClick={()=>{
      setChosen(index);setTested(false);report()
    }}>{name}</button>)}</div>
    <div className="integration-outcomes"><div><small>Expected permitted evidence</small><strong>{tested&&isolated?journey.effect:'Awaiting isolated observation'}</strong></div>
      <div><small>Expected refusal evidence</small><strong>{tested&&isolated?journey.counter:'Awaiting isolated observation'}</strong></div></div>
    <div className="engr-controls"><button type="button" aria-pressed={isolated} onClick={()=>{setIsolated(!isolated);setSeen([]);setTested(false);report()}}>Use a dedicated fixture database</button>
      <button type="button" onClick={inspect}>Inspect paired integration results</button></div>
    <p className="engr-result" role="status">{tested&&!isolated?'Evidence withheld. This run could modify state outside the suite.':
      seen.length+'/4 independent integration journeys verified.'}</p>
  </section>
}
