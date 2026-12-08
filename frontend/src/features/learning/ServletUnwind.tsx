import { useState } from 'react'
import { ArrowDown, ArrowUp, MoveDown, MoveUp } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './servlet-unwind.css'

type Mission = { report: ReportActivity }
const rows = ['Container observation', 'DelegatingFilterProxy', 'FilterChainProxy', 'Selected security filter', 'DispatcherServlet'] as const
const securityFrame = rows.indexOf('Selected security filter')
const mvcFrame = rows.indexOf('DispatcherServlet')
function sequence(shortCircuit:boolean) {
  const entered = Array.from({length:shortCircuit?mvcFrame:rows.length},(_,row)=>({row,phase:'entry'}))
  const returned = [...entered].reverse().map(({row},index)=>({row,phase:shortCircuit&&index===0?'stop':'return'}))
  return [...entered,...returned]
}

export function FilterUnwind({report}:Mission) {
  const [blocked,setBlocked]=useState(false)
  const [cursor,move]=useState(-1)
  const [observed,mark]=useState<boolean[]>([])
  const events=sequence(blocked)
  const seen=events.slice(0,cursor+1)
  const active=events[cursor]
  function advance(){
    if(cursor===events.length-1){move(-1);return}
    const next=cursor+1
    move(next)
    const paths=next===events.length-1?[...new Set([...observed,blocked])]:observed
    mark(paths)
    report(paths.length===2)
  }
  return <div className="servlet-unwind" data-unwind="stack">
    <header><p>Servlet call stack · {blocked?'Security short circuit':'Delegates to MVC'}</p><h3>Watch the response unwind.</h3>
      <p>Advance the request through the nested calls. Compare a normal handler return with a response produced before the servlet is called.</p></header>
    <div className="su-actions" role="group" aria-label="Downstream behavior">
      <button type="button" aria-pressed={!blocked} onClick={()=>{setBlocked(false);move(-1)}}>Delegate to MVC</button>
      <button type="button" aria-pressed={blocked} onClick={()=>{setBlocked(true);move(-1)}}>Stop at security</button>
    </div>
    <table className="su-stack"><caption className="sr-only">Entry and return order by frame</caption>
      <thead><tr><th scope="col">Frame</th><th scope="col"><ArrowDown size={15} aria-hidden="true"/> Entry</th><th scope="col"><ArrowUp size={15} aria-hidden="true"/> Return</th></tr></thead>
      <tbody>{rows.map((label,index)=>{
        const entry=seen.findIndex(event=>event.row===index&&event.phase==='entry')
        const back=seen.findIndex(event=>event.row===index&&event.phase==='return')
        const stopped=index===securityFrame&&seen.some(event=>event.phase==='stop')
        const skipped=blocked&&index===mvcFrame&&seen.some(event=>event.phase==='stop')
        return <tr key={label} data-current={active?.row===index}><th scope="row">{label}</th>
          <td>{entry>=0?`#${entry+1} Entered`:skipped?'Skipped':'Waiting'}</td>
          <td>{back>=0?`#${back+1} Returned`:stopped?'Wrote response':skipped?'No call':entry>=0?'Open':'—'}</td></tr>
      })}</tbody>
    </table>
    <button type="button" onClick={advance}>{cursor===events.length-1?'Replay this stack':'Step stack'}</button>
    <p className="su-feedback" role="status">{active?active.phase==='stop'?'Security wrote the response. DispatcherServlet was skipped.':`${rows[active.row]} · ${active.phase}.`:'Begin at the outer container observer.'} <strong>{observed.length} of 2 returns observed.</strong></p>
  </div>
}

type Order = 'export' | 'broad'
type Path = '/exports/march' | '/health'
type Slot = 'before' | 'after'
export function resolveObservation(route:Path,first:Order,broadEnabled:boolean,slot:Slot){
  if(first==='broad'&&broadEnabled)return {chain:'Broad',marker:'Observer absent'}
  if(route==='/exports/march')return {chain:'Exports',marker:slot==='after'?'Marker present':'Marker not yet available'}
  return broadEnabled?{chain:'Broad',marker:'Observer absent'}:{chain:'None',marker:'Container continues to MVC'}
}

export function ObserverPlacement({report}:Mission) {
  const [first,order]=useState<Order>('broad')
  const [slot,place]=useState<Slot>('before')
  const [broad,enable]=useState(true)
  const [receipt,show]=useState<ReturnType<typeof resolveObservation>>()
  const [sawShadow,shadow]=useState(false)
  const [sawEarly,early]=useState(false)
  const [sawFixed,fixed]=useState(false)
  const [sawUnmatched,unmatched]=useState(false)
  function probe(route:Path){
    const result=resolveObservation(route,first,broad,slot)
    const shadowed=sawShadow||route==='/exports/march'&&result.chain==='Broad'
    const tooEarly=sawEarly||result.marker==='Marker not yet available'
    const repaired=sawFixed||result.marker==='Marker present'
    const noMatch=sawUnmatched||result.chain==='None'
    show(result);shadow(shadowed);early(tooEarly);fixed(repaired);unmatched(noMatch)
    report(shadowed&&tooEarly&&repaired&&noMatch)
  }
  return <div className="servlet-unwind" data-unwind="observer">
    <header><p>Filter registration · trace marker</p><h3>Find the marker before changing its filter.</h3>
      <p>Probe the overlapping route. Put the specific chain first, then place the observer after its producer. Finally, disable the broad chain in this fixture and inspect an unmatched request.</p></header>
    <div className="su-placement">
      <section aria-label="Chain order"><h4>Chain order</h4><ol>
        {(first==='broad'?['Broad chain · any request','Exports chain · /exports/**']:['Exports chain · /exports/**','Broad chain · any request']).map(label=>
          <li key={label}>{label}{label.startsWith('Broad')&&!broad?' · disabled':''}</li>)}
      </ol><button type="button" onClick={()=>{order(first==='broad'?'export':'broad');show(undefined);report()}}>
        <MoveUp size={17} aria-hidden="true"/>{first==='broad'?'Move Exports first':'Move Broad first'}</button>
      <button type="button" onClick={()=>{enable(!broad);show(undefined);report()}}>{broad?'Disable Broad fixture':'Enable Broad fixture'}</button></section>
      <section aria-label="Exports filter order"><h4>Inside Exports</h4><ol>
        {(slot==='before'?['Trace observer','Marker producer']:['Marker producer','Trace observer']).map(label=><li key={label}>{label}</li>)}
      </ol><button type="button" onClick={()=>{place(slot==='before'?'after':'before');show(undefined);report()}}>
        <MoveDown size={17} aria-hidden="true"/>{slot==='before'?'Move observer after producer':'Move observer before producer'}</button></section>
    </div>
    <div className="su-actions" role="group" aria-label="Trace a request">
      {(['/exports/march','/health'] as const).map(route=><button type="button" onClick={()=>probe(route)} key={route}>Probe {route}</button>)}
    </div>
    <p className="su-feedback" role="status">{receipt?`Selected chain: ${receipt.chain}. ${receipt.marker}.`:'Probe a route to see the selected chain and observer state.'} <strong>{[sawShadow,sawEarly,sawFixed,sawUnmatched].filter(Boolean).length} of 4 observations.</strong></p>
  </div>
}
