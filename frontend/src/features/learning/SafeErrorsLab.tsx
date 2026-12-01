import { useState } from 'react'
import { Braces, ClipboardList, Database, Filter, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './safe-errors-lab.css'

type Activity = { report: ReportActivity }
const drafts=[
  {id:'padded',label:'Padded title',title:'  Release notes  '},
  {id:'blank',label:'Whitespace only',title:'   '},
  {id:'boundary',label:'Length limit',title:'Weekly deployment notes!'},
  {id:'long',label:'Over the limit',title:'Weekly deployment notes!!'},
] as const

export function ValidationPipeline({ report }: Activity) {
  const [draft,setDraft]=useState<(typeof drafts)[number]['id']>('padded')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const source=drafts.find(item=>item.id===draft)!.title
  const canonical=source.trim().normalize('NFC')
  const valid=canonical.length>=1&&canonical.length<=24
  return <div className="mx-canvas browser-boundary-lab validation-lab" data-work="safe-pipeline">
    <LabHeading label="Command pipeline" title="Validate the value the application will actually write">
      Trace all four title fixtures. This field strips surrounding whitespace, normalizes Unicode to NFC, then requires 1–24 UTF-16 code units and a nonblank value. The fixtures use ASCII spaces.
    </LabHeading>
    <Switcher label="Incoming title fixture" value={draft} options={drafts} onChange={next=>{setDraft(next);setStep(0);report()}}/>
    <TechnicalPath label="Input to validated command" nodes={[
      {id:'input',label:'Incoming title',value:JSON.stringify(source),icon:Braces,tone:'identity'},
      {id:'normalization',label:'Declared normalization',value:step>=1?JSON.stringify(canonical):'Awaiting transformation',icon:Filter,tone:step>=1?'identity':'quiet',boundary:true},
      {id:'validation',label:'Command validation',value:step===2?`${canonical.length} units · ${valid?'accepted':'rejected'}`:'Awaiting validation',icon:ShieldCheck,tone:step===2?valid?'trusted':'rejected':'quiet'},
    ]}/>
    <button type="button" className="primary-button" disabled={step===2} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===2?[...new Set([...seen,draft])]:seen
      setStep(nextStep);setSeen(next);report(next.length===drafts.length)
    }}>Advance command check</button>
    {step===2&&<Feedback title={valid?'Command shape accepted':'Command shape rejected'} tone={valid?'trusted':'rejected'}>
      {valid?'The stored representation meets the shape constraint. Authorization and the domain rules still apply.':'Reject this command before any write. Return a field code without repeating rejected input.'}
    </Feedback>}
  </div>
}

const payloadFields=[
  {id:'title',label:'Title',allowed:true},
  {id:'description',label:'Description',allowed:true},
  {id:'relationship',label:'Server-controlled relationship',allowed:false},
  {id:'workflow',label:'Server-controlled workflow state',allowed:false},
] as const
export function WritableProjection({ report }: Activity) {
  const [fields,setFields]=useState<string[]>([])
  const [result,setResult]=useState<boolean|null>(null)
  return <div className="mx-canvas browser-boundary-lab validation-lab" data-work="safe-projection">
    <LabHeading label="Writable DTO" title="Give this edit route only the fields it owns">
      Choose the request DTO fields for editing a report’s text. The service provides relationship and workflow data from authoritative state.
    </LabHeading>
    <div className="validation-projection">
      <div className="boundary-controls">{payloadFields.map(field=><label key={field.id}><input type="checkbox" checked={fields.includes(field.id)} onChange={event=>{
        setFields(event.target.checked?[...fields,field.id]:fields.filter(id=>id!==field.id));setResult(null);report()
      }}/>{field.label}</label>)}</div>
      <div className="validation-code" aria-label="Modeled Java request fields">
        <code>class ReportTextEdit {'{'}</code>
        {payloadFields.filter(field=>fields.includes(field.id)).map(field=><code key={field.id} className="validation-indent">String {field.id};</code>)}
        <code>{'}'}</code>
      </div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const passed=payloadFields.every(field=>fields.includes(field.id)===field.allowed)
      setResult(passed);report(passed)
    }}>Verify writable contract</button>
    {result!==null&&<Feedback title={result?'Writable fields match the route':'Writable contract needs adjustment'} tone={result?'trusted':'pending'}>
      Select both editable text fields only. The mapping must preserve server-owned state independently of JSON parser defaults.
    </Feedback>}
  </div>
}

const categories=[
  {id:'unknown',label:'Unknown login identity',status:401,type:'invalid-credentials',detail:'Unable to authenticate.'},
  {id:'bad-proof',label:'Incorrect proof',status:401,type:'invalid-credentials',detail:'Unable to authenticate.'},
  {id:'denied',label:'Authenticated but denied',status:403,type:'access-denied',detail:'Access to this operation is denied.'},
] as const
export function PublicErrors({ report }: Activity) {
  const [category,setCategory]=useState<(typeof categories)[number]['id']>('unknown')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const incident=categories.find(item=>item.id===category)!
  return <div className="mx-canvas browser-boundary-lab validation-lab" data-work="safe-public">
    <LabHeading label="Response comparison" title="Compare public errors while preserving private distinctions">
      Inspect both failed sign-in cases and the authenticated denial. The two sign-in cases share a public contract. This fictional API uses HTTP Basic and chooses 403 for the authenticated operation denial.
    </LabHeading>
    <Switcher label="Internal outcome" options={categories} value={category} onChange={next=>{setCategory(next);setChecked(false);report()}}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,category])]
      setSeen(next);setChecked(true);report(next.length===categories.length)
    }}>Inspect public response</button>
    {checked&&<div role="status" className="validation-code" aria-label="Public problem detail">
      <code>HTTP {incident.status} · application/problem+json</code>
      {incident.status===401&&<code>WWW-Authenticate: Basic realm="reports"</code>}
      <pre>{JSON.stringify({ type:'https://errors.example.test/'+incident.type,status:incident.status,detail:incident.detail },null,2)}</pre>
      <span>{incident.status===401?'Same public response for both sign-in failures':'An authenticated operation failed authorization'}</span>
    </div>}
  </div>
}

