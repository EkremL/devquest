import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './token-verification-trace.css'

type Props={report:ReportActivity}
const specimens=[
  { label:'Specimen G', signature:true, grant:true },
  { label:'Specimen S', signature:false, grant:true },
  { label:'Specimen A', signature:true, grant:false },
] as const
export function JwtVerificationScope({report}:Props){
  const [specimen,setSpecimen]=useState(0)
  const [boundary,setBoundary]=useState<'decoder'|'context'>('context')
  const [seen,setSeen]=useState<string[]>([])
  const [ran,setRan]=useState(false)
  const item=specimens[specimen]
  const verifies=boundary==='decoder'
  const identified=!verifies||item.signature
  const granted=identified&&item.grant
  function check(){
    const next=[...new Set([...seen,boundary+String(specimen)])]
    setSeen(next)
    setRan(true)
    report(['decoder0','decoder1','decoder2','context1'].every(value=>next.includes(value)))
  }
  return <section className="engr jwt-verification-scope" aria-label="Decoder versus synthetic context evidence">
    <h3>Find the test that actually reached verification.</h3>
    <p>Compare G, S and A through the real-decoder model. Compare S again with an injected test context.</p>
    <div className="engr-controls">{specimens.map(({label},index)=><button type="button" key={label} aria-pressed={specimen===index}
      onClick={()=>{setSpecimen(index);setRan(false);report()}}>{label}</button>)}</div>
    <div className="jwt-scope-switch">
      <button type="button" aria-pressed={!verifies} onClick={()=>{setBoundary('context');setRan(false);report()}}>Inject mock Jwt context</button>
      <button type="button" aria-pressed={verifies} onClick={()=>{setBoundary('decoder');setRan(false);report()}}>Exercise decoder fixture</button>
    </div>
    <dl className="jwt-scope-layers">
      <div data-result={ran?verifies?item.signature?'passed':'held':'skipped':undefined}><dt>Cryptographic verification</dt>
        <dd>{!ran?'Pending':verifies?item.signature?'Verification passed':'Signature refused':'Outside the harness'}</dd></div>
      <div data-result={ran?identified?'passed':'skipped':undefined}><dt>Authenticated context</dt>
        <dd>{!ran?'Pending':!identified?'Not established':verifies?'Verified authentication':'Injected authentication'}</dd></div>
      <div data-result={ran?identified?granted?'passed':'held':'skipped':undefined}><dt>Report authorization</dt>
        <dd>{!ran?'Pending':!identified?'Skipped':granted?'Permission granted':'403 · capability missing'}</dd></div>
    </dl>
    <button type="button" onClick={check}>Compare reached boundaries</button>
    <p className="engr-result" role="status">{!ran?'The specimen labels represent fixed test evidence.':!verifies?
      'The endpoint test starts from an installed identity. Signature behavior remains unverified.':!identified?
      'Verification refused this specimen before authentication and policy.':granted?'Verification and authorization accepted this fixture.':'Valid credential, separate authorization failure.'}</p>
  </section>
}

const claimCases=[
  {name:'Within policy window',time:true,issuer:true,audience:true,required:true},
  {name:'Expired evidence',time:false,issuer:true,audience:true,required:true},
  {name:'Different issuer',time:true,issuer:false,audience:true,required:true},
  {name:'Different audience',time:true,issuer:true,audience:false,required:true},
  {name:'Missing required claim',time:true,issuer:true,audience:true,required:false},
] as const
export function ValidatorAssertionRail({report}:Props){
  const [reads,setReads]=useState<string[]>([])
  const [enabled,setEnabled]=useState(false)
  const [proof,setProof]=useState<string>()
  function run(index:number){
    const item=claimCases[index]
    const issue=!item.time?'Time condition':!item.issuer?'Issuer':!item.audience&&enabled?'Audience':!item.required?'Required claim':undefined
    const next=enabled?[...new Set([...reads,item.name])]:reads
    setReads(next)
    setProof(issue?issue+' refused the specimen.':!enabled&&!item.audience?'Only the incomplete fixture accepted the unexpected audience.':
      'The verified claim fixture meets the modeled policy.')
    report(next.length===claimCases.length)
  }
  return <section className="engr jwt-assertion-rail" aria-label="Claim-validation regression evidence">
    <h3>Find the missing assertion against the wrong recipient.</h3>
    <p>Observe the incomplete validator, restore audience checking and exercise the complete fixed set.</p>
    <div className="engr-controls"><button type="button" aria-pressed={enabled} onClick={()=>{
      setEnabled(!enabled);setReads([]);setProof(undefined);report()
    }}>Require the expected audience</button></div>
    <div className="jwt-claim-case">{claimCases.map((item,index)=><button type="button" key={item.name} aria-pressed={reads.includes(item.name)} onClick={()=>run(index)}>{item.name}</button>)}</div>
    <p className="engr-result" role="status">{proof??'A passing fixture alone does not verify every configured claim.'} {reads.length}/5 evidence points.</p>
  </section>
}
