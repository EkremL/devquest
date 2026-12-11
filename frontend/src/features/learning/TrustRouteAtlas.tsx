import { useState } from 'react'
import { Database, Fingerprint, KeyRound, Laptop2, Network, Server } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './trust-route-atlas.css'

type Props={report:ReportActivity}
const actors=[
  {id:'console',name:'Console',icon:Laptop2,x:13,y:52,detail:'The client starts a sign-in or presents a credential to its intended API.'},
  {id:'edge',name:'Gateway',icon:Network,x:48,y:52,detail:'The gateway selects the public route. Only the service owns current report permissions.'},
  {id:'reports',name:'Reports',icon:Server,x:83,y:52,detail:'The resource verifies its audience and applies current record policy.'},
  {id:'issuer',name:'Issuer',icon:KeyRound,x:48,y:17,detail:'The application issuer creates an audience-bound grant from verified identity.'},
  {id:'idp',name:'Employee IdP',icon:Fingerprint,x:83,y:17,detail:'The IdP establishes the employee identity through its configured integration.'},
  {id:'archive',name:'Archive',icon:Database,x:83,y:86,detail:'Archive independently checks that a credential is intended for Archive.'},
] as const
type Actor=typeof actors[number]['id']
type Hop={from:Actor;to:Actor;label:string;hold?:boolean}
const routes={
  sign:[
    {from:'console',to:'issuer',label:'The client requests a new application grant.'},
    {from:'issuer',to:'idp',label:'Issuer checks the configured employee identity integration.'},
    {from:'idp',to:'issuer',label:'Verified identity arrives. Issuer applies its own grant policy.'},
    {from:'issuer',to:'console',label:'New Reports grant delivered to the console.'},
  ],
  reports:[
    {from:'console',to:'edge',label:'Gateway receives a request for Reports.'},
    {from:'edge',to:'reports',label:'Reports verifies the established grant locally.'},
    {from:'reports',to:'reports',label:'The current record owner matches. Reports permits the read.'},
  ],
  archive:[
    {from:'console',to:'edge',label:'Gateway receives a request for Archive.'},
    {from:'edge',to:'archive',label:'Archive expects its own audience. This Reports grant is refused.',hold:true},
  ],
} as const satisfies Record<string,readonly Hop[]>
const choices=[['sign','Sign in'],['reports','Read Reports'],['archive','Check Archive']] as const
type Journey=keyof typeof routes

function transportFor(journey:Journey, online:boolean):readonly Hop[]{
  if(journey==='sign'&&!online)return [{from:'console',to:'issuer',label:'Issuer unavailable. The employee IdP is never reached.',hold:true}]
  return routes[journey]
}

