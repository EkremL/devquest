import { useState } from 'react'
import { Database, Fingerprint, Network, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './architecture-synthesis-lab.css'
import './release-architecture-lab.css'

type Activity = {report:ReportActivity}
const cases=[{id:'owner',label:'Verified report owner'},{id:'other',label:'Verified non-owner'},{id:'invalid',label:'Invalid credential'}] as const
export function ReleaseBoundaryAudit({report}:Activity) {
  const [active,setActive]=useState<(typeof cases)[number]['id']>('owner')
  const [verifier,setVerifier]=useState(false)
  const [ownership,setOwnership]=useState(false)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=!verifier?'Credential policy unverified':active==='invalid'?'Credential rejected':!ownership?'Record control is a blocker':active==='other'?'Non-owner denied':'Authorized read verified'
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab release-lab" data-work="release-audit">
    <LabHeading label="Release candidate trust map" title="Prove both boundaries on the protected Reports path">
      A deployed candidate has route policy and a record store. Require trusted credential validation and current ownership. Exercise the owner, non-owner and invalid-credential requests.
    </LabHeading>
    <Switcher label="Release request fixture" options={cases} value={active} onChange={v=>{setActive(v);setRan(false);report()}}/>
    <TechnicalPath label="Candidate security boundaries" nodes={[
      {id:'client',label:'Client ingress',value:'Send protected request',icon:Network,tone:'identity'},
      {id:'verify',label:'Authentication',value:!ran?'Pending':!verifier?'Evidence missing':active==='invalid'?'Rejected':'Verified',icon:Fingerprint,tone:!ran?'quiet':verifier&&active!=='invalid'?'trusted':'rejected',boundary:true},
      {id:'policy',label:'Resource policy',value:!ran?'Pending':!verifier||active==='invalid'?'Skipped':!ownership?'No verified policy':active==='other'?'Denied':'Owner verified',icon:ShieldCheck,tone:ran&&verifier&&active==='owner'&&ownership?'trusted':'quiet'},
      {id:'data',label:'Record store',value:ran&&result==='Authorized read verified'?'Read permitted':'No protected effect recorded',icon:Database,tone:'quiet',boundary:true},
    ]}/>
    <fieldset className="routing-controls"><legend>Required trust evidence</legend>
      <label><input type="checkbox" checked={verifier} onChange={e=>{setVerifier(e.currentTarget.checked);setRan(false);report()}}/> Require verified signature, issuer, recipient and validity</label>
      <label><input type="checkbox" checked={ownership} onChange={e=>{setOwnership(e.currentTarget.checked);setRan(false);report()}}/> Enforce current report ownership</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{
      const next=verifier&&ownership?[...new Set([...seen,active])]:seen
      setSeen(next);setRan(true);report(next.length===cases.length&&verifier&&ownership)
    }}>Run boundary evidence</button>
    {ran&&<Feedback title={result} tone={result==='Authorized read verified'?'trusted':'pending'}>Confirm the requested access, each denial, and whether the protected operation ran.</Feedback>}
  </div>
}

export function ReleaseLifecycleBench({report}:Activity) {
  const [minutes,setMinutes]=useState(15)
  const [rotate,setRotate]=useState(false)
  const [custody,setCustody]=useState(false)
  const [ran,setRan]=useState(false)
  const enough=minutes<=5&&rotate&&custody
  return <div className="mx-canvas browser-boundary-lab routing-lab release-lab" data-work="release-lifecycle">
    <LabHeading label="Credential lifetime budget" title="Meet a five-minute exposure budget for existing grants">
      Under this fixture’s local verification and zero clock tolerance, disabling renewal alone cannot end an access grant. Evaluate expiry separately from the refresh transaction and secret custody.
    </LabHeading>
    <label htmlFor="release-minutes">Access grant lifetime · {minutes} minutes</label>
    <input id="release-minutes" type="range" min="1" max="20" value={minutes} onChange={e=>{setMinutes(e.currentTarget.valueAsNumber);setRan(false);report()}}/>
    <fieldset className="routing-controls"><legend>Lifecycle requirements</legend>
      <label><input type="checkbox" checked={rotate} onChange={e=>{setRotate(e.currentTarget.checked);setRan(false);report()}}/> Rotate renewal credentials transactionally and record revocation</label>
      <label><input type="checkbox" checked={custody} onChange={e=>{setCustody(e.currentTarget.checked);setRan(false);report()}}/> Keep signing material in controlled storage with rotation ownership</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(enough)}}>Evaluate lifecycle budget</button>
    {ran&&<dl className="routing-ledger">
      <div><dt>Existing token expiration</dt><dd>{minutes} minute worst case in this model</dd></div>
      <div><dt>Renewal after revocation</dt><dd>{rotate?'Withheld by refresh policy':'Revocation handling unresolved'}</dd></div>
      <div><dt>Signing key custody</dt><dd>{custody?'Controlled and assigned':'Custody evidence missing'}</dd></div>
    </dl>}
    {ran&&<Feedback title={enough?'Lifecycle requirements satisfied':'Lifecycle review has blockers'} tone={enough?'trusted':'pending'}>A production time budget needs explicit validity, clock tolerance, and renewal failure assumptions.</Feedback>}
  </div>
}

