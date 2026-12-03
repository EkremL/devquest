import { useState } from 'react'
import { CheckCircle, Database, FlaskConical, Package, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './architecture-synthesis-lab.css'
import './finale-workshops.css'

type Activity={report:ReportActivity}
const connections=[{id:'host',label:'Host-only connection'},{id:'service',label:'Compose service network'}] as const
const stages=[
  {id:'process',label:'Container started',icon:Package},
  {id:'postgres',label:'PostgreSQL ready',icon:Database},
  {id:'schema',label:'Migration complete',icon:FlaskConical},
  {id:'app',label:'API ready',icon:Server},
] as const
export function DeliveryEnvironment({report}:Activity) {
  const [connection,setConnection]=useState<(typeof connections)[number]['id']>('host')
  const [credentials,setCredentials]=useState(false)
  const [step,setStep]=useState(0)
  const [sawFailure,setSawFailure]=useState(false)
  const valid=connection==='service'&&credentials
  const limit=valid?4:2
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="delivery-env">
    <LabHeading label="Environment launch trace" title="Diagnose why a started container has no ready API">
      Both components run in the fictional Compose network. Compare one misconfigured run and one repaired run. Database data is kept in a named volume.
    </LabHeading>
    <Switcher label="Datasource topology" options={connections} value={connection} onChange={v=>{setConnection(v);setStep(0);report()}}/>
    <label><input type="checkbox" checked={credentials} onChange={e=>{setCredentials(e.currentTarget.checked);setStep(0);report()}}/> Load synthetic credentials through ignored local variables</label>
    <TechnicalPath label="Startup boundaries" nodes={stages.map((row,i)=>({...row,boundary:i===1,
      value:i<step?i===1&&!valid?'Connectivity or configuration failed':'Ready':step===limit?'Not reached':'Pending',
      tone:i>=step?'quiet':i===1&&!valid?'rejected':'trusted'}))}/>
    <button type="button" className="primary-button" disabled={step===limit} onClick={()=>{
      const next=step+1
      setStep(next)
      if (!valid&&next===limit) setSawFailure(true)
      report(valid&&sawFailure&&next===limit)
    }}>Advance startup gate</button>
    {step===limit&&<Feedback title={valid?'Application readiness evidenced':'Database connection blocked startup'} tone={valid?'trusted':'pending'}>
      {valid?'Process startup, connectivity, migration and readiness all passed in order.':'Use the receiving container’s correct network address and provide credentials outside the tracked sample.'}
    </Feedback>}
  </div>
}

const modes=[{id:'clean',label:'Clean installation'},{id:'upgrade',label:'Existing database upgrade'}] as const
const plans=[{id:'rewrite',label:'Replace an already applied migration'},{id:'append',label:'Apply a new versioned migration'}] as const
export function MigrationEvidence({report}:Activity) {
  const [mode,setMode]=useState<(typeof modes)[number]['id']>('clean')
  const [plan,setPlan]=useState<(typeof plans)[number]['id']>('rewrite')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=plan==='append'?(mode==='clean'?'Clean migration verified':'Upgrade and existing rows verified'):mode==='upgrade'?'Applied migration checksum mismatch':'Fresh schema only, upgrade unverified'
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="delivery-migrate">
    <LabHeading label="Migration evidence matrix" title="Prove a clean installation and a preserved upgrade">
      The fixture needs a new report constraint and has an existing version already applied elsewhere. Compare the tempting rewrite with a new version on both database states.
    </LabHeading>
    <Switcher label="Database starting state" options={modes} value={mode} onChange={v=>{setMode(v);setRan(false);report()}}/>
    <Switcher label="Candidate migration" options={plans} value={plan} onChange={v=>{setPlan(v);setRan(false);report()}}/>
    <dl className="routing-ledger"><div><dt>Initial record evidence</dt><dd>{mode==='clean'?'No preexisting rows':'Two reports and applied V1 checksum'}</dd></div>
      <div><dt>Required release proof</dt><dd>{mode==='clean'?'Create schema and apply constraint':'Preserve both rows while applying new constraint'}</dd></div></dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setRan(true)
      report(next.includes('Applied migration checksum mismatch')&&next.includes('Clean migration verified')&&next.includes('Upgrade and existing rows verified'))
    }}>Verify migration fixture</button>
    {ran&&<Feedback title={result} tone={plan==='append'?'trusted':'pending'}>
      Check schema history, application compatibility and data survival separately.
    </Feedback>}
  </div>
}

