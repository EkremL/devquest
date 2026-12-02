import { useState } from 'react'
import { Fingerprint, KeyRound, Network, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './identity-propagation-lab.css'

type Activity = {report:ReportActivity}
const strategies=[
  {id:'forward',label:'Forward original access token',issuer:'Original authorization server',carrier:'Same signed credential',review:'Enforce its unchanged audience and scope'},
  {id:'exchange',label:'Use OAuth token exchange',issuer:'Authorized exchange service',carrier:'New audience-scoped access token',review:'Verify the new issuer contract, recipient and scope'},
  {id:'internal',label:'Use an internal access token',issuer:'Designated internal issuer',carrier:'Separate credential under a local contract',review:'Verify issuer, purpose, lifetime and recipient'},
  {id:'context',label:'Use signed identity context',issuer:'Approved context producer',carrier:'Signed minimal user context',review:'Verify producer, intended recipient and freshness'},
] as const
export function PropagationStrategies({report}:Activity) {
  const [active,setActive]=useState<(typeof strategies)[number]['id']>('forward')
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const current=strategies.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab propagation-lab" data-work="prop-strategy">
    <LabHeading label="Delegation switchboard" title="Inspect the evidence that reaches Service B">
      A user request enters through the gateway. Service A needs a narrowly scoped read from B. Inspect all four candidate designs before choosing what the receiver should verify.
    </LabHeading>
    <Switcher label="Propagation strategy" options={strategies} value={active} onChange={v=>{setActive(v);setShown(false);report()}}/>
    <TechnicalPath label="Propagation boundaries" nodes={[
      {id:'edge',label:'Gateway',value:'Verified initial user request',icon:Network,tone:'identity'},
      {id:'a',label:'Service A',value:shown?'Prepares request for Service B':'Preparing downstream request',icon:Server,tone:shown?'identity':'quiet'},
      {id:'carrier',label:'Evidence on the B request',value:shown?current.carrier:'Inspect strategy first',icon:KeyRound,tone:shown?'identity':'quiet',boundary:true},
      {id:'b',label:'Service B',value:shown?current.review:'Validation required',icon:ShieldCheck,tone:shown?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setShown(true);report(next.length===strategies.length)
    }}>Inspect downstream evidence</button>
    {shown&&<Feedback title={current.carrier} tone="identity">
      Producer in this fixture is the {current.issuer.toLowerCase()}. This diagram describes the evidence carried to B. Service B still applies its own permissions after it validates the evidence.
    </Feedback>}
  </div>
}

const grants=[
  {id:'original',label:'Original Service A grant',audience:'service-a',scope:'read',result:'Recipient rejected'},
  {id:'broad',label:'Overbroad Service B grant',audience:'service-b',scope:'read + modify',result:'Privilege policy rejected'},
  {id:'limited',label:'Narrow Service B grant',audience:'service-b',scope:'read',result:'Downstream credential accepted'},
] as const
export function RecipientPrivilege({report}:Activity) {
  const [active,setActive]=useState<(typeof grants)[number]['id']>('original')
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const grant=grants.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab propagation-lab" data-work="prop-recipient">
    <LabHeading label="Recipient policy" title="Find the narrowest grant Service B will accept">
      All three fixtures have a verified signature, expected issuer and valid lifetime. This operation requires Service B as recipient and a read-only grant.
    </LabHeading>
    <Switcher label="Issued credential fixture" options={grants} value={active} onChange={v=>{setActive(v);setShown(false);report()}}/>
    <dl className="routing-ledger"><div><dt>Intended recipient</dt><dd>{grant.audience}</dd></div><div><dt>Granted scope</dt><dd>{grant.scope}</dd></div></dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setShown(true);report(next.length===grants.length)
    }}>Evaluate recipient and privilege</button>
    {shown&&<Feedback title={grant.result} tone={active==='limited'?'trusted':'pending'}>
      {active==='original'?'Forwarding keeps the original recipient unchanged.':active==='broad'?'This operation forbids overbroad grants under its explicit read-only profile.':'The accepted grant is scoped to Service B. Record authorization still runs next.'}
    </Feedback>}
  </div>
}

