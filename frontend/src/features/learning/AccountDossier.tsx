import { useState } from 'react'
import { ArrowDown, Fingerprint, Link2, Unlink } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-dossier.css'

type Props = {report:ReportActivity}
type AccountId = 'iris'|'ren'
type Role = 'support'|'observer'
const accounts = {iris:{name:'Iris Chen',id:'A-071'},ren:{name:'Ren Shah',id:'A-088'}} as const
const roles = {support:{label:'Support',permissions:['ticket:read','ticket:reply']},observer:{label:'Observer',permissions:['ticket:read']}} as const
type Membership = Record<AccountId,Role[]>
type GrantObservation = 'redundant'|'lost'|'independent'
const defaultMembership:Membership = {iris:['support','observer'],ren:['support']}
const roleIds = ['support','observer'] as const

function grants(assigned:Role[]) {
  return [...new Set(assigned.flatMap(role=>roles[role].permissions))].sort()
}

export function MembershipDossier({report}:Props) {
  const [selected,select]=useState<AccountId>('iris')
  const [membership,write]=useState<Membership>(defaultMembership)
  const [evidence,collect]=useState<GrantObservation[]>([])
  const [last,show]=useState('Iris has two independent paths to ticket:read.')
  const assigned=membership[selected]
  const effective=grants(assigned)
  function record(trial:GrantObservation|undefined) {
    const seen=trial?[...new Set([...evidence,trial])]:evidence
    collect(seen)
    report(seen.length===3)
  }
  function setRole(role:Role) {
    const had=assigned.includes(role)
    const next=had?assigned.filter(value=>value!==role):[...assigned,role]
    write({...membership,[selected]:next})
    const remaining=grants(next)
    const roleName=roles[role].label
    show(had
      ? 'Removed '+roleName+' from '+accounts[selected].name+'. The role and its permission rows remain.'
      : 'Restored the '+roleName+' membership for '+accounts[selected].name+'.')
    record(had&&selected==='iris'
      ? remaining.includes('ticket:read')?'redundant':'lost'
      : undefined)
  }
  function switchAccount(account:AccountId) {
    select(account)
    show(account==='ren'&&membership.ren.includes('support')
      ? 'Ren’s Support link still reaches the shared permission rows.'
      : 'The dossier shows the selected account’s current relationships.')
    if(account==='ren'&&membership.iris.length===0&&membership.ren.includes('support')) record('independent')
  }
  return <section className="account-dossier" data-dossier="graph">
    <header className="ad-title"><Fingerprint aria-hidden="true" size={30}/><div><p>Account records / ticket operations</p>
      <h3>A shared grant has more than one path.</h3><p>Remove Iris’s memberships one at a time. Then open Ren’s record and check whether the shared role survived.</p></div></header>
    <div className="ad-graph">
      <div className="ad-account-list" role="group" aria-label="Account dossiers">
        <span>Account ledger</span>
        {(['iris','ren'] as const).map(account=><button key={account} type="button" aria-pressed={selected===account} onClick={()=>switchAccount(account)}>
          <strong>{accounts[account].name}</strong><code>{accounts[account].id}</code>
        </button>)}
      </div>
      <div className="ad-relationship">
        <h4>{accounts[selected].id} → account_role → role_permission</h4>
        {roleIds.map(role=><div className="ad-role" data-joined={assigned.includes(role)} key={role}>
          <button type="button" onClick={()=>setRole(role)} aria-label={(assigned.includes(role)?'Remove ':'Restore ')+roles[role].label+' membership'}>
            {assigned.includes(role)?<Link2 size={17} aria-hidden="true"/>:<Unlink size={17} aria-hidden="true"/>}
            <span><strong>{roles[role].label}</strong><small>{assigned.includes(role)?'Membership stored':'No membership'}</small></span>
          </button>
          <ul aria-label={roles[role].label+' role permission rows'}>{roles[role].permissions.map(p=><li key={p}><code>{p}</code></li>)}</ul>
        </div>)}
        <div className="ad-grants"><ArrowDown size={16} aria-hidden="true"/><strong>Effective grant set</strong>
          <code>{effective.length?effective.join(' · '):'∅ · no grants'}</code></div>
      </div>
    </div>
    <p className="ad-receipt" role="status">{last} {evidence.length} of 3 relationship outcomes observed.</p>
  </section>
}

