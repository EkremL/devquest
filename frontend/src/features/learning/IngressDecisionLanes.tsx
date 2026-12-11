import { useState } from 'react'
import { ArrowDown, Globe2, Network, ShieldCheck } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './ingress-decision-lanes.css'

type Props={report:ReportActivity}
const paths=[
  {name:'Report owner',edge:'Route and caller verified',resource:'Current ownership verified',result:'Resource allowed'},
  {name:'Peer with report scope',edge:'Route and caller verified',resource:'Current ownership differs',result:'Resource refused'},
  {name:'No authenticated caller',edge:'Authentication required',resource:'Resource not reached',result:'Ingress refused'},
  {name:'Gateway offline',edge:'Unavailable',resource:'No forwarded request',result:'Route unavailable'},
] as const
export function IngressDecisionLanes({report}:Props){
  const [selected,setSelected]=useState(0)
  const [position,setPosition]=useState(0)
  const [tested,setTested]=useState<number[]>([])
  const entry=paths[selected]
  const stops=selected===2||selected===3?2:3
  function advance(){
    setPosition(position+1)
    if(position+1<stops){report();return}
    const next=[...new Set([...tested,selected])];setTested(next);report(next.length===paths.length)
  }
  return <Station title="One request. Two enforcement decisions." variant="gateway-lanes">
    <p>Follow route admission and the record read as separate actions. Every request starts at the public gateway in this deployment.</p>
    <div className="gateway-choices">{paths.map(({name},index)=><button type="button" key={name} aria-pressed={selected===index} onClick={()=>{setSelected(index);setPosition(0);report()}}>{name}</button>)}</div>
    <ol className="gateway-sequence" aria-label="Independent gateway and resource observations">
      <li data-step={position>0?'observed':'pending'}><Globe2 aria-hidden="true"/><div><strong>Public request</strong><small>{position>0?entry.name:'Ready to send'}</small></div></li>
      <li data-step={position>1?(stops===2?'held':'observed'):'pending'}><Network aria-hidden="true"/><div><strong>Gateway · ingress policy</strong><small>{position>1?entry.edge:'Awaiting ingress'}</small></div></li>
      <li data-step={position>2?(selected===1?'held':'observed'):position===2&&stops===2?'skipped':'pending'}><ShieldCheck aria-hidden="true"/><div><strong>Reports · current record policy</strong><small>{position>2||position===2&&stops===2?entry.resource:'Awaiting relay'}</small></div></li>
    </ol>
    <div className="ds-tools"><button type="button" className="ds-advance" disabled={position===stops} onClick={advance}>Move request forward <ArrowDown size={14} aria-hidden="true"/></button>
      <button type="button" onClick={()=>{setPosition(0);report()}}>Restart request</button></div>
    <Readout tone={position===stops?(selected===0?'pass':'hold'):undefined}>{position===stops?entry.result+'.':'Step through the selected request.'} {tested.length}/4 paths traced.</Readout>
  </Station>
}

const ingressChecks=['Verified owner via gateway','Verified peer via gateway','Unexpected ingress source','Client-supplied identity metadata'] as const
export function GatewayControlProof({report}:Props){
  const [trustedIngress,setTrustedIngress]=useState(false)
  const [results,setResults]=useState<Record<string,string>>({})
  const [observedHold,setObservedHold]=useState(false)
  function probe(index:number){
    const outputs=[
      trustedIngress?'Trusted relay · owner allowed':'Resource will not accept relay without configured ingress trust',
      trustedIngress?'Trusted relay · record permission refused':'Resource holds the relay before checking the record',
      'Unapproved transport peer · refused',
      'Client identity metadata discarded · requires verified credential evidence',
    ]
    const next={...results,[ingressChecks[index]]:outputs[index]}
    setResults(next)
    const learned=observedHold||index===0&&!trustedIngress
    setObservedHold(learned);report(learned&&trustedIngress&&Object.keys(next).length===ingressChecks.length)
  }
  return <Station title="Make the closed boundary usable again." variant="gateway-proof">
    <p>The gateway drops client identity metadata. Reports requires the configured, authenticated ingress peer before considering its relayed evidence. Reports always owns record authorization.</p>
    <button type="button" aria-pressed={trustedIngress} onClick={()=>{setTrustedIngress(!trustedIngress);setResults({});report()}}>Configure the approved ingress peer</button>
    <dl className="gateway-controls">{ingressChecks.map((name,index)=><div key={name}><dt><button type="button" onClick={()=>probe(index)}>{name}</button></dt>
      <dd>{results[name]??'Awaiting new evidence'}</dd></div>)}</dl>
    <Readout>{observedHold?'The initial relay failure is observed.':'First send the known owner through the closed route.'} {Object.keys(results).length}/4 checked for the current contract.</Readout>
  </Station>
}
