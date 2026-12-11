import { useState } from 'react'
import { Database, RadioTower } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './verifier-cache-timeline.css'

type Props={report:ReportActivity}
const snapshots=[0,3,6,9,12]
const minutes=(n:number)=>'T+'+n.toString().padStart(2,'0')
const servers=['Warehouse verifier','Port verifier'] as const
const requestKids=['K1','K2'] as const
type Kid=typeof requestKids[number]
function observeKey(kid:Kid,keys:Kid[],reachable:boolean){
  return keys.includes(kid)?'Verified with approved key':reachable?'Unknown to trusted publication':'Key required · endpoint unavailable'
}
export function VerifierCacheTimeline({report}:Props){
  const [instant,setInstant]=useState(0)
  const [outage,setOutage]=useState(false)
  const [request,setRequest]=useState<Kid>('K2')
  const [observations,setObservations]=useState<string[]>([])
  const [probed,setProbed]=useState(false)
  const t=snapshots[instant]
  const published:Kid[]=t<3?['K1']:t<12?['K1','K2']:['K2']
  const warm:Kid[]=outage&&t<9?['K1']:outage?[]:published
  const cold:Kid[]=outage?[]:published
  function change(edit:()=>void){edit();setProbed(false);report()}
  function check(){
    const next=[...new Set([...observations,[t,request,outage].join(':')])]
    setObservations(next);setProbed(true)
    report(['6:K1:true','6:K2:false','9:K1:true','12:K1:false'].every(value=>next.includes(value)))
  }
  const rowData=[
    {name:'Trusted publication',icon:RadioTower,keys:outage?[]:published,held:outage},
    {name:servers[0],icon:Database,keys:warm,held:false},
    {name:servers[1],icon:Database,keys:cold,held:false},
  ]
  return <Station title="Two verifiers watch the same publication clock." variant="jw-evidence">
    <p>Warehouse starts with K1 cached through minute 8. Port starts cold. With the endpoint online both can fetch its approved set.</p>
    <div className="jw-clock" aria-label="Simulated publication time">
      {snapshots.map((time,index)=><button key={time} type="button" aria-pressed={instant===index} onClick={()=>change(()=>setInstant(index))}>{minutes(time)}</button>)}
    </div>
    <div className="jw-tracks" aria-label="Publication and independent cache tracks">
      <div className="jw-cursor" style={{left:10+instant*20+'%'}} aria-hidden="true"/>
      {rowData.map(({name,icon:Icon,keys,held},index)=><div className="jw-lane" key={name}>
        <div><Icon size={18} aria-hidden="true"/><strong>{name}</strong></div>
        <span className="jw-keylist" data-held={held}>{held?'Endpoint offline':keys.length?keys.map(key=><code key={key}>{key}</code>):'No usable cached key'}</span>
        <small>{index===0?'Configured endpoint':!probed?'Awaiting verification':observeKey(request,keys,!outage)}</small>
      </div>)}
    </div>
    <div className="ds-tools" aria-label="Fixture controls">
      {requestKids.map(key=><button type="button" key={key} aria-pressed={request===key} onClick={()=>change(()=>setRequest(key))}>Grant {key}</button>)}
      <button type="button" aria-pressed={outage} onClick={()=>change(()=>setOutage(!outage))}>{outage?'Resume publication':'Pause publication'}</button>
      <button type="button" className="ds-advance" onClick={check}>Probe both verifiers</button>
    </div>
    <Readout>{probed?`${minutes(t)} · ${request}. Warehouse ${observeKey(request,warm,!outage).toLowerCase()}. Port ${observeKey(request,cold,!outage).toLowerCase()}.`:'Compare warm and cold verifiers with the identical grant.'}
      {' '}Check K1 at T+06 and T+09 offline, K2 at T+06 online and K1 at T+12 online.</Readout>
    <small>Each probe replays the selected snapshot. In the outage fixture the preloaded K1 expires at T+09. Actual refresh and failure behavior depends on the adapter.</small>
  </Station>
}
const samples=['Old grant in overlap','New grant in overlap','Unknown selector','Old grant after retirement'] as const
export function VerifyKeySchedule({report}:Props){
  const [published,setPublished]=useState(false)
  const [results,setResults]=useState<Record<string,string>>({})
  const [observedGap,setObservedGap]=useState(false)
  function test(index:number){
    const messages=['K1 verified at T+06',published?'K2 verified from the provisioned set':'K2 is missing when signing starts',
      'Unknown selector refused by the approved source','K1 unavailable after retirement at T+12']
    const next={...results,[samples[index]]:messages[index]}
    setResults(next)
    const gap=observedGap||index===1&&!published
    setObservedGap(gap);report(published&&gap&&Object.keys(next).length===samples.length)
  }
  return <Station title="Move publication ahead of the signer." variant="jw-handoff">
    <p>Signing moves to K2 at T+06. Keep K1 until T+12, after this fixture’s K1 acceptance window ends.</p>
    <div className="jw-schedule" aria-label="Trusted key publication and activation">
      <div><small>T+03</small><button type="button" aria-pressed={published} onClick={()=>{setPublished(!published);setResults({});report()}}>{published?'K2 prepublished':'Prepublish K2'}</button></div>
      <div><small>T+06</small><strong>Sign with K2</strong></div>
      <div><small>T+12</small><strong>Retire K1</strong></div>
    </div>
    <div className="jw-sample-results">{samples.map((name,index)=><div key={name}><button type="button" onClick={()=>test(index)}>{name}</button><small>{results[name]??'Evidence pending'}</small></div>)}</div>
    <Readout>{observedGap?'The late publication gap is recorded.':'Probe the new grant before changing publication.'} {Object.keys(results).length}/4 observations under the current schedule.</Readout>
  </Station>
}