export function TrustRouteAtlas({report}:Props){
  const [journey,setJourney]=useState<Journey>('reports')
  const [online,setOnline]=useState(true)
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const [inspection,setInspection]=useState<Actor>('console')
  const path=transportFor(journey,online)
  const current=path[step-1]
  const selected=actors.find(node=>node.id===inspection)!
  function advance(){
    const pending=path[step]
    const nextStep=step+1
    setInspection(pending.to)
    setStep(nextStep)
    if(nextStep!==path.length){report();return}
    const kind=journey==='archive'?'wrong-recipient':journey+(online?'-online':'-offline')
    const next=[...new Set([...seen,kind])]
    setSeen(next)
    report(['sign-online','sign-offline','reports-offline','wrong-recipient'].every(item=>next.includes(item)))
  }
  return <Station title="The issuer went quiet. Which paths still move?" variant="trust-atlas">
    <p>Advance a credential or an API request through the same deployment. Select any actor to inspect what it knows.</p>
    <div className="ds-tools" aria-label="Simulated operation">
      {choices.map(([id,label])=><button key={id} type="button" aria-pressed={id===journey} onClick={()=>{setJourney(id);setStep(0);setInspection('console');report()}}>{label}</button>)}
      <button type="button" className="trust-link-toggle" aria-pressed={!online} onClick={()=>{setOnline(!online);setStep(0);report()}}>{online?'Pause issuer':'Restore issuer'}</button>
      <button type="button" className="ds-advance" disabled={step===path.length} onClick={advance}>Advance one hop</button>
    </div>
    <div className="trust-map" aria-label="Console, issuer, gateway and service connections">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="trust-link" d="M13 52 C30 52 30 17 48 17 H83 M13 52 H83 M48 52 C68 52 65 86 83 86"/>
        {path.slice(0,step).filter(hop=>hop.from!==hop.to).map((hop,index)=>{
          const from=actors.find(node=>node.id===hop.from)!
          const to=actors.find(node=>node.id===hop.to)!
          const mid=(from.x+to.x)/2
          return <path key={index} data-edge={hop.hold?'held':hop===current?'active':'observed'}
            d={`M ${from.x} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x} ${to.y}`}/>
        })}
      </svg>
      {actors.map(({id,name,icon:Icon,x,y})=>
        <button key={id} type="button" className="trust-node" style={{left:x+'%',top:y+'%'}}
          data-offline={id==='issuer'&&!online||undefined} data-reached={current?.to===id||undefined} aria-pressed={inspection===id}
          onClick={()=>{setInspection(id);report()}}><Icon size={20} aria-hidden="true"/><span>{name}</span>
          {id==='issuer'&&!online&&<small>Offline</small>}</button>)}
    </div>
    <dl className="trust-inspection"><div><dt>{selected.name}</dt><dd>{selected.detail}</dd></div><div><dt>Hop {step}/{path.length}</dt><dd>{current?.label??'Ready to dispatch.'}</dd></div></dl>
    <div className="ds-tools">
      <button type="button" onClick={()=>{setStep(0);setInspection('console');report()}}>Rewind request</button></div>
    <Readout tone={current?.hold?'hold':step===path.length?'pass':undefined}>
      {current?.label??'Start with a Reports read.'} Compare a completed sign-in, failed sign-in, existing Reports read during outage and Archive refusal.
    </Readout>
  </Station>
}

const probes=['Known Reports owner','Different record owner','Archive recipient','New sign-in'] as const
export function TrustContinuityTest({report}:Props){
  const [remote,setRemote]=useState(true)
  const [online,setOnline]=useState(false)
  const [firstFailure,setFirstFailure]=useState(false)
  const [results,setResults]=useState<Partial<Record<typeof probes[number],string>>>({})
  function reset(next:()=>void){next();setResults({});report()}
  function run(index:number){
    const issued=online?'Issuer provides a new grant':'Issuer unavailable · no new grant'
    const result=index===3?issued:remote&&!online?'Introspection unavailable · read withheld':
      index===2?'Audience denied at the resource':index===1?'Verified caller · record access refused':'Verified owner · report read'
    const next={...results,[probes[index]]:result}
    setResults(next)
    const separated=firstFailure||(index===0&&remote&&!online)
    setFirstFailure(separated)
    report(separated&&!remote&&!online&&Object.keys(next).length===probes.length)
  }
  return <Station title="Preserve one read during the outage." variant="trust-continuity">
    <p>Reports already holds approved verification material. The remote policy introspects each request with no verdict cache.</p>
    <div className="ds-tools" aria-label="Trust conditions">
      <button type="button" aria-pressed={remote} onClick={()=>reset(()=>setRemote(true))}>Remote introspection</button>
      <button type="button" aria-pressed={!remote} onClick={()=>reset(()=>setRemote(false))}>Local verification</button>
      <button type="button" aria-pressed={!online} onClick={()=>reset(()=>setOnline(!online))}>{online?'Pause issuer':'Restore issuer'}</button>
    </div>
    <ol className="trust-proof-list" aria-label="Four independent control probes">
      {probes.map((label,index)=><li key={label}><button type="button" onClick={()=>run(index)}>{label}</button>
        <strong data-observed={Boolean(results[label])}>{results[label]??'Awaiting a probe'}</strong></li>)}
    </ol>
    <Readout tone={results[probes[0]]?.startsWith('Introspection')?'hold':undefined}>
      {firstFailure?'The failing remote owner case is recorded.':'First probe the eligible owner with remote introspection offline.'}
      {' '}{Object.keys(results).length}/4 control results for the current deployment.
    </Readout>
  </Station>
}