const runners=[{id:'missing',label:'Runner without database infrastructure'},{id:'ready',label:'Runner with isolated database ready'}] as const
export function PipelineEvidence({report}:Activity) {
  const [runner,setRunner]=useState<(typeof runners)[number]['id']>('missing')
  const [integration,setIntegration]=useState(false)
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const nodes=[
    {id:'resolve',icon:Package,label:'Resolve and compile',output:'Toolchain and source accepted'},
    {id:'unit',icon:FlaskConical,label:'Unit tests',output:'Passed in fixture'},
    {id:'integration',icon:Database,label:'Database and security integration',output:!integration?'Required checks skipped':runner==='missing'?'Required checks blocked':'Denials and persistence verified'},
    {id:'package',icon:CheckCircle,label:'Production build',output:'Artifact assembled from this candidate'},
  ]
  const end=integration&&runner==='ready'?4:3
  const result=!integration?'Pipeline incomplete: required checks skipped':runner==='missing'?'Pipeline blocked: database unavailable':'Required pipeline evidence captured'
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="delivery-ci">
    <LabHeading label="CI evidence trace" title="Follow the earliest missing release evidence">
      Run three configurations to compare skipped, infrastructure-blocked and verified integration checks. A green unit suite covers only its own stage.
    </LabHeading>
    <Switcher label="CI runner fixture" options={runners} value={runner} onChange={v=>{setRunner(v);setStep(0);report()}}/>
    <label><input type="checkbox" checked={integration} onChange={e=>{setIntegration(e.currentTarget.checked);setStep(0);report()}}/> Run required PostgreSQL and security integration suite</label>
    <TechnicalPath label="Release pipeline gates" nodes={nodes.map((node,i)=>({...node,boundary:i===2,
      value:step>i?node.output:step===end?'Not reached':'Pending',tone:step<=i?'quiet':end===3&&i===2?'rejected':'trusted'}))}/>
    <button type="button" className="primary-button" disabled={step===end} onClick={()=>{
      const nextStep=step+1, next=nextStep===end?[...new Set([...seen,result])]:seen
      setStep(nextStep);setSeen(next);report(next.length===3)
    }}>Advance pipeline stage</button>
    {step===end&&<Feedback title={result} tone={end===4?'trusted':'pending'}>Bind the required verification to the exact candidate. Preserve explicit skipped and blocked results.</Feedback>}
  </div>
}

const files=[
  {name:'Source and versioned migrations',choice:'Track and review'},
  {name:'Environment example with placeholders',choice:'Track and review'},
  {name:'Previously committed private key record',choice:'Contain and rotate'},
  {name:'Generated build output',choice:'Exclude generated artifact'},
  {name:'Local database dump',choice:'Keep in controlled storage'},
] as const
const dispositions=[...new Set(files.map(row=>row.choice))]
export function RepositoryHygiene({report}:Activity) {
  const [choices,setChoices]=useState<Record<string,string>>({})
  const [ran,setRan]=useState(false)
  const ready=files.every(row=>choices[row.name]===row.choice)
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab" data-work="delivery-hygiene">
    <LabHeading label="Repository inspection" title="Choose what belongs in the release source">
      Classify each fictional item. The key record is metadata only. No credential values are displayed. A previously tracked item requires action beyond an ignore rule.
    </LabHeading>
    <div className="finale-grid">{files.map(row=><label key={row.name}>{row.name}<select value={choices[row.name]??''} onChange={e=>{
      setChoices({...choices,[row.name]:e.currentTarget.value});setRan(false);report()
    }}><option value="">Choose disposition</option>{dispositions.map(item=><option key={item}>{item}</option>)}</select>
      {ran&&<small>{choices[row.name]===row.choice?'Disposition verified':'Review the classification'}</small>}
    </label>)}</div>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(ready)}}>Review repository release contents</button>
    {ran&&<Feedback title={ready?'Repository hygiene verified':'Repository contents need review'} tone={ready?'trusted':'pending'}>
      Rotate exposed credentials, investigate scope and coordinate cleanup. Reproducible artifacts and restricted data have different destinations.
    </Feedback>}
  </div>
}

