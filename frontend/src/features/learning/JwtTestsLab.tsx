import { useState } from 'react'
import { Braces, Clock3, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './jwt-tests-lab.css'

type Activity = { report: ReportActivity }
const fixtures=[
  {id:'missing',label:'No Authorization header',stop:1,reason:'No bearer candidate'},
  {id:'scheme',label:'Unsupported authorization scheme',stop:1,reason:'Scheme ignored by bearer resolver'},
  {id:'structure',label:'Unparseable bearer fixture',stop:2,reason:'Decoder rejected structure'},
  {id:'signature',label:'Signature check fails',stop:3,reason:'Verifier rejected fixture'},
  {id:'valid',label:'Accepted fixture',stop:5,reason:'Identity established'},
] as const
const steps=[
  {id:'resolve',label:'Bearer resolver',icon:Braces},{id:'parse',label:'Decoder parse',icon:KeyRound},
  {id:'signature',label:'Signature',icon:ShieldCheck},{id:'claims',label:'Claim policy',icon:Clock3},
] as const
export function BearerFixtureTrace({ report }: Activity) {
  const [active,setActive]=useState<(typeof fixtures)[number]['id']>('missing')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const item=fixtures.find(row=>row.id===active)!
  const end=Math.min(item.stop,steps.length)
  return <div className="mx-canvas browser-boundary-lab jwt-tests-lab" data-work="jwt-trace">
    <LabHeading label="Bearer trace" title="Find the first boundary that stopped the request">
      Trace all five fixture outcomes. The protected route uses a bearer entry point and has no alternative authentication. The simulation uses condition labels, with no token strings or network traffic.
    </LabHeading>
    <Switcher label="Bearer fixture condition" value={active} options={fixtures} onChange={next=>{setActive(next);setStep(0);report()}}/>
    <TechnicalPath label="Credential validation steps" nodes={steps.map((node,index)=>{
      const reached=step>=index+1
      const stopped=item.stop===index+1&&reached
      return {...node,value:stopped?item.reason:reached?'Passed':step===end?'Skipped':'Awaiting trace',tone:stopped?'rejected':reached?'trusted':'quiet',boundary:node.id==='signature'}
    })}/>
    <button type="button" className="primary-button" disabled={step===end} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===end?[...new Set([...seen,active])]:seen
      setStep(nextStep);setSeen(next);report(next.length===fixtures.length)
    }}>Advance bearer trace</button>
    {step===end&&<Feedback title={active==='valid'?'Authentication established':'Authentication not established'} tone={active==='valid'?'trusted':'pending'}>
      {active==='valid'?'Authorization still decides what this identity may do.':item.reason+'. The modeled request has no authenticated identity.'}
    </Feedback>}
  </div>
}

const matrix=[
  {id:'exp-before',label:'One second before exp',result:'Accepted · timestamp valid'},
  {id:'exp-at',label:'Exactly at exp',result:'Rejected · strict expiry'},
  {id:'nbf-before',label:'One second before nbf',result:'Rejected · not active'},
  {id:'nbf-at',label:'Exactly at nbf',result:'Accepted · activation reached'},
  {id:'issuer',label:'Unexpected issuer',result:'Rejected · issuer mismatch'},
  {id:'audience',label:'Unexpected audience',result:'Rejected · audience mismatch'},
  {id:'required',label:'Required workspace absent',result:'Rejected · workspace required'},
] as const
export function JwtClaimMatrix({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=selected.length===matrix.length
  return <div className="mx-canvas browser-boundary-lab jwt-tests-lab" data-work="jwt-matrix">
    <LabHeading label="Claim-policy matrix" title="Make time and claim assumptions testable">
      Run every row. Each fixture has valid signature evidence and changes one condition. This application's explicit zero-leeway policy rejects at exp, accepts at nbf, and requires workspace.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Claims validation cases">{matrix.map(row=><li key={row.id}>
      <label><input type="checkbox" checked={selected.includes(row.id)} onChange={event=>{
        setSelected(event.target.checked?[...selected,row.id]:selected.filter(id=>id!==row.id));setChecked(false);report()
      }}/>{row.label}</label><span>{checked&&selected.includes(row.id)?row.result:'Unverified'}</span>
    </li>)}</ul>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(complete)}}>Run claim matrix</button>
    {checked&&<Feedback title={complete?'Claim boundaries verified':'Claim coverage incomplete'} tone={complete?'trusted':'pending'}>The expiry boundary is a fixture policy. Match the actual configured validator and clock in executable tests.</Feedback>}
  </div>
}