const projections = [
  {key:'id',value:'A-071',isPublic:true},
  {key:'displayName',value:'Iris Chen',isPublic:true},
  {key:'verifier',value:'[protected representation]',isPublic:false},
  {key:'locked',value:'true',isPublic:false},
  {key:'recoveryRef',value:'[internal reference]',isPublic:false},
] as const
type Field = typeof projections[number]['key']
const isPublic=(field:Field)=>field==='id'||field==='displayName'

export function ProfileContractReview({report}:Props) {
  const [newColumn,apply]=useState(false)
  const [fields,project]=useState<Field[]>()
  const [sawLeak,observe]=useState(false)
  const [proof,mark]=useState({stable:false,orphan:false,valid:false})
  const [last,show]=useState('Apply the proposed column, then compare the public response with the allowed contract.')
  const available=projections.filter(field=>newColumn||field.key!=='recoveryRef')
  const selected=fields??available.map(field=>field.key)
  const stable=selected.length===2&&selected.every(isPublic)
  function inspect(next:typeof proof, message:string, leaked=sawLeak) {
    mark(next);show(message);observe(leaked)
    report(leaked&&next.stable&&next.orphan&&next.valid)
  }
  function compare() {
    inspect({...proof,stable:newColumn&&stable},stable
      ? newColumn?'Only id and displayName remain. The new storage field does not alter the response.':'The profile matches. Apply the schema change to verify that it stays stable.'
      : 'This response includes protected fields. Remove them from the projection.',
      sawLeak||(newColumn&&selected.includes('recoveryRef')))
  }
  return <section className="account-dossier ad-proof" data-dossier="projection">
    <header className="ad-title"><div><p>Schema review / release proof</p><h3>Change the table without changing the contract.</h3>
      <p>Inspect the new storage column, repair the public projection and verify both an orphaned role reference and a legitimate membership.</p></div></header>
    <button type="button" disabled={newColumn} onClick={()=>{apply(true);show(fields===undefined?'The entity-shaped projection now includes the new field.':'The explicit projection did not gain the new column.');report()}}>Apply recoveryRef column</button>
    <div className="ad-projection">
      <div><h4>Storage fields</h4>
        {available.map(field=><label key={field.key}><input type="checkbox" checked={selected.includes(field.key)} onChange={e=>{
          project(e.currentTarget.checked?[...selected,field.key]:selected.filter(key=>key!==field.key))
          mark({...proof,stable:false})
          show('Projection changed. Compare the new response against the contract.')
          report()
        }}/><code>{field.key}</code><small>{field.isPublic?'Public contract':'Private'}</small></label>)}
      </div>
      <div><h4>Profile response</h4><pre aria-label="Public profile fields">{JSON.stringify(Object.fromEntries(available.filter(field=>selected.includes(field.key)).map(field=>[field.key,field.value])),null,2)}</pre>
        <button type="button" onClick={compare}>Compare response contract</button>
        {fields!==undefined&&<button type="button" onClick={()=>{project(undefined);mark({...proof,stable:false});show('The entity-shaped projection now tracks every column.');report()}}>Restore entity projection</button>}</div>
    </div>
    <div className="ad-inserts" role="group" aria-label="Membership constraint rehearsal">
      <button type="button" onClick={()=>inspect({...proof,orphan:true},'Rejected by the role foreign key. No dangling membership was stored.')}>Insert Iris → missing role</button>
      <button type="button" onClick={()=>inspect({...proof,valid:true},'Ren → Support is accepted in this independent fresh fixture. The profile stays separate.')}>Insert Ren → Support</button>
    </div>
    <p className="ad-receipt" role="status">{last} {Number(sawLeak)+Object.values(proof).filter(Boolean).length} of 4 release observations.</p>
  </section>
}
