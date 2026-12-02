import { useState } from 'react'
import { Fingerprint, GitBranch, Route, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'
import './spring-debug-lab.css'

type Activity = { report: ReportActivity }
const traces = [
  { id:'missing',label:'No session identity',values:['API chain selected','Anonymous context','Entry point selected','Skipped'],end:3,status:'401 · Entry point' },
  { id:'rejected',label:'Invalid Basic credentials',values:['API chain selected','Provider rejected proof','Skipped','Skipped'],end:2,status:'401 · Basic authentication entry point' },
  { id:'denied',label:'Signed in without authority',values:['API chain selected','Session principal restored','report:read is absent','Skipped'],end:3,status:'403 · Access denied handler' },
  { id:'success',label:'Signed in with authority',values:['API chain selected','Session principal restored','report:read matched','Report returned'],end:4,status:'200 · Controller reached' },
] as const
const traceNodes = [
  {id:'chain', label:'FilterChainProxy', icon:GitBranch},
  {id:'identity', label:'Authentication', icon:Fingerprint},
  {id:'policy', label:'AuthorizationFilter', icon:ShieldCheck},
  {id:'handler', label:'Controller', icon:Route},
]

export function SecurityDecisionTrace({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof traces)[number]['id']>('missing')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const row=traces.find(item=>item.id===fixture)!
  return <div className="mx-canvas browser-boundary-lab debug-lab" data-work="debug-trace">
    <LabHeading label="Request trace" title="Find the last component that handled the request">
      Replay four synthetic requests. The blue path shows work performed and dimmed nodes show stages that were skipped.
    </LabHeading>
    <Switcher label="Request fixture" options={traces} value={fixture} onChange={next=>{setFixture(next);setStep(0);report()}}/>
    <TechnicalPath label="Grouped Spring Security decisions" nodes={traceNodes.map((node,index)=>({
      ...node,value:step>index?row.values[index]:step===row.end?'Skipped':'Pending',
      tone:step<=index?'quiet':index+1===row.end&&fixture!=='success'?'rejected':'identity',boundary:index===2,
    }))}/>
    <button type="button" className="primary-button" disabled={step===row.end} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===row.end?[...new Set([...seen,fixture])]:seen
      setStep(nextStep);setSeen(next);report(next.length===traces.length)
    }}>Advance request trace</button>
    {step===row.end&&<Feedback title={row.status} tone={fixture==='success'?'trusted':'pending'}>
      {fixture==='missing'?'An anonymous authorization denial leads to the configured entry point.':fixture==='rejected'?'The authentication filter handles its failure. Request authorization is never reached.':fixture==='denied'?'The policy ran with an authenticated principal. Inspect the exact granted authorities.':'The configured rule admitted the request, and the controller returned its fixture response.'}
    </Feedback>}
  </div>
}

const orders=[{id:'specific',label:'Specific first'},{id:'broad',label:'General first'}] as const
type Order=(typeof orders)[number]['id']
export function SecurityMatcherBench({report}:Activity) {
  const [chain,setChain]=useState<Order>('broad')
  const [rule,setRule]=useState<Order>('broad')
  const [checked,setChecked]=useState(false)
  const [covered,setCovered]=useState<string[]>([])
  const selected=chain==='broad'?'Fallback chain':rule==='broad'?'API chain · general API rule':'API chain · report authority rule'
  return <div className="mx-canvas browser-boundary-lab debug-lab" data-work="debug-match">
    <LabHeading label="Policy routing" title="Separate chain selection from authorization rule order">
      The fixture is GET /api/reports. Inspect each distinct route through two ordered chains and two ordered API rules. General rules in this fixture deny access.
    </LabHeading>
    <div className="debug-panels">
      <section><h4>Chain candidates</h4><Switcher label="Chain order" options={orders} value={chain}
        onChange={next=>{setChain(next);setChecked(false);report()}}/><code>{chain==='specific'?'/api/** → fallback':'fallback → /api/**'}</code></section>
      <section><h4>API rule candidates</h4><Switcher label="Rule order" options={orders} value={rule}
        onChange={next=>{setRule(next);setChecked(false);report()}}/><code>{rule==='specific'?'reports rule → API-wide deny':'API-wide deny → reports rule'}</code></section>
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...covered,selected])]
      setCovered(next);setChecked(true);report(next.length===3)
    }}>Resolve matching policy</button>
    {checked&&<Feedback title={selected} tone={chain==='specific'&&rule==='specific'?'trusted':'pending'}>
      {chain==='broad'?'The fallback matches first. No rule in the API chain is evaluated.':rule==='broad'?'The API chain is active, but its first matching rule owns the decision.':'The intended chain and rule both match. The rule then evaluates the granted authority.'}
    </Feedback>}
  </div>
}