const paths=[{id:'seeded',label:'MockMvc jwt()'},{id:'decoder',label:'Real decoder with offline fixtures'},{id:'chain',label:'Configured chain with fixture credentials'}] as const
export function JwtCoverageBench({ report }: Activity) {
  const [active,setActive]=useState<(typeof paths)[number]['id']>('seeded')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  return <div className="mx-canvas browser-boundary-lab jwt-tests-lab" data-work="jwt-coverage">
    <LabHeading label="Coverage inspector" title="Which test ran the verifier?">
      Inspect all three configurations. The final fixture means a local in-process security chain with a real configured decoder.
    </LabHeading>
    <Switcher label="JWT test setup" value={active} options={paths} onChange={next=>{setActive(next);setChecked(false);report()}}/>
    <div className="jwt-coverage" aria-label="Configured verification coverage">
      <div><strong>Extraction</strong><span>{checked?(active==='chain'?'Exercised':'Outside this setup'):'Awaiting inspection'}</span></div>
      <div><strong>Signature and claims</strong><span>{checked?(active==='seeded'?'Decoder skipped':'Exercised'):'Awaiting inspection'}</span></div>
      <div><strong>Route authorization</strong><span>{checked?(active==='decoder'?'Outside this setup':'Exercised'):'Awaiting inspection'}</span></div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,active])]
      setSeen(next);setChecked(true);report(next.length===paths.length)
    }}>Inspect JWT test setup</button>
    {checked&&<Feedback title="JWT evidence boundaries shown" tone="identity">{active==='seeded'?'jwt() supplies the authentication fixture without decoding a credential.':'This test plan exercises the decoder. The workbench itself performs no cryptography.'}</Feedback>}
  </div>
}

const claims=[{id:'writer',label:'scope contains reports.write'},{id:'reader',label:'scope contains reports.read'},{id:'other',label:'permissions contains reports.write'}] as const
export function JwtAuthorityEvidence({ report }: Activity) {
  const [active,setActive]=useState<(typeof claims)[number]['id']>('writer')
  const [permissions,setPermissions]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const mapped=permissions?(active==='other'?'SCOPE_reports.write':'None'):active==='writer'?'SCOPE_reports.write':active==='reader'?'SCOPE_reports.read':'None'
  const allowed=mapped==='SCOPE_reports.write'
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab jwt-tests-lab" data-work="jwt-authority">
    <LabHeading label="Claim-to-authority trace" title="A valid credential can still lead to denial">
      Compare all three accepted JWT fixtures with the converter reading scope. Then inspect the permissions fixture with an explicitly configured converter. The route requires SCOPE_reports.write.
    </LabHeading>
    <Switcher label="Accepted claim fixture" value={active} options={claims} onChange={next=>{setActive(next);change()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={permissions} onChange={event=>{setPermissions(event.target.checked);change()}}/>Read permissions instead of scope</label></div>
    <TechnicalPath label="Accepted authentication and authority conversion" nodes={[
      {id:'validated',label:'Credential validation',value:'Accepted fixture',icon:Fingerprint,tone:'trusted'},
      {id:'converter',label:'Effective authority',value:checked?mapped:'Awaiting conversion',icon:Braces,tone:checked?'identity':'quiet',boundary:true},
      {id:'route',label:'Route decision',value:checked?allowed?'Allowed':'Denied · HTTP 403':'Awaiting decision',icon:ShieldCheck,tone:checked&&allowed?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active+':'+permissions])]
      setSeen(next);setChecked(true);report(['writer:false','reader:false','other:false','other:true'].every(key=>next.includes(key)))
    }}>Evaluate mapped authority</button>
    {checked&&<Feedback title={allowed?'Required authority present':'Required authority missing'} tone={allowed?'trusted':'pending'}>The fixture was authenticated before route authorization. Inspect the exact authority produced by conversion.</Feedback>}
  </div>
}

const evidence=[
  {id:'signature',label:'Exercise real signature and trusted key checks',result:'Cryptographic evidence added'},
  {id:'audience',label:'Run a real decoder test for an unexpected audience',result:'Missing audience validation detected'},
  {id:'authorization',label:'Test route scope using a seeded JWT principal',result:'Authorization coverage kept separately'},
] as const
export function JwtRegressionReview({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=selected.length===evidence.length
  return <div className="mx-canvas browser-boundary-lab jwt-tests-lab" data-work="jwt-final">
    <LabHeading label="Decoder regression" title="Detect the validator missing from a green suite">
      The release only tests authorization through supplied principals. Add real signature and audience checks while retaining explicit route-policy evidence.
    </LabHeading>
    <ul className="strategy-matrix">{evidence.map(item=><li key={item.id}>
      <label><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
        setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label><span>{checked&&selected.includes(item.id)?item.result:'Evidence pending'}</span>
    </li>)}</ul>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Verify JWT regression coverage</button>
    {checked&&<Feedback title={complete?'JWT validation regression exposed':'JWT evidence incomplete'} tone={complete?'trusted':'pending'}>Keep validation failures and authorization denials separately observable.</Feedback>}
  </div>
}