const candidates=[
  {id:'green',label:'Candidate A · unit tests green',environment:'Verified',migration:'Existing upgrade unverified',tests:'Required integration skipped',hygiene:'Reviewed'},
  {id:'leaked',label:'Candidate B · tests passed',environment:'Verified',migration:'Clean and upgrade verified',tests:'Required checks passed',hygiene:'Credential containment unresolved'},
  {id:'ready',label:'Candidate C · evidence reconciled',environment:'Verified',migration:'Clean and upgrade verified',tests:'Required checks passed',hygiene:'Reviewed and verified'},
] as const
const explanations=[
  {label:'Authentication and authorization',answers:['The issuer grants access; Reports verifies evidence and enforces current ownership.','A valid signature establishes ownership.']},
  {label:'Operational limits and test evidence',answers:['The isolated tests prove their cases; live provider failover remains unperformed.','Passing CI certifies production readiness.']},
] as const
export function ReleaseHandoff({report}:Activity) {
  const [candidate,setCandidate]=useState<(typeof candidates)[number]['id']>('green')
  const [answers,setAnswers]=useState<string[]>([])
  const [reviewed,setReviewed]=useState<string[]>([])
  const [ran,setRan]=useState(false)
  const row=candidates.find(item=>item.id===candidate)!
  const explanationValid=explanations.every((item,i)=>answers[i]===item.answers[0])
  const eligible=candidate==='ready'&&explanationValid
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab routing-case" data-work="delivery-final">
    <LabHeading label="Final delivery board" title="Approve the eligible candidate and explain its limits">
      Inspect all three candidates. The environment, migration, test and repository evidence must refer to one candidate. Compose the technical handoff before simulating eligibility.
    </LabHeading>
    <Switcher label="Release candidate" options={candidates} value={candidate} onChange={v=>{setCandidate(v);setRan(false);report()}}/>
    <dl className="routing-ledger finale-candidate-evidence">{[['Environment',row.environment],['Migration',row.migration],['CI and tests',row.tests],['Repository',row.hygiene]].map(([label,evidence])=><div key={label}><dt>{label}</dt><dd>{evidence}</dd></div>)}</dl>
    <div className="finale-grid">{explanations.map((item,i)=><label key={item.label}>{item.label}<select value={answers[i]??''} onChange={e=>{
      const next=[...answers];next[i]=e.currentTarget.value;setAnswers(next);setRan(false);report()
    }}><option value="">Choose an explanation</option>{item.answers.map(text=><option key={text}>{text}</option>)}</select></label>)}</div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...reviewed,candidate])];setReviewed(next);setRan(true);report(eligible&&next.length===candidates.length)
    }}>Evaluate final release candidate</button>
    {ran&&<Feedback title={eligible?'Eligible for a simulated tag':'Release candidate blocked'} tone={eligible?'trusted':'pending'}>
      {candidate==='green'?'Require upgrade and integration evidence before tagging.':candidate==='leaked'?'Credential containment and release hygiene remain mandatory.':eligible?'The source reference and bounded handoff are suitable for the fixture. A tag identifies a commit.':'Supply an accurate technical explanation and name the unperformed live verification.'}
    </Feedback>}
  </div>
}
