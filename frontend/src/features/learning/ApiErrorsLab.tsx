import { useState } from 'react'
import { FileText, GitBranch, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './module-three-outcomes.css'

type Activity = { report: ReportActivity }
const problems=[{id:'validation',label:'Invalid field'},{id:'internal',label:'Authorized duplicate'},{id:'public',label:'Public enrollment'}] as const
type ProblemCase=typeof problems[number]['id']
const contracts={
  validation:{status:'400 Bad Request',body:'"fieldCodes": ["invalid-email"]'},
  internal:{status:'409 Conflict',body:'"type": "account-already-registered"'},
  public:{status:'202 Accepted',body:'"status": "request-received"'},
}
export function ProblemResponse({report}:Activity) {
  const [fixture,setFixture]=useState<ProblemCase>('validation')
  const [project,setProject]=useState(false)
  const [shown,setShown]=useState(false)
  const [cases,setCases]=useState<ProblemCase[]>([])
  function clear(){setShown(false);report()}
  const result=project?contracts[fixture]:{status:'400 Bad Request',body:'"message": "[raw internal diagnostic] "'}
  return <div className="mx-canvas m3-lab m3-errors" data-work="errors-validation">
    <LabHeading label="Response workbench" title="One processor reports three incident types">
      Select a public or authorized surface, then compare the old catch-all response with a scoped projection. Verify all three projected responses.
    </LabHeading>
    <Switcher label="Incident fixture" options={problems} value={fixture} onChange={id=>{setFixture(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={project} onChange={e=>{setProject(e.target.checked);clear()}}/> Map to the reviewed contract</label>
    <div className="ir-split m3-result-split">
      <pre className="ir-code" aria-label="Incoming incident facts">{fixture==='validation'?'MVC constraint: email shape':fixture==='internal'?
        'Authorized account management\nNamed identity conflict after rollback':'Deferred public enrollment\nIntake completed; worker disposition is private'}</pre>
      <pre className="ir-code" aria-label="Projected HTTP error">{shown?result.status+'\n{ '+result.body+' }':'Waiting for mapping'}</pre>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=project?[...new Set([...cases,fixture])]:cases
      setCases(next);setShown(true);report(next.length===problems.length)
    }}>Render public contract</button>
    {shown&&<Feedback title={project?'Reviewed response rendered':'Catch-all response rejected'} tone={project?'trusted':'rejected'}>
      {project?(fixture==='public'?'The receipt represents intake and preserves disposition privacy.':
        fixture==='internal'?'The known constraint supports an authorized conflict response.':'The field code helps the caller repair the input.'):
        'The handler emits a single status and copies diagnostic detail across the public boundary.'}
    </Feedback>}
  </div>
}

const rejects=[{id:'invalid',label:'Wrong credential'},{id:'locked',label:'Locked account'},{id:'disabled',label:'Disabled account'}] as const
type RejectCase=typeof rejects[number]['id']
const internal={invalid:'BAD_CREDENTIALS',locked:'ACCOUNT_LOCKED',disabled:'ACCOUNT_DISABLED'}
export function CredentialContracts({report}:Activity) {
  const [fixture,setFixture]=useState<RejectCase>('locked')
  const [neutral,setNeutral]=useState(false)
  const [challenged,setChallenged]=useState(false)
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const ready=neutral&&challenged
  function clear(){setShown(false);report()}
  return <div className="mx-canvas m3-lab m3-errors" data-work="errors-credentials">
    <LabHeading label="Wire comparison" title="Different internal reasons can share the same public contract">
      Inspect the old behavior. Repair the response and Basic challenge, then compare all three rejection fixtures.
    </LabHeading>
    <Switcher label="Credential case" options={rejects} value={fixture} onChange={id=>{setFixture(id);clear()}}/>
    <div className="ir-controls">
      <label><input type="checkbox" checked={neutral} onChange={e=>{setNeutral(e.target.checked);clear()}}/> Use one public credential error</label>
      <label><input type="checkbox" checked={challenged} onChange={e=>{setChallenged(e.target.checked);clear()}}/> Preserve the configured Basic challenge</label>
    </div>
    <div className="ir-split m3-result-split">
      <pre className="ir-code" aria-label="Restricted diagnostic">{shown?'reason='+internal[fixture]:'Waiting for event'}</pre>
      <pre className="ir-code" aria-label="HTTP credential response">{shown?
        '401 Unauthorized\n'+(challenged?'WWW-Authenticate: Basic realm="fixture"\n':'')+(neutral?'Sign-in failed':internal[fixture]):
        'Waiting for response'}</pre>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,ready?fixture:'old'])]
      setSeen(next);setShown(true);report(next.length===4)
    }}>Compare selected rejection</button>
    {shown&&<Feedback title={ready?'Neutral challenge verified':'Credential contract needs repair'} tone={ready?'trusted':'rejected'}>
      {ready?'The visible status, challenge and body match the public policy. Internal evidence remains distinct.':
        [neutral?'':'Public detail reveals the outcome.',challenged?'':'The challenge header is missing.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}

const errorRoutes=[{id:'mvc',label:'MVC validation'},{id:'anonymous',label:'Authentication required'},{id:'denied',label:'Verified caller denied'}] as const
type ErrorRoute=typeof errorRoutes[number]['id']
const owners={mvc:'Controller advice',anonymous:'Authentication entry point',denied:'Access denied handler'}
const status={mvc:'400 · invalid request',anonymous:'401 · authenticate',denied:'403 · access denied'}
export function ErrorOwner({report}:Activity) {
  const [fixture,setFixture]=useState<ErrorRoute>('mvc')
  const [candidate,setCandidate]=useState('Controller advice')
  const [tested,setTested]=useState<ErrorRoute[]>([])
  const [sent,setSent]=useState(false)
  const correct=owners[fixture]===candidate
  function clear(){setSent(false);report()}
  return <div className="mx-canvas m3-lab m3-errors" data-work="errors-ownership">
    <LabHeading label="Handler routing" title="What can see the exception?">
      Trace three failures. Assign the responder and confirm which layer stops the request.
    </LabHeading>
    <Switcher label="Failure stage" options={errorRoutes} value={fixture} onChange={id=>{setFixture(id);clear()}}/>
    <div className="ir-controls"><label>Configured responder<select value={candidate} onChange={e=>{setCandidate(e.target.value);clear()}}>
      {Object.values(owners).map(name=><option key={name}>{name}</option>)}
    </select></label></div>
    <TechnicalPath label="Request → security → MVC" nodes={[
      {id:'request',label:'Request',value:sent?'Released fixture':'Ready',icon:FileText,tone:'identity'},
      {id:'security',label:'Security chain',value:sent?(fixture==='mvc'?'Passed to MVC':correct?status[fixture]:'Correct responder needed'):'Waiting',
        icon:ShieldCheck,tone:sent&&fixture!=='mvc'?(correct?'trusted':'rejected'):'pending',boundary:true},
      {id:'mvc',label:'MVC dispatch',value:sent?(fixture!=='mvc'?'Not entered':correct?status.mvc:'Correct responder needed'):'Waiting',
        icon:GitBranch,tone:sent&&fixture==='mvc'?(correct?'trusted':'rejected'):'quiet'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=correct?[...new Set([...tested,fixture])]:tested
      setTested(next);setSent(true);report(next.length===errorRoutes.length)
    }}>Run handler trace</button>
    {sent&&<Feedback title={correct?'Responder fits the failure':'Responder does not own this failure'} tone={correct?'trusted':'rejected'}>
      {fixture==='mvc'?'The controller dispatch owns this fixture.':
        fixture==='anonymous'?'The security chain initiates authentication before MVC.':'The security chain declines a resource to the verified caller.'}
    </Feedback>}
  </div>
}

const idModes=[{id:'trusted',label:'Use trusted request ID'},{id:'untrusted',label:'Copy incoming header'},{id:'separate',label:'Generate independent IDs'}] as const
type IdMode=typeof idModes[number]['id']
const ids={trusted:['req-f7a0','req-f7a0'],untrusted:['[untrusted input]','[untrusted input]'],separate:['req-f7a0','req-093a']}
export function ErrorCorrelation({report}:Activity) {
  const [mode,setMode]=useState<IdMode>('separate')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<IdMode[]>([])
  return <div className="mx-canvas m3-lab m3-errors" data-work="errors-correlation">
    <LabHeading label="Correlation trace" title="Can support join a response to its event?">
      Trace the response and log together. Compare independent IDs, an untrusted header and an approved opaque ID.
    </LabHeading>
    <Switcher label="Correlation strategy" options={idModes} value={mode} onChange={id=>{setMode(id);setStep(0);report()}}/>
    <div className="m3-correlation" role="group" aria-label="The entry point supplies the response and the operational event">
      <span className="m3-correlation-source">{mode==='trusted'?'Trusted opaque ID':mode==='separate'?'No shared ID':'Accept visitor input'}</span>
      <div><strong>Problem response</strong><code>{step>=1?ids[mode][0]:'Waiting'}</code></div>
      <div><strong>Operational event</strong><code>{step>=2?ids[mode][1]:'Waiting'}</code></div>
    </div>
    <button className="primary-button" type="button" disabled={step===2} onClick={()=>{
      const next=step===1?[...new Set([...seen,mode])]:seen
      setSeen(next);setStep(step+1);report(next.length===idModes.length)
    }}>Advance request evidence</button>
    {step===2&&<Feedback title={mode==='trusted'?'Request and event safely correlated':'Correlation contract failed'} tone={mode==='trusted'?'trusted':'rejected'}>
      {mode==='trusted'?'The trusted ID reaches both sinks. Clear request-scoped logging state when processing ends.':
        mode==='untrusted'?'Matching untrusted values are unsafe to propagate.':'Independent IDs cannot join the two observations.'}
    </Feedback>}
  </div>
}

export function ErrorRelease({report}:Activity) {
  const [allowlist,setAllowlist]=useState(false)
  const [headers,setHeaders]=useState(false)
  const [correlation,setCorrelation]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=allowlist&&headers&&correlation
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab m3-errors" data-work="errors-release">
    <LabHeading label="Release incident" title="Keep diagnostics useful without shipping the stack trace">
      Repair the shared formatter and run the outage and authentication contract checks.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={allowlist} onChange={e=>{setAllowlist(e.target.checked);clear()}}/> Allowlist public problem fields</label>
      <label><input type="checkbox" checked={headers} onChange={e=>{setHeaders(e.target.checked);clear()}}/> Preserve security-owned status and headers</label>
      <label><input type="checkbox" checked={correlation} onChange={e=>{setCorrelation(e.target.checked);clear()}}/> Propagate one trusted correlation ID</label>
    </div><dl className="ir-display">
      <div><dt>Public outage detail</dt><dd>{allowlist?'Service unavailable':'[exception message and stack]'}</dd></div>
      <div><dt>Basic rejection</dt><dd>{headers?'401 · challenge preserved':'Generic handler rewrote status'}</dd></div>
      <div><dt>Public and internal linkage</dt><dd>{correlation?'req-f7a0 → req-f7a0':'No trusted link'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Verify public error release</button>
    {checked&&<Feedback title={ready?'Error release verified':'Error release blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'The public response excludes internals, keeps the mechanism contract and points to an approved diagnostic event.':
        [allowlist?'':'Public response contains operational details.',headers?'':'The formatter changed authentication semantics.',correlation?'':'Support cannot safely join the event.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
