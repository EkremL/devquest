import { useState } from 'react'
import { ArrowRight, Brackets, Split } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './method-cutaway.css'

type Props = {report: ReportActivity}
type Placement = 'before' | 'after'
const frame=['External invocation','Pre-authorization','Method body','Post-authorization','Return'] as const

export function InvocationCutaway({report}: Props) {
  const [enabled,setEnabled]=useState(true)
  const [placement,setPlacement]=useState<Placement>('before')
  const [allowed,setAllowed]=useState(false)
  const [cursor,setCursor]=useState(-1)
  const [bodyCalls,setBodyCalls]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const deniedAt=!enabled||allowed?-1:placement==='before'?1:3
  const end=cursor>=0&&(cursor===deniedAt||cursor===4)

  function step(){
    if(end){setCursor(-1);setBodyCalls(0);report();return}
    const next=cursor+1
    setCursor(next)
    if(next===2)setBodyCalls(1)
    if(next===deniedAt||next===4){
      const key=!enabled&&!allowed?'disabled':enabled&&placement==='before'&&!allowed?'before-deny':
        enabled&&placement==='after'&&!allowed?'after-deny':enabled&&placement==='before'?'before-allow':'extra'
      const results=[...new Set([...seen,key])]
      setSeen(results)
      report(['disabled','before-deny','after-deny','before-allow'].every(value=>results.includes(value)))
    }else report()
  }
  function configure(){setCursor(-1);setBodyCalls(0);report()}
  return <section className="ac mc-stage" aria-label="Method invocation cutaway">
    <header><Brackets aria-hidden="true"/><div><h3>Move the guard across the method body.</h3><p>Step a denied call before and after the body. Check an eligible caller and disabled method security.</p></div></header>
    <div className="ac-controls" role="group" aria-label="Method configuration">
      <button type="button" aria-pressed={enabled} onClick={()=>{setEnabled(!enabled);configure()}}>{enabled?'Method security enabled':'Method security disabled'}</button>
      <button type="button" aria-pressed={allowed} onClick={()=>{setAllowed(!allowed);configure()}}>{allowed?'Caller has required grant':'Caller lacks required grant'}</button>
    </div>
    <ol className="mc-frame" aria-label="Phases on the proxied call">
      {frame.map((name,index)=><li key={name} data-stage={cursor===index?'current':cursor>index?'reached':end?'stopped':'waiting'}>
        <small>0{index+1}</small>
        {index===1||index===3?<button type="button" aria-pressed={placement===(index===1?'before':'after')}
          onClick={()=>{setPlacement(index===1?'before':'after');configure()}}>{name}</button>:<strong>{name}</strong>}
        <span>{index===2?(bodyCalls?'1 invocation':'0 invocations'):cursor===index?'Current frame':cursor>index?'Reached':end?'Unreached':'Pending'}</span>
      </li>)}
    </ol>
    <div className="ac-controls"><button type="button" onClick={step}>{end?'Rewind invocation':cursor<0?'Enter proxied call':'Step to next phase'}</button><code>bodyCalls = {bodyCalls}</code></div>
    <p role="status">{cursor<0?'The fixed call begins outside the Spring proxy.':cursor===deniedAt?
      (placement==='before'?'Denied before target invocation.':'Denied after target invocation. The fixture’s side effect already occurred.'):
      cursor===4?'The fixture returned successfully.':`${frame[cursor]} reached.`}</p>
    <small>The timeline models one synchronous proxy. An after-invocation decision does not itself roll back side effects.</small>
  </section>
}

export function ProxyBoundaryChallenge({report}: Props) {
  const [workerProxy,setWorkerProxy]=useState(false)
  const [probe,setProbe]=useState<string>()
  const [checked,setChecked]=useState<string[]>([])
  const [diagnosed,setDiagnosed]=useState(false)
  const paths=['Controller · no grant','Worker · no grant','Controller · grant','Worker · grant'] as const
  function run(index:number) {
    const proxy=index%2===0||workerProxy
    const eligible=index>=2
    const allowed=!proxy||eligible
    setDiagnosed(diagnosed||index===1&&!workerProxy)
    setProbe(`${paths[index]} · ${proxy?'crosses proxy':'local self-invocation'} · ${allowed?'body invoked':'body withheld'}.`)
    const next=workerProxy?[...new Set([...checked,paths[index]])]:[]
    setChecked(next)
    report(diagnosed&&next.length===paths.length)
  }
  return <section className="ac mc-proxy" aria-label="Service proxy boundary challenge">
    <header><Split aria-hidden="true"/><div><h3>Route both callers through the guard.</h3><p>Inspect the local call, connect a separate proxied service, and prove the same policy on both paths.</p></div></header>
    <div className="mc-bridge">
      <div><b>Controller</b><code>reviewService.assign(…)</code></div>
      <ArrowRight aria-hidden="true"/>
      <div className="mc-owned"><b>Service proxy</b><code>@PreAuthorize</code><small>Owns the protected method entry</small></div>
      <div><b>Worker</b><button type="button" aria-pressed={workerProxy} onClick={()=>{setWorkerProxy(!workerProxy);setProbe(undefined);setChecked([]);report()}}>
        {workerProxy?'Invoke injected service proxy':'Invoke this.assign(…)'}</button></div>
      <ArrowRight aria-hidden="true" data-local={!workerProxy}/>
      <div className="mc-owned" data-local={!workerProxy}><b>{workerProxy?'Same proxy':'Target method body'}</b><small>{workerProxy?'Uses the same pre-authorization policy':'Local call inside the target object'}</small></div>
    </div>
    <div className="ac-controls" role="group" aria-label="Call controls">{paths.map((label,index)=><button type="button" key={label}
      aria-pressed={checked.includes(label)} onClick={()=>run(index)}>{label}</button>)}</div>
    <p role="status">{probe??'Run both channels with and without the required grant.'} {checked.length} / 4 repaired paths observed.</p>
  </section>
}