const placements=[{id:'early',label:'Before fixture authentication'},{id:'middle',label:'Before authorization'},{id:'late',label:'After authorization'}] as const
const decisions=[{id:'denied',label:'Deny request'},{id:'allowed',label:'Grant request'}] as const
export function FilterObservationBench({report}:Activity) {
  const [placement,setPlacement]=useState<(typeof placements)[number]['id']>('early')
  const [decision,setDecision]=useState<(typeof decisions)[number]['id']>('denied')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const visited=placement!=='late'||decision==='allowed'
  const result=!visited?'Observation skipped':placement==='early'?'Observed before authentication':'Observed established fixture identity'
  const moments=['Fixture authentication','Authorization']
  const labels=[...moments]
  labels.splice(placements.findIndex(choice=>choice.id===placement),0,'Read-only observer')
  return <div className="mx-canvas browser-boundary-lab debug-lab" data-work="debug-filter">
    <LabHeading label="Filter bench" title="Place an observer where its evidence is meaningful">
      Move the diagnostic filter, then compare denied and granted execution. The fixture authenticates before authorizing and never lets the observer change a decision.
    </LabHeading>
    <Switcher label="Observation point" options={placements} value={placement} onChange={next=>{setPlacement(next);setChecked(false);report()}}/>
    <Switcher label="Authorization decision" options={decisions} value={decision} onChange={next=>{setDecision(next);setChecked(false);report()}}/>
    <TechnicalPath label="Ordered filter fixture" nodes={labels.map(label=>({
      id:label,label,icon:label==='Read-only observer'?Route:label==='Authorization'?ShieldCheck:Fingerprint,
      value:!checked?'Ready':label==='Read-only observer'?result:label==='Authorization'?(decision==='denied'?'Request stopped':'Forwarded'):'Principal established',
      tone:!checked?'quiet':label==='Authorization'&&decision==='denied'?'rejected':label==='Read-only observer'&&!visited?'quiet':'identity',
    }))}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])]
      setSeen(next);setChecked(true);report(next.length===3)
    }}>Run observation trace</button>
    {checked&&<Feedback title={result} tone={visited&&placement!=='early'?'trusted':'pending'}>
      {!visited?'Authorization terminated the request before it could reach the observer.':placement==='early'?'Authentication has yet to run in this fixture, so this observation cannot diagnose the later identity.':'Only record safe metadata from the established identity. The observer cannot grant authorization.'}
    </Feedback>}
  </div>
}

const browserCases=[{id:'options',label:'OPTIONS preflight'},{id:'post',label:'Authenticated POST'}] as const
export function BrowserEvidenceDesk({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof browserCases)[number]['id']>('options')
  const [trustedCors,setTrustedCors]=useState(false)
  const [csrfProof,setCsrfProof]=useState(false)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const repaired=fixture==='options'?trustedCors:csrfProof
  const results=fixture==='options'?(trustedCors?'Preflight accepted':'Preflight rejected'):(csrfProof?'POST accepted':'POST rejected by CsrfFilter')
  return <div className="mx-canvas browser-boundary-lab debug-lab" data-work="debug-browser">
    <LabHeading label="HTTP evidence desk" title="Find which browser security check stopped the workflow">
      These are independent request fixtures. Compare recorded headers, decision points, and responsible configuration without sending traffic.
    </LabHeading>
    <Switcher label="HTTP record" options={browserCases} value={fixture} onChange={next=>{setFixture(next);setRan(false);report()}}/>
    <div className="debug-panels">
      <section><h4>Recorded request</h4><code>{fixture==='options'?'OPTIONS /api/reports · Origin: https://console.example · requested method: POST':'POST /api/reports · known session · report:write granted'}</code></section>
      <section><h4>Controlled repair</h4>{fixture==='options'?
        <label><input type="checkbox" checked={trustedCors} onChange={e=>{setTrustedCors(e.currentTarget.checked);setRan(false);report()}}/> Apply scoped CORS policy before authentication</label>:
        <label><input type="checkbox" checked={csrfProof} onChange={e=>{setCsrfProof(e.currentTarget.checked);setRan(false);report()}}/> Attach the expected CSRF proof</label>}</section>
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,fixture+repaired])]
      setSeen(next);setRan(true);report(next.length===4)
    }}>Inspect browser evidence</button>
    {ran&&<Feedback title={results} tone={repaired?'trusted':'pending'}>
      {fixture==='options'?(trustedCors?'The explicit policy accepts this origin and method. The actual request is evaluated separately.':'Inspect the configured origin, method, and CORS placement. A preflight does not carry the application session.'):
        csrfProof?'The CSRF check passes and the pre-authorized test principal reaches the controller.':'Valid session authentication and authority do not supply the separate CSRF proof.'}
    </Feedback>}
  </div>
}

