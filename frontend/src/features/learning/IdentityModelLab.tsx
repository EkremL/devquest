import { useState } from 'react'
import { Database, KeyRound, Shield, UserRound } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'

type Activity = { report: ReportActivity }
const records = [
  { id:'account', label:'Account #7', icon:UserRound, value:'iris · enabled · unlocked', tone:'identity' },
  { id:'membership', label:'Membership', icon:Database, value:'(7, 12)', tone:'pending' },
  { id:'role', label:'Role #12', icon:Shield, value:'SUPPORT', tone:'identity' },
  { id:'permission', label:'Permission', icon:KeyRound, value:'ticket:read', tone:'trusted' },
] as const
const explanations: Record<string,string> = {
  account:'Account #7 stays stable when a login name changes. It is a stored identity.',
  membership:'The pair (7, 12) connects a specific account to a shared role.',
  role:'SUPPORT groups permissions. Another membership can reuse the same role.',
  permission:'The grant links SUPPORT to the atomic action ticket:read.',
}

export function IdentityGraph({report}:Activity) {
  const [selected,setSelected]=useState('account')
  const [inspected,setInspected]=useState<string[]>([])
  return <div className="mx-canvas ir-lab" data-work="identity-graph">
    <LabHeading label="Account graph" title="Where did Iris get ticket access?">
      Inspect each node to follow a stored account through its Support membership to an action.
    </LabHeading>
    <TechnicalPath label="Account → membership → role → permission" nodes={[...records]} selected={selected} onSelect={id=>{
      const next=new Set([...inspected,id])
      setSelected(id);setInspected([...next]);report(next.size===records.length)
    }}/>
    <Feedback title={inspected.length+' of 4 records inspected'} tone={inspected.length===4?'trusted':'identity'}>
      {explanations[selected]}
    </Feedback>
  </div>
}

const grantTable = [
  { role:'Support', grants:['ticket:read'] },
  { role:'Reviewer', grants:['ticket:read','ticket:review'] },
]
export function MembershipTrace({report}:Activity) {
  const [active,setActive]=useState(['Support','Reviewer'])
  const [trials,setTrials]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const result=grantTable.filter(row=>active.includes(row.role)).flatMap(row=>row.grants)
  return <div className="mx-canvas ir-lab" data-work="identity-memberships">
    <LabHeading label="Grant trace" title="Remove a membership without removing a shared grant">
      Resolve both paths. Remove Reviewer and resolve again, then remove Support and confirm the empty result.
    </LabHeading>
    <div className="ir-joins">{grantTable.map(row=><label key={row.role}>
      <input type="checkbox" checked={active.includes(row.role)} onChange={event=>{
        setActive(event.target.checked?[...active,row.role]:active.filter(role=>role!==row.role))
        setChecked(false);report()
      }}/><strong>{row.role}</strong><span aria-hidden="true">→</span><code>{row.grants.join(' · ')}</code>
    </label>)}</div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...trials,active.slice().sort().join('+')])]
      setTrials(next);setChecked(true);report(['Reviewer+Support','Support',''].every(value=>next.includes(value)))
    }}>Resolve effective permissions</button>
    {checked && <Feedback title={result.length?[...new Set(result)].join(' · '):'No effective permissions'} tone="trusted">
      {result.length>new Set(result).size?'Two paths lead to ticket:read. The effective permission set keeps it once.':
        result.includes('ticket:read')?'An active membership still grants ticket:read.':'No active role path grants an action.'}
    </Feedback>}
  </div>
}

export function AccountLifecycle({report}:Activity) {
  const [enabled,setEnabled]=useState(true)
  const [locked,setLocked]=useState(false)
  const [checked,setChecked]=useState(false)
  const [samples,setSamples]=useState<string[]>([])
  const [updated,setUpdated]=useState(false)
  return <div className="mx-canvas ir-lab" data-work="identity-lifecycle">
    <LabHeading label="Account state inspector" title="Which account condition stops access?">
      Test active, disabled and locked accounts separately. Record a fixture update and inspect both timestamps.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={enabled} onChange={e=>{setEnabled(e.target.checked);setChecked(false);report()}}/> Account enabled</label>
      <label><input type="checkbox" checked={locked} onChange={e=>{setLocked(e.target.checked);setChecked(false);report()}}/> Account locked</label>
      <button className="primary-button" type="button" onClick={()=>{
        const next=[...new Set([...samples,String(+enabled)+String(+locked)])]
        setSamples(next);setChecked(true);report(updated&&['10','00','11'].every(sample=>next.includes(sample)))
      }}>Evaluate account flags</button>
      <button className="secondary-button" type="button" onClick={()=>{
        setUpdated(true);report(['10','00','11'].every(sample=>samples.includes(sample)))
      }}>Apply fixture update</button>
    </div><dl className="ir-display">
      <div><dt>createdAt</dt><dd>09:00 UTC</dd></div>
      <div><dt>updatedAt</dt><dd>{updated?'09:05 UTC':'09:00 UTC'}</dd></div>
      <div><dt>isAccountNonLocked()</dt><dd>{String(!locked)}</dd></div>
    </dl></div>
    {checked && <Feedback title={enabled&&!locked?'Eligible under account policy':'Account policy denies access'} tone={enabled&&!locked?'trusted':'rejected'}>
      {!enabled&&locked?'Both independent conditions deny access.':!enabled?'The account is disabled.':locked?'The account is locked.':'Both account predicates pass. Credentials still need verification.'}
    </Feedback>}
  </div>
}

