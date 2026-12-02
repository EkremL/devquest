import { useState } from 'react'
import { Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'
import './configuration-repair-lab.css'

type Activity = { report: ReportActivity }
type Check = { name: string; expected: string; actual: string }
function EvidenceTable({ rows }: { rows: Check[] }) {
  return <table className="repair-table">
    <thead><tr><th scope="col">Fixture</th><th scope="col">Expected</th><th scope="col">Observed</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.name} data-pass={row.expected === row.actual}>
      <th scope="row">{row.name}</th><td>{row.expected}</td><td>{row.actual}</td>
    </tr>)}</tbody>
  </table>
}

export function RequestPolicyRepair({ report }: Activity) {
  const [narrow, setNarrow] = useState(false)
  const [role, setRole] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [shown, setShown] = useState(false)
  const rule = !narrow ? 'API-wide deny' : !role ? 'Report rule · wrong stored authority mapping' : 'Report rule · ROLE_REVIEWER required'
  return <div className="mx-canvas browser-boundary-lab repair-lab" data-work="repair-policy">
    <LabHeading label="Policy regression bench" title="Restore report access without widening it">
      This API admits reviewers to the report GET. Draft paths and callers without the role must remain denied. Change one setting and compare the fixtures.
    </LabHeading>
    <fieldset className="repair-controls"><legend>Reviewed changes</legend>
      <label><input type="checkbox" checked={narrow} onChange={e => {setNarrow(e.currentTarget.checked);setShown(false);report()}}/> Put report rule before the API-wide deny</label>
      <label><input type="checkbox" checked={role} onChange={e => {setRole(e.currentTarget.checked);setShown(false);report()}}/> Map reviewers to ROLE_REVIEWER</label>
      <label><input type="checkbox" checked={fallback} onChange={e => {setFallback(e.currentTarget.checked);setShown(false);report()}}/> Declare an explicit deny fallback</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={() => {setShown(true);report(narrow && role && fallback)}}>Run policy fixtures</button>
    {shown && <>
      <p>Selected for report GET <strong>{rule}</strong></p>
      <EvidenceTable rows={[
        {name:'Reviewer · report',expected:'200',actual:narrow && role?'200':'403'},
        {name:'Signed in · no role',expected:'403',actual:'403'},
        {name:'Unmapped route · signed in',expected:'403',actual:'403'},
        {name:'Baseline policy review',expected:'Explicit deny',actual:fallback?'Explicit deny':'Implicit library behavior'},
      ]}/>
      <Feedback title={narrow && role && fallback?'Policy fixtures agree':'Policy review incomplete'} tone={narrow && role && fallback?'trusted':'pending'}>
        A passing allowed case and stable denials prove different things. The explicit fallback also records the policy for future routes.
      </Feedback>
    </>}
  </div>
}

const evidence = [
  {id:'missing',label:'No verified identity'},
  {id:'rejected',label:'Verification rejected'},
  {id:'verified',label:'Verification accepted'},
] as const
export function VerifiedContextRepair({ report }: Activity) {
  const [fixture,setFixture] = useState<(typeof evidence)[number]['id']>('missing')
  const [ready,setReady] = useState(false)
  const [installed,setInstalled] = useState(false)
  const [ran,setRan] = useState(false)
  const [seen,setSeen] = useState<string[]>([])
  const admitted = fixture === 'verified' && ready && installed
  return <div className="mx-canvas browser-boundary-lab repair-lab" data-work="repair-context">
    <LabHeading label="Security context trace" title="Find where verified identity disappears">
      The request can establish identity only after verification. Run all three evidence fixtures with both repairs applied.
    </LabHeading>
    <Switcher label="Evidence verdict" options={evidence} value={fixture} onChange={v=>{setFixture(v);setRan(false);report()}}/>
    <fieldset className="repair-controls"><legend>Context handoff</legend>
      <label><input type="checkbox" checked={ready} onChange={e=>{setReady(e.currentTarget.checked);setRan(false);report()}}/> Finish authentication before authorization</label>
      <label><input type="checkbox" checked={installed} onChange={e=>{setInstalled(e.currentTarget.checked);setRan(false);report()}}/> Publish only verified identity in the context</label>
    </fieldset>
    <TechnicalPath label="Evidence-to-context handoff" nodes={[
      {id:'proof',label:'Verifier',value:ran?evidence.find(row=>row.id===fixture)!.label:'Ready',icon:Fingerprint,tone:ran&&fixture==='rejected'?'rejected':'quiet'},
      {id:'context',label:'SecurityContext',value:ran?(admitted?'Verified principal published':fixture==='verified'&&!ready?'Verification finished too late':'No verified identity at decision'):'Ready',icon:LockKeyhole,tone:admitted&&ran?'identity':'quiet',boundary:true},
      {id:'policy',label:'Request policy',value:ran?(admitted?'Grant fixture authority':'Denied by fixture contract'):'Ready',icon:ShieldCheck,tone:admitted&&ran?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=ready&&installed?[...new Set([...seen,fixture])]:seen
      setSeen(next);setRan(true);report(next.length===evidence.length && ready && installed)
    }}>Run context trace</button>
    {ran&&<Feedback title={admitted?'Verified context consumed':fixture==='verified'?'Context handoff failed':'No authenticated identity granted'} tone={admitted?'trusted':'pending'}>
      {admitted?'The identity carries verified, server-derived authority at the right decision point.':'A verification result alone is insufficient if the context is missing at policy time. Rejected evidence must never establish an identity.'}
    </Feedback>}
  </div>
}

const artifacts=[
  {id:'password',label:'Password representation'},
  {id:'key',label:'Public key representation'},
  {id:'claims',label:'JWT validation record'},
] as const
const descriptions={
  password:{seen:'Stored label {bcrypt} · verifier inventory has no bcrypt delegate',fix:'Configure the matching password verifier',why:'Use a precisely configured adaptive verifier for the stored representation. Encoding another copy can use a different salt.'},
  key:{seen:'Configured certificate · consumer expects X.509 SubjectPublicKeyInfo',fix:'Load and validate the trusted public key format',why:'Text encoding, ASN.1 structure and key trust are separate. Parse the approved format and verify with the configured key.'},
  claims:{seen:'Payload parsed · trusted signature and claim policy not yet verified',fix:'Require trusted signature and claim validation',why:'Only use claims after the configured decoder checks trust, validity and intended use.'},
}
export function CredentialConfigInspector({ report }: Activity) {
  const [kind,setKind] = useState<(typeof artifacts)[number]['id']>('password')
  const [checked,setChecked] = useState(false)
  const [fixed,setFixed] = useState<string[]>([])
  const selected = descriptions[kind]
  return <div className="mx-canvas browser-boundary-lab repair-lab" data-work="repair-artifacts">
    <LabHeading label="Representation inspector" title="Separate what was parsed from what was verified">
      Inspect each fictional artifact and apply its corresponding verifier repair. This diagnostic handles metadata only.
    </LabHeading>
    <Switcher label="Artifact under review" options={artifacts} value={kind} onChange={v=>{setKind(v);setChecked(false);report()}}/>
    <div className="repair-evidence"><code>{selected.seen}</code><p>{fixed.length} of 3 diagnostics resolved</p></div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...fixed,kind])]
      setFixed(next);setChecked(true);report(next.length===artifacts.length)
    }}>{selected.fix}</button>
    {checked&&<Feedback title="Verification requirement restored" tone="trusted">{selected.why}</Feedback>}
  </div>
}

