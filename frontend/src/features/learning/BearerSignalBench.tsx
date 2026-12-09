import { useState } from 'react'
import { ArrowRight, ScanLine, Workflow } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './token-laboratory.css'
import './bearer-signal-bench.css'

type Props={report:ReportActivity}
const carriers=[
  {name:'Bearer value',line:'Authorization: Bearer [fixture]',next:'Credential candidate',status:'Candidate handed to the provider. No principal exists.'},
  {name:'Absent header',line:'No Authorization header',next:'No bearer evidence',status:'Resolver returned no candidate. The protected request still needs authentication.'},
  {name:'Basic header',line:'Authorization: Basic [fixture]',next:'Other scheme',status:'The Bearer-only mechanism has no candidate for this scheme.'},
  {name:'Empty bearer',line:'Authorization: Bearer',next:'Malformed carrier',status:'The resolver rejects the malformed presentation before verification.'},
] as const
export function HeaderSignalScope({report}:Props) {
  const [sample,setSample]=useState(0)
  const [recorded,setRecorded]=useState(false)
  const [observations,setObservations]=useState<number[]>([])
  const wire=carriers[sample]
  return <section className="ti bs-carrier" aria-label="HTTP bearer carrier scope">
    <header><ScanLine aria-hidden="true"/><div><h3>Find the evidence inside the request.</h3><p>Send each local envelope through the configured header resolver.</p></div></header>
    <div className="ti-controls" role="group" aria-label="Request envelope">
      {carriers.map((item,index)=><button type="button" key={item.name} aria-pressed={sample===index}
        onClick={()=>{setSample(index);setRecorded(false);report()}}>{item.name}</button>)}
    </div>
    <div className="bs-route" data-routed={recorded}>
      <div className="bs-http"><span>REQUEST</span><code>GET /tickets/17 HTTP/1.1</code><code>{wire.line}</code></div>
      <ArrowRight aria-hidden="true"/>
      <div className="bs-resolver"><span>RESOLVER EXIT</span><strong>{recorded?wire.next:'Awaiting envelope'}</strong>
        <small>{recorded&&sample===0?'Continue to verification':'No authenticated identity here'}</small></div>
    </div>
    <div className="ti-controls"><button type="button" onClick={()=>{
      const next=[...new Set([...observations,sample])]
      setRecorded(true);setObservations(next);report(next.length===4)
    }}>Send through resolver</button><span>{observations.length} / 4 outcomes recorded</span></div>
    <p role="status">{recorded?wire.status:'This bench models one configured Authorization header and one protected route.'}</p>
  </section>
}

export function RequestContextRehearsal({report}:Props) {
  const [clean,setClean]=useState(false)
  const [fault,setFault]=useState(false)
  const [stage,setStage]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const remaining=stage===1 || stage>=2 && !clean
  const stepNames=['Run verified request','Return from handler','Inspect next entry','Replay both requests']
  function step(){
    if(stage===3){setStage(0);return}
    const next=stage+1
    setStage(next)
    if(next!==3){report();return}
    const id=!clean?'retained':fault?'fixed-exception':'fixed-return'
    const outcomes=[...new Set([...seen,id])]
    setSeen(outcomes)
    report(outcomes.length===3)
  }
  return <section className="ti bs-reuse" aria-label="Two requests on one worker">
    <header><Workflow aria-hidden="true"/><div><h3>Follow the holder past the response.</h3><p>Reproduce retained identity in this faulty holder fixture. Repair cleanup and check both handler exits.</p></div></header>
    <div className="ti-controls">
      <button type="button" aria-pressed={fault} onClick={()=>{setFault(!fault);setStage(0);report()}}>{fault?'Handler throws':'Handler returns normally'}</button>
      <button type="button" aria-pressed={clean} onClick={()=>{setClean(!clean);setStage(0);report()}}>{clean?'Cleanup in finally':'Cleanup missing'}</button>
    </div>
    <div className="bs-worker">
      <span>Worker fixture</span>
      <ol>
        <li data-live={stage===1}><strong>Request 1</strong><code>{stage>=1?'verified acct-42':'no context yet'}</code></li>
        <li data-live={stage===2}><strong>{fault?'Handler throws':'Handler returns'}</strong><code>{stage>=2?clean?'holder cleared':'context remains':'await exit'}</code></li>
        <li data-live={stage===3}><strong>Request 2 entry</strong><code>{stage===3?remaining?'stale holder detected':'holder empty':'no new credential supplied'}</code></li>
      </ol>
    </div>
    <div className="ti-controls"><button type="button" onClick={step}>{stepNames[stage]}</button></div>
    <p role="status">{stage===3?remaining?'The diagnostic probe sees leftover identity. This is a fixture defect.':
      'The new request starts with an empty holder. Its own evidence determines authentication.':
      'The normal security chain manages cleanup. Here the isolated holder owner must do it explicitly.'}</p>
  </section>
}
