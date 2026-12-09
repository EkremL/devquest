import { useState } from 'react'
import { ArrowRight, CircuitBoard, Replace } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './token-laboratory.css'
import './resource-server-bench.css'

type Props={report:ReportActivity}
const sockets=['Starter + JOSE','JWT chain selected','Trusted decoder'] as const
export function ResourceWireBoard({report}:Props) {
  const [wires,setWires]=useState([false,false,false])
  const [probed,setProbed]=useState(false)
  const [seen,setSeen]=useState<number[]>([])
  const firstGap=wires.indexOf(false)
  return <section className="ti rs-board" aria-label="Resource server circuit">
    <header><CircuitBoard aria-hidden="true"/><div><h3>Follow a request to the decoder.</h3><p>Close the sockets and test which boundary prevents JWT verification.</p></div></header>
    <div className="rs-bench">
      <span>Bearer request</span>
      <ol>{sockets.map((socket,index)=><li key={socket} data-state={probed&&firstGap!==-1&&firstGap<index?'skipped':wires[index]?'connected':'open'}>
        <ArrowRight aria-hidden="true"/>
        <button type="button" aria-pressed={wires[index]} onClick={()=>{
          setWires(wires.map((joined,i)=>i===index?!joined:joined));setProbed(false);report()
        }}><strong>{socket}</strong><small>{probed&&firstGap!==-1&&firstGap<index?'Not reached':wires[index]?'Connected':'Open socket'}</small></button>
      </li>)}</ol>
    </div>
    <div className="ti-controls"><button type="button" onClick={()=>{
      const next=[...new Set([...seen,firstGap])]
      setSeen(next);setProbed(true);report(next.length===4)
    }}>Trace the fixture request</button></div>
    <p role="status">{!probed?'Bind each component and compare the first open socket.':firstGap<0?
      'The configured bearer chain delivered the fixture to its trusted decoder.':firstGap===0?
        'The JWT resource server assembly is incomplete.':firstGap===1?
          'The first selected chain has no JWT bearer mechanism.':'No trusted decoder is available for this chain.'} {seen.length} / 4 boundaries recorded.</p>
    <small>The board models configuration reachability and assumes explicitly declared trust. It does not boot Spring Security in the browser.</small>
  </section>
}

export function ClaimsConverterGears({report}:Props) {
  const [custom,setCustom]=useState(false)
  const [match,setMatch]=useState(false)
  const [test,setTest]=useState<string>()
  const [evidence,setEvidence]=useState<string[]>([])
  const converted=custom?'PERM_ticket:read':'SCOPE_ticket:read'
  const requested=match?'PERM_ticket:read':'SCOPE_ticket:read'
  const allowed=converted===requested
  function compare(){
    const state=!custom&&allowed?'default':custom&&!allowed?'mismatch':custom&&allowed?'custom':''
    const next=[...new Set([...evidence,...(state?[state]:[])])]
    setTest(allowed?'Protected route reached':'403 · verified caller lacks the exact grant')
    setEvidence(next);report(next.length===3)
  }
  return <section className="ti rs-gears" aria-label="Claims converter and route authority">
    <header><Replace aria-hidden="true"/><div><h3>Change the converter without losing the grant.</h3><p>Compare the exact output authority against the route’s required value.</p></div></header>
    <div className="rs-tooth">
      <div><small>Verified claim object</small><code>scope: ticket:read</code><code>permissions: [ticket:read]</code></div>
      <div><small>Converter</small><button type="button" aria-pressed={custom} onClick={()=>{setCustom(!custom);setTest(undefined);report()}}>
        {custom?'permissions + PERM_':'scope + SCOPE_'}</button><code>{converted}</code></div>
      <div><small>Route rule</small><button type="button" aria-pressed={match} onClick={()=>{setMatch(!match);setTest(undefined);report()}}>
        {match?'Require PERM_ authority':'Require SCOPE_ authority'}</button><code>{requested}</code></div>
    </div>
    <div className="ti-controls"><button type="button" onClick={compare}>Evaluate this grant</button><span>{evidence.length} / 3 cases observed</span></div>
    <p role="status">{test??'The credential is already verified in this fixture. Conversion changes authority vocabulary, independently of token validity.'}</p>
  </section>
}
