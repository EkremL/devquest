import { useState } from 'react'
import { FileKey2, KeyRound, MoveRight, ShieldCheck, SquareAsterisk } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './grant-delivery-board.css'

type Props={report:ReportActivity}
const receivers=['Reports','Archive'] as const
type Receiver=typeof receivers[number]
type Method='rsa'|'shared'
type Grant={audience:Receiver; method:Method}
export function GrantDeliveryBoard({report}:Props){
  const [audience,setAudience]=useState<Receiver>('Reports')
  const [method,setMethod]=useState<Method>('rsa')
  const [artifact,setArtifact]=useState<Grant>()
  const [target,setTarget]=useState<Receiver>()
  const [observations,setObservations]=useState<string[]>([])
  function refresh(){setArtifact(undefined);setTarget(undefined);report()}
  function route(to:Receiver){
    if(!artifact)return
    setTarget(to)
    const next=[...new Set([...observations,artifact.method+':'+(artifact.audience===to?'matched':'other')])]
    setObservations(next)
    report(['rsa:matched','rsa:other','shared:matched'].every(state=>next.includes(state)))
  }
  const match=artifact&&target&&artifact.audience===target
  return <Station title="Send the same grant to two consumers." variant="grant-delivery">
    <p>Issue an audience-bound synthetic grant, then send it to each service. Both services trust the same issuer.</p>
    <div className="grant-desk">
      <div className="grant-press">
        <KeyRound size={25} aria-hidden="true"/><strong>Issuer</strong>
        <div className="ds-tools" aria-label="Signing custody mode">
          <button type="button" aria-pressed={method==='rsa'} onClick={()=>{setMethod('rsa');refresh()}}>Asymmetric keys</button>
          <button type="button" aria-pressed={method==='shared'} onClick={()=>{setMethod('shared');refresh()}}>Shared secret</button>
        </div>
        <div className="ds-tools" aria-label="Requested audience">{receivers.map(name=><button type="button" key={name} aria-pressed={audience===name} onClick={()=>{setAudience(name);refresh()}}>Set {name} audience</button>)}</div>
        <button type="button" className="ds-advance" onClick={()=>{setArtifact({audience,method});setTarget(undefined);report()}}>Issue synthetic grant</button>
      </div>
      <div className="grant-artifact" data-ready={Boolean(artifact)}>
        <FileKey2 size={28} aria-hidden="true"/><strong>{artifact?'Issued grant':'Empty carrier'}</strong>
        <code>{artifact?'aud = '+artifact.audience:'No issued audience'}</code>
        <small>{artifact?(artifact.method==='rsa'?'Signed privately':'Authenticated with shared material'):'Awaiting issuance'}</small>
        <MoveRight size={23} aria-hidden="true" className="grant-arrow"/>
      </div>
      <div className="grant-consumers">
        {receivers.map(name=><div key={name} data-result={target===name?(match?'matched':'held'):undefined}><ShieldCheck size={18} aria-hidden="true"/>
          <strong>{name}</strong><small>{target===name?(match?'Grant accepted':'Audience refused'):'No delivery observed'}</small>
          <button type="button" disabled={!artifact} onClick={()=>route(name)}>Send to {name}</button>
        </div>)}
      </div>
    </div>
    <Readout tone={target?(match?'pass':'hold'):undefined}>
      {target?(match?`${target} verified the issuer and audience. The operation still needs local authorization.`:`${target} trusts this issuer but requires a different audience.`):'Compare both recipients with asymmetric keys and one matching delivery with a shared secret.'}
      {' '}{method==='rsa'?'Consumers hold public verification keys.':'Each holder of the shared verification secret also has authentication-code capability.'}
    </Readout>
  </Station>
}

const rolloutCases=[
  {label:'Current Reports owner',kid:'K2',recipient:'Reports',trusted:true,owner:true},
  {label:'Older Reports grant',kid:'K1',recipient:'Reports',trusted:true,owner:true},
  {label:'Wrong recipient',kid:'K2',recipient:'Archive',trusted:true,owner:true},
  {label:'Different issuer',kid:'K2',recipient:'Reports',trusted:false,owner:true},
  {label:'Non-owner at Reports',kid:'K2',recipient:'Reports',trusted:true,owner:false},
] as const
export function GrantRolloutReview({report}:Props){
  const [overlap,setOverlap]=useState(false)
  const [checks,setChecks]=useState<Record<string,string>>({})
  const [gap,setGap]=useState(false)
  function inspect(index:number){
    const specimen=rolloutCases[index]
    const missing=specimen.kid==='K2'&&!overlap
    const result=!specimen.trusted?'Issuer refused':missing?'Trusted K2 has not arrived':specimen.recipient!=='Reports'?'Audience refused':
      specimen.owner?'Verified · local record permitted':'Verified · record permission refused'
    const next={...checks,[specimen.label]:result}
    setChecks(next)
    const learned=gap||(index===0&&missing)
    setGap(learned)
    report(learned&&overlap&&Object.keys(next).length===rolloutCases.length)
  }
  return <Station title="Review two signing generations without widening access." variant="grant-rollout">
    <p>Reports starts with K1. The deployment has begun signing with K2. The older grant remains unexpired in this review window.</p>
    <div className="ds-tools"><button type="button" aria-pressed={overlap} onClick={()=>{setOverlap(!overlap);setChecks({});report()}}>Provision K2 alongside K1</button></div>
    <ol className="grant-proof-list" aria-label="Independent rollout evidence">
      {rolloutCases.map(({label},index)=><li key={label}>
        <button type="button" onClick={()=>inspect(index)}>{label}</button><strong data-observed={Boolean(checks[label])}>
          <SquareAsterisk size={15} aria-hidden="true"/> {checks[label]??'Awaiting observation'}</strong>
      </li>)}
    </ol>
    <Readout>{gap?'The premature switch has been observed.':'Test the current owner before updating the verification keys.'} {Object.keys(checks).length}/5 checks for the current deployment.</Readout>
  </Station>
}