const logs=[
  {id:'req-41',label:'req-41 · validation',status:400,code:'REPORT_INPUT_INVALID'},
  {id:'req-58',label:'req-58 · service error',status:503,code:'DEPENDENCY_UNAVAILABLE'},
  {id:'req-66',label:'req-66 · authorization',status:403,code:'ACTION_DENIED'},
] as const
const publicCases=[{id:'req-41',label:'Report input rejected'},{id:'req-58',label:'Service temporarily unavailable'}] as const
export function SafeErrorCorrelation({ report }: Activity) {
  const [request,setRequest]=useState<(typeof publicCases)[number]['id']>('req-41')
  const [match,setMatch]=useState<(typeof logs)[number]['id']>()
  const [seen,setSeen]=useState<string[]>([])
  const detail=logs.find(log=>log.id===match)
  const matches=detail?.id===request
  return <div className="mx-canvas browser-boundary-lab validation-lab" data-work="safe-correlation">
    <LabHeading label="Support inbox" title="Link a public error to a redacted event">
      Read the server-generated request ID and choose the corresponding diagnostic row for both examples. The rows contain stable internal codes and no raw user values.
    </LabHeading>
    <Switcher label="Public problem fixture" options={publicCases} value={request} onChange={next=>{setRequest(next);setMatch(undefined);report()}}/>
    <div className="validation-ticket"><ClipboardList aria-hidden="true" size={22}/><span>Public correlation ID</span><code>{request}</code></div>
    <div className="lifetime-actions" role="group" aria-label="Restricted diagnostic rows">{logs.map(log=><button type="button" className="secondary-button" key={log.id} onClick={()=>{
      const next=log.id===request?[...new Set([...seen,request])]:seen
      setMatch(log.id);setSeen(next);report(log.id===request&&next.length===publicCases.length)
    }}>{log.label}</button>)}</div>
    {detail&&<Feedback title={matches?'Diagnostic event linked':'Correlation ID differs'} tone={matches?'trusted':'pending'}>
      {matches?`${detail.code} · HTTP ${detail.status}. Keep troubleshooting details in restricted logs.`:'Match the exact server-generated request ID. Similar failures can occur together.'}
    </Feedback>}
  </div>
}

const outcomes=[
  {id:'allow',label:'Verified access',value:'Allowed'},
  {id:'deny',label:'Policy denies access',value:'Denied'},
  {id:'outage',label:'Policy unavailable',value:'Unavailable'},
] as const
export function FailureRelease({ report }: Activity) {
  const [policy,setPolicy]=useState<(typeof outcomes)[number]['id']>('allow')
  const [validated,setValidated]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const writes=validated&&policy==='allow'
  const status=!validated?400:policy==='deny'?403:policy==='outage'?503:200
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab validation-lab" data-work="safe-final">
    <LabHeading label="Failure review" title="Show that denied or unverified requests leave the report untouched">
      Check invalid input first. With valid input, separately test denied, unavailable and allowed authorization. A failed dependency is treated as a controlled service failure in this fictional app.
    </LabHeading>
    <div className="boundary-controls"><label><input type="checkbox" checked={validated} onChange={event=>{setValidated(event.target.checked);change()}}/>Command meets validation constraints</label></div>
    <Switcher label="Authoritative authorization result" options={outcomes} value={policy} onChange={next=>{setPolicy(next);change()}}/>
    <TechnicalPath label="Validation, authorization and write" nodes={[
      {id:'shape',label:'Command',value:validated?'Shape accepted':'Shape invalid',icon:Filter,tone:validated?'trusted':'pending'},
      {id:'decision',label:'Authorization',value:!checked?'Awaiting execution':!validated?'Skipped':outcomes.find(item=>item.id===policy)!.value,icon:ShieldCheck,tone:!checked||!validated?'quiet':policy==='allow'?'trusted':'rejected',boundary:true},
      {id:'write',label:'Report persistence',value:!checked?'Awaiting decision':writes?'One update':'No write',icon:Database,tone:checked&&writes?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,validated?policy:'invalid'])]
      setSeen(next);setChecked(true);report(next.length===4)
    }}>Verify command outcome</button>
    {checked&&<Feedback title={writes?'HTTP 200 · report updated':`HTTP ${status} · report unchanged`} tone={writes?'trusted':'pending'}>
      {writes?'The app validated the command and had an authoritative allow decision.':status===503?'Without an authoritative decision the app performs no write and returns a generic temporary failure.':'The failed check stops the command before any write.'}
    </Feedback>}
  </div>
}
