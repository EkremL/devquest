import { useState } from 'react'
import { Database, ScanLine, ShieldCheck, UserRound } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'

type Activity = { report: ReportActivity }
const views = [
  {id:'row',label:'Stored row',icon:Database,value:'Account #7',tone:'identity'},
  {id:'details',label:'UserDetails',icon:UserRound,value:'Lookup snapshot',tone:'trusted'},
  {id:'provider',label:'Provider handoff',icon:ShieldCheck,value:'Verification still pending',tone:'pending'},
] as const
const records:Record<string,string> = {
  row:'key = iris@example.test\nrole = SUPPORT\nenabled = true\nlocked = false',
  details:'username = iris@example.test\nauthorities = [ROLE_SUPPORT, ticket:read]\nencoded = [fixture verifier]',
  provider:'loaded = UserDetails\nraw evidence = [separate fixture]\nauthentication = pending\ncontext = unchanged',
}
export function LoadedAccount({report}:Activity) {
  const [selected,setSelected]=useState('row')
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab m3-loading" data-work="loading-inspect">
    <LabHeading label="Projection inspector" title="A row was found. What has the caller proved?">
      Inspect all three stages. Follow the values that reach the provider and identify the step that still needs evidence.
    </LabHeading>
    <TechnicalPath label="Database row → projection → authentication provider" nodes={[...views]} selected={selected} onSelect={id=>{
      const next=[...new Set([...seen,id])]
      setSelected(id);setSeen(next);report(next.length===views.length)
    }}/>
    <pre className="ir-code" aria-label="Selected object fields">{records[selected]}</pre>
    <Feedback title={seen.length+' of 3 objects inspected'} tone={seen.length===3?'trusted':'identity'}>
      {selected==='row'?'The account row exists independently of this request.':
        selected==='details'?'The loaded snapshot supplies verification inputs.':
          'The provider still checks the submitted evidence and account policy. Loading did not establish identity.'}
    </Feedback>
  </div>
}

export function AuthorityProjection({report}:Activity) {
  const [prefix,setPrefix]=useState(false)
  const [atomic,setAtomic]=useState(false)
  const [reviewer,setReviewer]=useState(true)
  const [tested,setTested]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const strings=[prefix?'ROLE_SUPPORT':'SUPPORT',...(reviewer?[prefix?'ROLE_REVIEWER':'REVIEWER']:[]),
    atomic?'ticket:read':'ROLE_ticket:read']
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab m3-loading" data-work="loading-authorities">
    <LabHeading label="Authority patch board" title="Make both security checks address the same stored grants">
      Repair the role prefix and the exact permission. Run with both membership paths and then with Reviewer removed.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={prefix} onChange={e=>{setPrefix(e.target.checked);clear()}}/> Prefix role codes with ROLE_</label>
      <label><input type="checkbox" checked={atomic} onChange={e=>{setAtomic(e.target.checked);clear()}}/> Preserve the exact permission code</label>
      <label><input type="checkbox" checked={reviewer} onChange={e=>{setReviewer(e.target.checked);clear()}}/> Include Reviewer membership</label>
    </div><dl className="ir-display">
      <div><dt>Projected authorities</dt><dd>{strings.join(' · ')}</dd></div>
      <div><dt>Paths to ticket:read</dt><dd>{reviewer?'Support + Reviewer':'Support'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...tested,prefix&&atomic?(reviewer?'both':'single'):'broken'])]
      setChecked(true);setTested(next);report(['both','single'].every(item=>next.includes(item)))
    }}>Evaluate authority checks</button>
    {checked&&<Feedback title={prefix&&atomic?'Both authority checks passed':'Authority checks failed'} tone={prefix&&atomic?'trusted':'rejected'}>
      {'hasRole("SUPPORT") '+(prefix?'matched ROLE_SUPPORT.':'did not find ROLE_SUPPORT.')}{' '}
      {atomic?'The exact ticket:read grant is present once.':'Prefixing an atomic permission changed its meaning.'}
    </Feedback>}
  </div>
}