const envelopes=[
  {id:'good',label:'Approved delegation',result:'Delegation verified'},
  {id:'proof',label:'Signature evidence rejected',result:'No trusted delegation established'},
  {id:'actor',label:'Calling-service identity mismatch',result:'Actor contract rejected'},
  {id:'expired',label:'Outside validity window',result:'Validity window rejected'},
] as const
export function DelegationEvidence({report}:Activity) {
  const [active,setActive]=useState<(typeof envelopes)[number]['id']>('good')
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const record=envelopes.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab propagation-lab" data-work="prop-envelope">
    <LabHeading label="Signed-context inspection" title="Separate the represented user from the calling service">
      This fixture has a distinct authenticated service peer and an expected recipient. Evaluate the envelope without treating a signed subject as sufficient authorization.
    </LabHeading>
    <Switcher label="Context evidence" options={envelopes} value={active} onChange={v=>{setActive(v);setShown(false);report()}}/>
    <TechnicalPath label="Signed context validation" nodes={[
      {id:'proof',label:'Signature evidence',icon:Fingerprint,value:shown?(active==='proof'?'Rejected':'Verified producer'):'Pending',tone:shown&&active==='proof'?'rejected':'quiet'},
      {id:'binding',label:'Recipient and freshness',icon:KeyRound,value:shown?(active==='proof'?'Skipped':active==='expired'?'Expired':'Intended and current'):'Pending',tone:shown&&active==='expired'?'rejected':'quiet',boundary:true},
      {id:'actor',label:'Actor binding',icon:ShieldCheck,value:shown?(active==='good'?'Verified peer matches delegated actor':active==='actor'?'Authenticated peer differs':'Skipped'):'Pending',tone:shown&&active==='good'?'trusted':shown&&active==='actor'?'rejected':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setShown(true);report(next.length===envelopes.length)
    }}>Inspect signed context</button>
    {shown&&<Feedback title={record.result} tone={active==='good'?'trusted':'pending'}>
      The subject identifies the represented user. The actor names the delegated service and must match the authenticated peer in this profile.
    </Feedback>}
  </div>
}

const fields=[
  {id:'subject',label:'Opaque subject reference',target:'policy'},
  {id:'actor',label:'Verified actor reference',target:'policy'},
  {id:'correlation',label:'Correlation identifier',target:'log'},
  {id:'profile',label:'Full user profile',target:'omit'},
  {id:'credential',label:'Raw credential',target:'omit'},
] as const
export function CorrelationPrivacy({report}:Activity) {
  const [selected,setSelected]=useState<Record<string,string>>({})
  const [reviewed,setReviewed]=useState(false)
  const incomplete=fields.filter(field=>selected[field.id]!==field.target)
  return <div className="mx-canvas browser-boundary-lab routing-lab propagation-lab" data-work="prop-privacy">
    <LabHeading label="Metadata manifest" title="Send the fields each responsibility actually needs">
      This fixture classifies copied fields for policy or diagnostics. Credential transport is handled separately. Give tracing its own identifier and omit unnecessary personal and credential values.
    </LabHeading>
    <div className="prop-field-grid">{fields.map(field=><label key={field.id}><span>{field.label}</span>
      <select aria-label={field.label} value={selected[field.id]??''} onChange={e=>{setSelected({...selected,[field.id]:e.currentTarget.value});setReviewed(false);report()}}>
        <option value="">Select destination</option><option value="policy">Policy input</option><option value="log">Trace metadata</option><option value="omit">Omit</option>
      </select>
    </label>)}</div>
    <button type="button" className="primary-button" onClick={()=>{setReviewed(true);report(incomplete.length===0)}}>Review metadata destinations</button>
    {reviewed&&<Feedback title={incomplete.length===0?'Minimized metadata approved':'Metadata review needs changes'} tone={incomplete.length===0?'trusted':'pending'}>
      {incomplete.length===0?'Opaque identifiers support the declared decision. Logs carry a correlation identifier, while personal profiles and raw credentials are excluded.':`Review the purpose of ${incomplete.map(row=>row.label.toLowerCase()).join(', ')}.`}
    </Feedback>}
  </div>
}

const review=[
  'Use a new authorized Service B read grant',
  'Require verified issuer, recipient and lifetime',
  'Bind the delegated actor to the authenticated peer',
  'Propagate only policy inputs and trace metadata',
] as const
export function PropagationReview({report}:Activity) {
  const [chosen,setChosen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const ready=chosen.length===review.length
  return <div className="mx-canvas browser-boundary-lab routing-lab propagation-lab routing-case" data-work="prop-final">
    <LabHeading label="Delegation release review" title="Approve a user-scoped workflow across two services">
      Service A received a grant intended only for A. Service B requires a read-only delegated grant and a verified peer. Ensure the requester, delegate, audience and diagnostic data satisfy distinct checks.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Release requirements</legend>{review.map(label=><label key={label}><input type="checkbox" checked={chosen.includes(label)} onChange={e=>{
      setChosen(e.currentTarget.checked?[...chosen,label]:chosen.filter(item=>item!==label));setChecked(false);report()
    }}/>{label}</label>)}</fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(ready)}}>Run delegation review</button>
    {checked&&<dl className="routing-ledger">
      <div><dt>Verified user and actor</dt><dd>{ready?'Proceed to local record decision':'Evidence incomplete'}</dd></div>
      <div><dt>Original grant for A</dt><dd>{chosen.includes(review[1])?'Rejected at B':'Recipient check unverified'}</dd></div>
      <div><dt>Actor mismatch</dt><dd>{chosen.includes(review[2])?'Withhold delegated access':'Peer binding unverified'}</dd></div>
    </dl>}
    {checked&&<Feedback title={ready?'Delegated workflow verified':'Delegation evidence incomplete'} tone={ready?'trusted':'pending'}>
      Service B enforces its record policy even when credential and delegation checks pass.
    </Feedback>}
  </div>
}