const checks=[{id:'unique',label:'Racing login inserts'},{id:'pair',label:'Duplicate membership'},{id:'foreign',label:'Missing role'}] as const
type ConstraintCase = typeof checks[number]['id']
const diagnoses = {
  unique:['INSERT North','Second transaction waits','SQLSTATE 23505 after first commit'],
  pair:['Insert pair (7, 12)','Paired primary key','SQLSTATE 23505 duplicate pair'],
  foreign:['Insert pair (7, 99)','Role #99 absent','SQLSTATE 23503 missing parent'],
}
export function ConstraintProbe({report}:Activity) {
  const [caseId,setCase]=useState<ConstraintCase>('unique')
  const [step,setStep]=useState(-1)
  const [seen,setSeen]=useState<ConstraintCase[]>([])
  return <div className="mx-canvas ir-lab" data-work="identity-constraints">
    <LabHeading label="Transaction console" title="Trace the failure to its owning constraint">
      Advance each write through the database. In the racing case both requests already passed the same pre-check.
    </LabHeading>
    <Switcher label="Constraint fixture" options={checks} value={caseId} onChange={id=>{setCase(id);setStep(-1);report()}}/>
    <ol className="ir-trace" aria-label="Write execution trace">
      {diagnoses[caseId].map((event,i)=><li key={event} data-reached={i<=step}>{i<=step?event:'Awaiting step '+(i+1)}</li>)}
    </ol>
    <button className="primary-button" type="button" disabled={step===2} onClick={()=>{
      const next=step+1
      setStep(next)
      const observed=next===2?[...new Set([...seen,caseId])]:seen
      setSeen(observed);report(observed.length===checks.length)
    }}>Advance write</button>
    {step===2 && <Feedback title="Database rejected the write" tone="rejected">
      {caseId==='unique'?'A canonical unique key arbitrates competing writes.':caseId==='pair'?'A composite primary key rejects the repeated association.':'The foreign key requires an existing role row.'}
    </Feedback>}
  </div>
}

export function IdentityReview({report}:Activity) {
  const [key,setKey]=useState('raw')
  const [lock,setLock]=useState('ignored')
  const [projection,setProjection]=useState('entity')
  const [checked,setChecked]=useState(false)
  const passing=key==='canonical'&&lock==='mapped'&&projection==='profile'
  const change=()=>{setChecked(false);report()}
  return <div className="mx-canvas ir-lab" data-work="identity-review">
    <LabHeading label="Release verification" title="Keep the profile stable through the account redesign">
      Run all three checks. Repair duplicate lookup, the locked fixture and the public response.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label>Identifier contract<select value={key} onChange={e=>{setKey(e.target.value);change()}}>
        <option value="raw">Store input as received</option><option value="canonical">Unique normalized key</option>
      </select></label>
      <label>Locked fixture handling<select value={lock} onChange={e=>{setLock(e.target.value);change()}}>
        <option value="ignored">Require only enabled</option><option value="mapped">Require enabled and unlocked</option>
      </select></label>
      <label>Response shape<select value={projection} onChange={e=>{setProjection(e.target.value);change()}}>
        <option value="entity">Account entity</option><option value="profile">Explicit Profile</option>
      </select></label>
    </div><pre className="ir-code" aria-label="Public response fields">{projection==='profile'?
      '{\n  "id": 7,\n  "displayName": "Iris"\n}' :
      '{\n  "id": 7,\n  "displayName": "Iris",\n  "verifier": "[fixture]",\n  "locked": true\n}'}</pre></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(passing)}}>Run identity contract checks</button>
    {checked&&<Feedback title={passing?'Identity contract verified':'Identity contract needs repair'} tone={passing?'trusted':'rejected'}>
      {passing?'Duplicate rejected, locked account denied, and profile limited to its two public fields.':
        [key==='canonical'?'':'Duplicate canonical login accepted.',lock==='mapped'?'':'Locked account admitted.',projection==='profile'?'':'Private fields appear in the response.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