const outageCases=[{id:'warm',label:'Verification material retained'},{id:'cold',label:'Required verification material missing'},{id:'data',label:'Ownership store unavailable'}] as const
export function ResiliencePrivacyReview({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof outageCases)[number]['id']>('warm')
  const [redact,setRedact]=useState(false)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=fixture==='warm'?'Verification proceeds to local policy':fixture==='cold'?'Credential verification unavailable':'Current ownership unavailable'
  return <div className="mx-canvas browser-boundary-lab routing-lab release-lab" data-work="release-resilience">
    <LabHeading label="Operational review" title="Respond to dependency failures without exposing credential data">
      The verification source is offline in the first two fixtures. In the third, verification works but Reports cannot read current ownership. Check every case with redacted diagnostics.
    </LabHeading>
    <Switcher label="Operational condition" options={outageCases} value={fixture} onChange={v=>{setFixture(v);setRan(false);report()}}/>
    <label><input type="checkbox" checked={redact} onChange={e=>{setRedact(e.currentTarget.checked);setRan(false);report()}}/> Keep only correlation and decision category</label>
    <button type="button" className="primary-button" onClick={()=>{
      const next=redact?[...new Set([...seen,fixture])]:seen
      setSeen(next);setRan(true);report(redact&&next.length===outageCases.length)
    }}>Run operational scenario</button>
    {ran&&<p className="routing-note">{redact?'Trace fixture-17 · decision category recorded':'Diagnostic redaction unresolved · sensitive details omitted from this fixture'}</p>}
    {ran&&<Feedback title={result} tone={redact&&fixture==='warm'?'trusted':'pending'}>Proceed only with required evidence. Restore dependencies under the existing policy and assess sanitized evidence separately.</Feedback>}
  </div>
}

const records=[
  {id:'test',label:'Passing owner test',expected:'Gap',detail:'Mocked principal and one passing owner check. The actual verifier and non-owner path were not exercised.'},
  {id:'runtime',label:'Isolated negative regression',expected:'Scoped evidence',detail:'Invalid credential and verified non-owner both stop before the record effect under the declared fixture.'},
  {id:'dependency',label:'Dependency inventory',expected:'Gap',detail:'Direct versions recorded. No resolved transitive inventory or applicability triage for current advisories.'},
  {id:'verify',label:'Reviewed dependency evidence',expected:'Scoped evidence',detail:'Resolved versions reviewed against approved advisories. An accountable reviewer and a recheck date are recorded.'},
] as const
export function ReleaseEvidenceReview({report}:Activity) {
  const [active,setActive]=useState<(typeof records)[number]['id']>('test')
  const [category,setCategory]=useState('')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=records.find(item=>item.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab release-lab" data-work="release-evidence">
    <LabHeading label="Evidence ledger" title="Determine what each release artifact establishes">
      Classify all four synthetic records. This inventory makes no current vulnerability claim.
    </LabHeading>
    <Switcher label="Release evidence record" options={records} value={active} onChange={v=>{setActive(v);setCategory('');setRan(false);report()}}/>
    <p className="routing-note">{row.detail}</p>
    <label>Evidence decision<select value={category} onChange={e=>{setCategory(e.currentTarget.value);setRan(false);report()}}>
      <option value="">Choose a result</option><option>Gap</option><option>Scoped evidence</option>
    </select></label>
    <button type="button" className="primary-button" disabled={!category} onClick={()=>{
      const next=category===row.expected?[...new Set([...seen,active])]:seen
      setSeen(next);setRan(true);report(next.length===records.length)
    }}>Record release evidence</button>
    {ran&&<Feedback title={category===row.expected?'Evidence classified':'Evidence decision needs revision'} tone={category===row.expected?'trusted':'pending'}>
      A passed test establishes its actual scope. Dependency versions require inventory and applicability review.
    </Feedback>}
  </div>
}

const gates=['Verify trust and authorization denials','Verify expiry, refresh and signing custody','Verify minimized diagnostics and failure handling','Record negative tests and reviewed dependency evidence'] as const
export function ReleaseDecisionConsole({report}:Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [scope,setScope]=useState<'base'|'optional'>('base')
  const [accepted,setAccepted]=useState(false)
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const blocked=selected.length<gates.length||scope==='optional'&&!accepted
  const result=blocked?'Release blocked':scope==='optional'?'Conditional release only':'Modeled release requirements satisfied'
  return <div className="mx-canvas browser-boundary-lab routing-lab release-lab routing-case" data-work="release-final">
    <LabHeading label="Release decision board" title="Stop on missing evidence and bound any accepted limitation">
      Evaluate blocked, ready and conditional cases. An optional provider path is unverified and may be deferred only if disabled, scoped out and tracked by the release owner. Core access and safety gates are mandatory.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Core gates</legend>{gates.map(gate=><label key={gate}><input type="checkbox" checked={selected.includes(gate)} onChange={e=>{
      setSelected(e.currentTarget.checked?[...selected,gate]:selected.filter(item=>item!==gate));setShown(false);report()
    }}/>{gate}</label>)}</fieldset>
    <Switcher label="Deployment scope" options={[{id:'base',label:'Core release only'},{id:'optional',label:'Review optional provider path'}]} value={scope} onChange={v=>{setScope(v);setShown(false);report()}}/>
    {scope==='optional'&&<label><input type="checkbox" checked={accepted} onChange={e=>{setAccepted(e.currentTarget.checked);setShown(false);report()}}/> Disable the optional path and record the owner and expiry of the deferral</label>}
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setShown(true);report(next.length===3)
    }}>Issue release decision</button>
    {shown&&<dl className="routing-ledger">
      <div><dt>Core blockers</dt><dd>{gates.filter(gate=>!selected.includes(gate)).join(' · ')||'No gaps in the fictional core evidence set'}</dd></div>
      <div><dt>Deferred verification</dt><dd>{scope==='base'?'Outside the core release':accepted?'Optional path disabled and follow-up assigned':'Optional path not yet bounded'}</dd></div>
    </dl>}
    {shown&&<Feedback title={result} tone={blocked?'pending':'trusted'}>This evidence-based outcome applies to the fictional scope and declared policy.</Feedback>}
  </div>
}
