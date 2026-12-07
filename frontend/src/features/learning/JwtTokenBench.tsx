import { useState } from 'react'
import { Braces, Fingerprint, ShieldCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './jwt-token-bench.css'

type Mission={report:ReportActivity}
const fixtureHeader={alg:'RS256',typ:'JWT'}
const fixtureClaims={iss:'https://issuer.example.test',sub:'operator-27',aud:'reports',iat:0,nbf:30,exp:300}
const signatureLabel='fixture-signature'
const encode=(object:object)=>btoa(JSON.stringify(object)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
const peers=[
  {id:'header',label:'Header',icon:Braces},
  {id:'payload',label:'Payload',icon:Braces},
  {id:'signature',label:'Signature',icon:Fingerprint},
] as const
type Segment=typeof peers[number]['id']

export function InspectJwtToken({report}:Mission) {
  const [segment,select]=useState<Segment>('payload')
  const [alternate,edit]=useState(false)
  const [checked,verify]=useState(false)
  const [seen,mark]=useState<Segment[]>([])
  const [observed,setObserved]=useState<boolean[]>([])
  const claims={...fixtureClaims,aud:alternate?'inventory':'reports'}
  function inspect(id:Segment) {
    const visited=[...new Set([...seen,id])]
    mark(visited)
    select(id)
    report(visited.length===3&&observed.length===2)
  }
  function checkIntegrity() {
    const tested=[...new Set([...observed,alternate])]
    setObserved(tested)
    verify(true)
    report(seen.length===3&&tested.length===2)
  }
  return <div className="jwt-token-bench" data-jwt-bench="token">
    <header className="jt-head"><p>Signed compact JWT · fictional token</p><h3>Read a claim without trusting it.</h3>
      <p>Open each segment. Verify the original protected input, then change the audience and compare the integrity result. The fixture models verification without performing cryptography.</p></header>
    <div className="jt-token" role="group" aria-label="Inspect token segments">
      {peers.map(part=><button type="button" aria-label={part.label} aria-pressed={segment===part.id} key={part.id} data-segment={part.id}
        onClick={()=>inspect(part.id)}><part.icon size={18} aria-hidden="true"/><strong>{part.label}</strong>
        <code>{part.id==='signature'?signatureLabel:encode(part.id==='header'?fixtureHeader:claims)}</code></button>)}
    </div>
    <div className="jt-detail">
      <div><span>{segment==='signature'?'Integrity receipt':'Decoded JSON'}</span>
        <pre>{segment==='signature'?'Protected input = encoded header + "." + encoded payload\nFixture signature bytes are represented by a label.':JSON.stringify(segment==='header'?fixtureHeader:claims,null,2)}</pre></div>
      <div className="jt-actions">
        <button type="button" aria-pressed={alternate} onClick={()=>{edit(!alternate);verify(false);report()}}>{alternate?'Restore original audience':'Change audience to inventory'}</button>
        <button type="button" onClick={checkIntegrity}><ShieldCheck size={18} aria-hidden="true"/> Check fixture integrity</button>
      </div>
    </div>
    <p className="jt-note" role="status">{checked
      ? alternate?'Integrity rejected. The changed payload still decodes, but the original fixture signature protects different bytes.'
        :'Integrity accepted for the original fixture. The verifier still needs to validate the claims.'
      : 'The encoded claims can be read before any integrity decision.'}</p>
  </div>
}

type Gate='algorithm'|'signature'|'issuer'|'audience'|'time'|'accepted'
type Candidate={id:string;label:string;alg:string;signatureValid:boolean;issuer:string;audience:string;now:number}
const candidates:Candidate[]=[
  {id:'original',label:'Original report token',alg:'RS256',signatureValid:true,issuer:'issuer.example.test',audience:'reports',now:299},
  {id:'profile',label:'Unexpected signing profile',alg:'HS256',signatureValid:true,issuer:'issuer.example.test',audience:'reports',now:299},
  {id:'bytes',label:'Payload changed after issuance',alg:'RS256',signatureValid:false,issuer:'issuer.example.test',audience:'reports',now:299},
  {id:'issuer',label:'Different issuer claim',alg:'RS256',signatureValid:true,issuer:'lab.example.test',audience:'reports',now:299},
  {id:'peer',label:'Valid token for Inventory',alg:'RS256',signatureValid:true,issuer:'issuer.example.test',audience:'inventory',now:299},
  {id:'early',label:'Request before activation',alg:'RS256',signatureValid:true,issuer:'issuer.example.test',audience:'reports',now:29},
  {id:'clock',label:'Request at expiry',alg:'RS256',signatureValid:true,issuer:'issuer.example.test',audience:'reports',now:300},
]
const gates=[
  {id:'algorithm',title:'Algorithm policy'},{id:'signature',title:'Integrity'},{id:'issuer',title:'Expected issuer'},
  {id:'audience',title:'Audience'},{id:'time',title:'Time window'},{id:'accepted',title:'Token accepted'},
] as const
export function jwtGate(c:Candidate,audience='reports'):Gate {
  if(c.alg!=='RS256')return 'algorithm'
  if(!c.signatureValid)return 'signature'
  if(c.issuer!=='issuer.example.test')return 'issuer'
  if(c.audience!==audience)return 'audience'
  if(c.now<30||c.now>=300)return 'time'
  return 'accepted'
}
const outcomes={
  algorithm:'Reject the unexpected algorithm under the report API’s configured policy.',
  signature:'Reject the failed integrity check. The readable payload is still untrusted.',
  issuer:'Reject the issuer mismatch. Keys are bound to the configured token profile.',
  audience:'Reject the unintended recipient. Valid integrity does not grant access at a different audience.',
  time:'Reject outside the configured time window. Acceptance begins at nbf and ends before exp.',
  accepted:'The token passes this profile. The operation still needs its own authorization decision.',
}

export function JwtVerificationBench({report}:Mission) {
  const [selected,choose]=useState(0)
  const [audience,setAudience]=useState('reports')
  const [step,setStep]=useState(-1)
  const [seen,mark]=useState<string[]>([])
  const token=candidates[selected]
  const result=jwtGate(token,audience)
  const stop=gates.findIndex(gate=>gate.id===result)
  const progress=candidates.filter(item=>seen.includes('reports/'+item.id)).length
  function advance() {
    const nextStep=step===stop?0:step+1
    setStep(nextStep)
    const next=nextStep===stop?[...new Set([...seen,audience+'/'+token.id])]:seen
    mark(next)
    report(candidates.every(item=>next.includes('reports/'+item.id))&&next.includes('inventory/peer'))
  }
  return <div className="jwt-token-bench" data-jwt-bench="verify">
    <header className="jt-head"><p>Strict receiver profiles</p><h3>Follow the first check that refuses the token.</h3>
      <p>Trace each receipt at Reports. Then send the Inventory token to its own receiver and compare. Both profiles require RS256 and the configured issuer. Time runs from nbf=30 up to but excluding exp=300.</p></header>
    <div className="jt-candidates" role="group" aria-label="Token fixtures">
      {candidates.map((item,index)=><button type="button" key={item.id} aria-pressed={index===selected}
        onClick={()=>{choose(index);setStep(-1)}}>{item.label}</button>)}
    </div>
    <div className="jt-candidates" role="group" aria-label="Intended receiver">
      {['reports','inventory'].map(receiver=><button type="button" key={receiver} aria-pressed={audience===receiver}
        onClick={()=>{setAudience(receiver);setStep(-1);report()}}>{receiver==='reports'?'Reports verifier':'Inventory verifier'}</button>)}
    </div>
    <pre className="jt-facts">{`alg: ${token.alg}   aud: ${token.audience}\niss: ${token.issuer}\nIntegrity fixture: ${token.signatureValid?'matched under its issuing profile':'altered bytes'}\nNow: ${token.now} s`}</pre>
    <ol className="jt-gates" aria-label="Verification steps">
      {gates.map((gate,index)=><li key={gate.id} data-result={index>step?'waiting':index===stop&&result!=='accepted'?'rejected':'passed'}>
        <strong>{gate.title}</strong><span>{index>step ? step===stop?'Skipped':'Waiting' : index===stop&&result!=='accepted'?'Rejected':'Passed'}</span>
      </li>)}
    </ol>
    <button type="button" onClick={advance}><ShieldCheck size={18} aria-hidden="true"/>{step===stop?'Replay verification':'Advance verification'}</button>
    <p className="jt-note" role="status">{step===stop?outcomes[result]:step<0?'Start the trace at the configured receiver.':gates[step].title+' passed.'}
      <strong> {progress} of {candidates.length} Reports traces. {seen.includes('inventory/peer')?'Inventory contrast confirmed.':'Inventory contrast pending.'}</strong></p>
  </div>
}