const statusCases=[{id:'active',label:'Active account'},{id:'disabled',label:'Disabled account'},{id:'locked',label:'Locked account'}] as const
type FixtureStatus=typeof statusCases[number]['id']
export function LoadedStatus({report}:Activity) {
  const [fixture,setFixture]=useState<FixtureStatus>('locked')
  const [invert,setInvert]=useState(false)
  const [trials,setTrials]=useState<FixtureStatus[]>([])
  const [show,setShow]=useState(false)
  const enabled=fixture!=='disabled', locked=fixture==='locked', nonLocked=invert?!locked:locked
  function clear(){setShow(false);report()}
  return <div className="mx-canvas m3-lab m3-loading" data-work="loading-status">
    <LabHeading label="Predicate probe" title="One negation changes which accounts can proceed">
      Repair the positive predicate, then check the active, disabled and locked fixtures. Assume no expiration in these cases.
    </LabHeading>
    <Switcher label="Stored account fixture" options={statusCases} value={fixture} onChange={id=>{setFixture(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={invert} onChange={e=>{setInvert(e.target.checked);clear()}}/> Map nonLocked as !locked</label>
    <div className="m3-lanes">
      <div><strong>Stored flags</strong><code>{'enabled='+enabled+' · locked='+locked}</code></div>
      <div><strong>UserDetails</strong><code>{'enabled='+enabled+' · nonLocked='+nonLocked}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=invert?[...new Set([...trials,fixture])]:trials
      setTrials(next);setShow(true);report(next.length===statusCases.length)
    }}>Evaluate account predicates</button>
    {show&&<Feedback title={enabled&&nonLocked?'Account predicates pass':'Account predicates reject'} tone={invert?'trusted':'rejected'}>
      {!invert?'The mapper copied locked into a positive predicate. Its outputs disagree with policy.':
        !enabled?'The snapshot loaded and accurately reports a disabled account.':
          !nonLocked?'The snapshot loaded and accurately reports a locked account.':'The account can proceed to the other authentication checks.'}
    </Feedback>}
  </div>
}

const failures=[{id:'missing',label:'Unknown identifier'},{id:'mismatch',label:'Known account, wrong evidence'}] as const
type FailureCase=typeof failures[number]['id']
export function LookupFailures({report}:Activity) {
  const [scenario,setScenario]=useState<FailureCase>('missing')
  const [uniform,setUniform]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const [completed,setCompleted]=useState(false)
  function clear(){setCompleted(false);report()}
  const result=scenario==='missing'&&!uniform?'404 · account unavailable':'401 · sign-in failed'
  return <div className="mx-canvas m3-lab m3-loading" data-work="loading-failures">
    <LabHeading label="Failure contract" title="Separate internal evidence from the public response">
      Compare both failure fixtures under the old and revised handler. The model uses a fictional JSON login contract.
    </LabHeading>
    <Switcher label="Failure fixture" options={failures} value={scenario} onChange={id=>{setScenario(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={uniform} onChange={e=>{setUniform(e.target.checked);clear()}}/> Use the uniform public failure handler</label>
    <div className="m3-lanes">
      <div><strong>Internal stage</strong><code>{completed?(scenario==='missing'?'Lookup miss':'Verification mismatch'):'Pending'}</code></div>
      <div><strong>Public response</strong><code>{completed?result:'Pending'}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,uniform?scenario:'original'])]
      setSeen(next);setCompleted(true);report(['original','missing','mismatch'].every(value=>next.includes(value)))
    }}>Inspect failure response</button>
    {completed&&<Feedback title={uniform?'Uniform public credential failure':'Review the old failure handler'} tone={uniform?'trusted':'rejected'}>
      {uniform?'The visible contract is shared; retain separate internal categories and also review headers, latency and side effects.':
        'The old handler used different statuses for these fixture outcomes.'}
    </Feedback>}
  </div>
}

export function DetachedProjection({report}:Activity) {
  const [fetch,setFetch]=useState(false)
  const [copy,setCopy]=useState(false)
  const [review,setReview]=useState(false)
  const [checked,setChecked]=useState(false)
  function clear(){setChecked(false);report()}
  const success=fetch&&copy&&review
  return <div className="mx-canvas m3-lab m3-loading" data-work="loading-detach">
    <LabHeading label="Release check" title="Make the provider independent of a closed persistence context">
      Load the required grants, materialize the snapshot and preserve the neutral public failure contract. Open EntityManager in View is disabled.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={fetch} onChange={e=>{setFetch(e.target.checked);clear()}}/> Fetch roles and permissions</label>
      <label><input type="checkbox" checked={copy} onChange={e=>{setCopy(e.target.checked);clear()}}/> Copy authority strings before return</label>
      <label><input type="checkbox" checked={review} onChange={e=>{setReview(e.target.checked);clear()}}/> Keep the neutral failure mapping</label>
    </div><dl className="ir-display">
      <div><dt>Before transaction closes</dt><dd>{fetch?'Required grants loaded':'Fixture leaves grants lazy'}</dd></div>
      <div><dt>After transaction closes</dt><dd>{fetch&&copy?'Detached authority strings':copy?'Incomplete projection':'Persistence entity retained'}</dd></div>
      <div><dt>Public credential failure</dt><dd>{review?'Uniform contract':'Outcome-dependent contract'}</dd></div>
    </dl></div>
    <TechnicalPath label="Transactional owner and provider boundary" nodes={[
      {id:'query',label:'Repository read',value:fetch?'Fetched graph':'Lazy fixture',icon:Database,tone:fetch?'trusted':'pending'},
      {id:'snapshot',label:'Service return',value:copy?'Copy values':'Return entity reference',icon:ScanLine,tone:copy?'trusted':'pending'},
      {id:'provider',label:'Provider use',value:checked?(fetch&&copy?'Detached access passed':'Projection contract failed'):'Waiting for checks',icon:ShieldCheck,tone:checked&&fetch&&copy?'trusted':'pending',boundary:true},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(success)}}>Verify loader release</button>
    {checked&&<Feedback title={success?'Loader release verified':'Loader release blocked'} tone={success?'trusted':'rejected'}>
      {success?'The provider can read the authorities after transaction exit, and the public failure contract stays uniform.':
        [fetch?'':'The plan never selected the complete grant fixture.',copy?'':'The handoff still exposes persistence state.',review?'':'Public failures still vary by outcome.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