const incidentEvidence=[
  { id:'status',label:'Response summary',text:'403 · completion recorded at authorization · controller skipped' },
  { id:'chain',label:'Chain trace',text:'reportsApi selected · rule reports-read matched · authentication restored' },
  { id:'principal',label:'Principal summary',text:'account fixture-17 · granted REPORT_READ · expected report:read' },
] as const
const changes=[{id:'mapper',label:'Correct the trusted authority mapping'},{id:'cors',label:'Change the allowed origin'},{id:'filter',label:'Move the audit observer'}] as const
export function DebugIncidentReview({report}:Activity) {
  const [evidence,setEvidence]=useState<(typeof incidentEvidence)[number]['id']>('status')
  const [read,setRead]=useState<string[]>([])
  const [repair,setRepair]=useState<(typeof changes)[number]['id']>('filter')
  const [redacted,setRedacted]=useState(false)
  const [bounded,setBounded]=useState(false)
  const [checked,setChecked]=useState(false)
  const success=read.length===3&&repair==='mapper'&&redacted&&bounded
  return <div className="mx-canvas browser-boundary-lab debug-lab debug-case" data-work="debug-final">
    <LabHeading label="Incident review" title="Restore the intended permission and keep secrets out of evidence">
      Review the three evidence records, choose a targeted repair, and submit a safe plan. The application uses exact authority matching.
    </LabHeading>
    <Switcher label="Evidence record" options={incidentEvidence} value={evidence} onChange={next=>{setEvidence(next);setChecked(false);report()}}/>
    <div className="debug-record"><code>{incidentEvidence.find(row=>row.id===evidence)!.text}</code>
      <button type="button" onClick={()=>{setRead([...new Set([...read,evidence])]);setChecked(false);report()}}>Record evidence</button>
    </div>
    <p aria-live="polite">{read.length} of 3 evidence records reviewed</p>
    <Switcher label="Repair candidate" options={changes} value={repair} onChange={next=>{setRepair(next);setChecked(false);report()}}/>
    <fieldset className="debug-plan"><legend>Diagnostic handling</legend>
      <label><input type="checkbox" checked={redacted} onChange={e=>{setRedacted(e.currentTarget.checked);setChecked(false);report()}}/> Keep only sanitized event metadata</label>
      <label><input type="checkbox" checked={bounded} onChange={e=>{setBounded(e.currentTarget.checked);setChecked(false);report()}}/> Restore normal log levels after the reproduction</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(success)}}>Review diagnostic plan</button>
    {checked&&<Feedback title={success?'Incident resolved safely':'Diagnostic plan needs work'} tone={success?'trusted':'pending'}>
      {success?'The trusted mapping now supplies the exact authority. Confirm allowed and denied fixtures and retain only sanitized evidence.':read.length<3?'Correlate the response, chain trace, and principal summary before choosing a repair.':repair!=='mapper'?'Authentication and routing already succeeded. The first failing boundary is exact authority matching.':'Limit what leaves the workbench and return logging to normal after the bounded investigation.'}
    </Feedback>}
  </div>
}
