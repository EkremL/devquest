import { useState } from 'react'
import { Cable, Fingerprint, Server } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './workload-trust-circuit.css'

type Props={report:ReportActivity}
const identities=[
  {name:'Scheduler certificate',peer:'Workload bound',scope:'run:index',action:'Scheduled index permitted'},
  {name:'Observer certificate',peer:'Workload bound',scope:'read:status',action:'Authenticated observer · operation refused'},
  {name:'Untrusted peer evidence',peer:'Peer verification refused',scope:'No trusted caller',action:'Operation skipped'},
] as const
export function WorkloadTrustCircuit({report}:Props){
  const [chosen,setChosen]=useState(0)
  const [frame,setFrame]=useState(0)
  const [tested,setTested]=useState<number[]>([])
  const current=identities[chosen]
  const stop=chosen===2?1:3
  function advance(){
    const nextFrame=frame+1;setFrame(nextFrame)
    if(nextFrame!==stop){report();return}
    const next=[...new Set([...tested,chosen])]
    setTested(next);report(next.length===identities.length)
  }
  return <Station title="A trusted peer can still lack one permission." variant="workload-circuit">
    <p>Send a scheduled index operation through peer verification, identity binding and service policy on the same receiver.</p>
    <div className="ds-tools">{identities.map(({name},index)=><button type="button" key={name} aria-pressed={chosen===index} onClick={()=>{setChosen(index);setFrame(0);report()}}>{name}</button>)}</div>
    <div className="workload-wires" aria-label="Connection and authorization stages">
      <div data-step={frame>=1?(chosen===2?'held':'observed'):'pending'}><Cable aria-hidden="true"/><b>Peer verification</b><small>{frame>=1?current.peer:'Waiting for peer'}</small></div>
      <div data-step={frame>=2?'observed':frame>0&&stop===1?'skipped':'pending'}><Fingerprint aria-hidden="true"/><b>Service identity</b><small>{frame>=2?current.scope:frame>0&&stop===1?'Skipped':'Awaiting scope'}</small></div>
      <div data-step={frame>=3?(chosen===1?'held':'observed'):frame>0&&stop===1?'skipped':'pending'}><Server aria-hidden="true"/><b>Index operation</b><small>{frame>=3?current.action:frame>0&&stop===1?'Skipped':'Awaiting local policy'}</small></div>
    </div>
    <button type="button" className="ds-advance" disabled={frame===stop} onClick={advance}>Advance service evidence</button>
    <Readout tone={frame===stop?(chosen===0?'pass':'hold'):undefined}>{frame===stop?current.action:'Follow each of the three service fixtures.'} {tested.length}/3 complete.</Readout>
    <small>Peer outcomes are assumed fixtures. This workbench performs no certificate exchange.</small>
  </Station>
}
const probes=['New peer, background job','Retired peer','New peer, delegated record','Verified peer, no user delegation'] as const
export function RotateWorkloadEvidence({report}:Props){
  const [trusted,setTrusted]=useState<'old'|'overlap'|'new'>('old')
  const [results,setResults]=useState<Record<string,string>>({})
  const [witness,setWitness]=useState({gap:false,overlap:false})
  function run(index:number){
    const stage=trusted==='old'?'New peer not provisioned':trusted==='overlap'?'Both peer generations trusted':'New peer trusted'
    const evidence=[trusted==='old'?stage:'Trusted workload · job allowed',
      trusted==='new'?'Retired peer refused':trusted==='overlap'?'Old peer still accepted during overlap':'Old peer remains current',
      trusted==='old'?stage:'Verified actor and delegator · scoped record permitted',
      trusted==='old'?stage:'Peer verified · user delegation required']
    const next={...results,[probes[index]]:evidence[index]}
    setResults(next)
    const found={gap:witness.gap||index===0&&trusted==='old',overlap:witness.overlap||index===1&&trusted==='overlap'}
    setWitness(found);report(found.gap&&found.overlap&&trusted==='new'&&Object.keys(next).length===probes.length)
  }
  return <Station title="Rotate once, prove two permission contracts." variant="workload-rotation">
    <p>The scheduled job belongs to the workload. Reading an account record also requires a valid delegation under the resource policy.</p>
    <div className="workload-phase">{([['old','Old material only'],['overlap','Overlap both generations'],['new','Retire old material']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={trusted===id} onClick={()=>{setTrusted(id);setResults({});report()}}>{label}</button>)}</div>
    <div className="workload-results">{probes.map((name,index)=><div key={name}><button type="button" onClick={()=>run(index)}>{name}</button><small>{results[name]??'Awaiting a control result'}</small></div>)}</div>
    <Readout>{witness.gap?(witness.overlap?'Both rollout states observed.':'Check the old peer during overlap.'):'Check the new peer before provisioning.'} {Object.keys(results).length}/4 current controls.</Readout>
  </Station>
}