export function BrowserPolicyReview({ report }: Activity) {
  const [cors,setCors] = useState(false)
  const [csrf,setCsrf] = useState(false)
  const [ran,setRan] = useState(false)
  return <div className="mx-canvas browser-boundary-lab repair-lab" data-work="repair-browser">
    <LabHeading label="Browser contract" title="Review the cookie-bound report editor">
      Its browser sends session cookies automatically on eligible requests. Validate the approved origin and keep a separate proof for state changes.
    </LabHeading>
    <fieldset className="repair-controls"><legend>Browser-facing policies</legend>
      <label><input type="checkbox" checked={cors} onChange={e=>{setCors(e.currentTarget.checked);setRan(false);report()}}/> Restrict origins, methods and headers to editor needs</label>
      <label><input type="checkbox" checked={csrf} onChange={e=>{setCsrf(e.currentTarget.checked);setRan(false);report()}}/> Require CSRF proof for the session-cookie write</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(cors&&csrf)}}>Review browser contracts</button>
    {ran&&<EvidenceTable rows={[
      {name:'Approved origin · preflight',expected:'Allowed',actual:'Allowed'},
      {name:'Origin policy review',expected:'Scoped',actual:cors?'Scoped':'Scope unverified'},
      {name:'POST without proof',expected:'403',actual:csrf?'403':'Contract unverified'},
      {name:'POST with proof and authority',expected:'200',actual:'200'},
    ]}/>}
    {ran&&<Feedback title={cors&&csrf?'Browser contracts verified':'Browser contracts incomplete'} tone={cors&&csrf?'trusted':'pending'}>
      CORS governs whether the browser can proceed with or expose a cross-origin exchange. CSRF protection checks the state-changing request independently.
    </Feedback>}
  </div>
}

const criteria=[
  {id:'identity',label:'Establish identity only from verified evidence'},
  {id:'contract',label:'Send a challenge for missing identity and 403 for denied authority'},
  {id:'fallback',label:'Retain the denial for unmapped routes'},
] as const
export function ConfigurationRegression({ report }: Activity) {
  const [changes,setChanges] = useState<string[]>([])
  const [ran,setRan] = useState(false)
  const all = changes.length===criteria.length
  return <div className="mx-canvas browser-boundary-lab repair-lab repair-case" data-work="repair-regression">
    <LabHeading label="Release review" title="Decide whether the repaired API can ship">
      The editor’s success-only test passes. The evidence shows a missing entry-point challenge, incomplete credential verification, and an implicit fallback. Run the wider matrix.
    </LabHeading>
    <fieldset className="repair-controls"><legend>Release repairs</legend>
      {criteria.map(item=><label key={item.id}><input type="checkbox" checked={changes.includes(item.id)} onChange={e=>{
        setChanges(e.currentTarget.checked?[...changes,item.id]:changes.filter(id=>id!==item.id));setRan(false);report()
      }}/>{item.label}</label>)}
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(all)}}>Run release regression</button>
    {ran&&<EvidenceTable rows={[
      {name:'Authorized reviewer',expected:'200',actual:'200'},
      {name:'Missing identity',expected:'401 + challenge',actual:changes.includes('contract')?'401 + challenge':'403 · wrong contract'},
      {name:'Rejected verification',expected:'Never authenticated',actual:changes.includes('identity')?'Never authenticated':'Identity evidence unverified'},
      {name:'Insufficient authority',expected:'403',actual:'403'},
      {name:'Unmapped route',expected:'Denied explicitly',actual:changes.includes('fallback')?'Denied explicitly':'Explicit fallback missing'},
    ]}/>}
    {ran&&<Feedback title={all?'Release regression passed':'Do not ship this configuration'} tone={all?'trusted':'pending'}>
      {all?'The allowed request, challenge, authenticated denial, rejected evidence and fallback now meet the stated policy.':'One passing request alone misses a failure of the security contract. Match each observed row to its expected evidence.'}
    </Feedback>}
  </div>
}
