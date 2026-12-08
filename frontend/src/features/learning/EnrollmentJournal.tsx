import { useState } from 'react'
import { FileText, GitCommitHorizontal } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './enrollment-journal.css'

type Props = {report:ReportActivity}
const uniform='202 · {"status":"request-received"}'

export function IntakeEnvelope({report}:Props) {
  const [extra,include]=useState(true)
  const [receipt,show]=useState<'rejected'|'accepted'>()
  const [seen,record]=useState<string[]>([])
  function submit() {
    const next=extra?'rejected':'accepted'
    const evidence=[...new Set([...seen,next])]
    record(evidence);show(next);report(evidence.length===2)
  }
  return <section className="enrollment-journal ej-intake" data-enrollment="intake">
    <header><FileText aria-hidden="true" size={25}/><div><p>Enrollment intake · local fixture</p><h3>What may the client ask the service to store?</h3>
      <p>Inspect a strict request envelope. Drop the client-supplied role, then compare the validation failure with the queue receipt.</p></div></header>
    <div className="ej-envelope">
      <div><h4>Client request DTO</h4><dl>
        <div><dt>email</dt><dd><code>Iris@EXAMPLE.TEST</code></dd></div>
        <div><dt>password</dt><dd>Present in fixture · withheld</dd></div>
        <div><dt>role</dt><dd>{extra?'Unexpected property':'Omitted'}</dd></div>
      </dl>
      <button type="button" aria-pressed={!extra} onClick={()=>{include(!extra);show(undefined);report()}}>{extra?'Remove client role':'Restore client role'}</button></div>
      <div><h4>Server-owned handoff</h4><div className="ej-envelope-result" data-accepted={receipt==='accepted'}>
        <small>{receipt==='accepted'?'Queue accepted':receipt==='rejected'?'Binding rejected':'Awaiting binding'}</small>
        <code>{receipt==='accepted'?uniform:receipt==='rejected'?'400 · invalid-request':'—'}</code>
      </div><p>{receipt==='accepted'?'The worker later normalizes the email and resolves MEMBER from trusted storage.':receipt==='rejected'?'No command was queued. Binding rejected a field outside the DTO.':'The request DTO owns the contract. Role selection belongs to the worker.'}</p></div>
    </div>
    <button type="button" onClick={submit}>Check and hand off envelope</button>
    <p className="ej-note" role="status">{seen.length} of 2 intake outcomes observed. A 202 receipt proves accepted intake only.</p>
  </section>
}

type Phase = 'ready'|'checked'|'staged'|'committed'|'duplicate'
type Lane = {phase:Phase;precheck?:'empty'|'present'}
type LaneId = 'A'|'B'
const laneIds=['A','B'] as const
const laneNames={A:'Iris@EXAMPLE.TEST',B:'iris@example.test'} as const
const initialLanes:Record<LaneId,Lane>={A:{phase:'ready'},B:{phase:'ready'}}
const phaseLabel:Record<Phase,string> = {
  ready:'Queued',checked:'Read observed',staged:'Command staged',committed:'Account + MEMBER committed',duplicate:'Unique key rejected',
}
const stepLabel:Record<Phase,string> = {
  ready:'Precheck',checked:'Stage',staged:'Commit',committed:'Finished',duplicate:'Finished',
}

export function RegistrationCommitJournal({report}:Props) {
  const [lanes,change]=useState(initialLanes)
  const [writer,commit]=useState<LaneId>()
  const [history,append]=useState<{id:LaneId;entry:string}[]>([])
  const [failedMembership,fail]=useState(false)
  const [uniformPolicy,configure]=useState(false)
  const [reviewed,review]=useState(false)
  const bothSawEmpty=lanes.A.precheck==='empty'&&lanes.B.precheck==='empty'
  const bothFinished=laneIds.every(id=>lanes[id].phase==='committed'||lanes[id].phase==='duplicate')
  function advance(id:LaneId) {
    const lane=lanes[id]
    const step=lane.phase==='ready'
      ? {lane:{phase:'checked',precheck:writer?'present':'empty'} as Lane,entry:writer?'Precheck saw the key':'Precheck saw an empty result'}
      : lane.phase==='checked'
        ? {lane:{...lane,phase:'staged'} as Lane,entry:'Prepared a service-owned account and MEMBER pair'}
        : {lane:{...lane,phase:writer?'duplicate':'committed'} as Lane,entry:writer?'Unique key refused a second account':'Both rows committed atomically'}
    if(step.lane.phase==='committed')commit(id)
    change({...lanes,[id]:step.lane})
    append([...history,{id,entry:step.entry}])
    review(false)
    report()
  }
  function compare() {
    review(true)
    report(bothSawEmpty&&bothFinished&&failedMembership&&uniformPolicy)
  }
  return <section className="enrollment-journal ej-commit" data-enrollment="commit">
    <header><GitCommitHorizontal aria-hidden="true" size={26}/><div><p>Enrollment journal · synthetic transactions</p><h3>Can both reads see an empty key?</h3>
      <p>Interleave the two workers. The precheck is observational in this fixture. Each staged command stays local until its simulated transaction commits.</p></div></header>
    <p className="ej-key">Shared canonical key <code>iris@example.test</code></p>
    <div className="ej-lanes">
      {laneIds.map(id=><section key={id} aria-label={'Enrollment '+id}>
        <h4>Intake {id}<small>{laneNames[id]}</small></h4>
        <p>{lanes[id].precheck?'Precheck: '+lanes[id].precheck:'Precheck pending'}</p>
        <strong data-phase={lanes[id].phase}>{phaseLabel[lanes[id].phase]}</strong>
        <button type="button" disabled={['committed','duplicate'].includes(lanes[id].phase)} onClick={()=>advance(id)}>{stepLabel[lanes[id].phase]} {id}</button>
      </section>)}
    </div>
    {history.length>0&&<ol className="ej-log" aria-label="Observed operation order">{history.map(({id,entry},index)=>
      <li key={index}><span>{id}</span>{entry}</li>)}</ol>}
    <div className="ej-store" aria-label="Committed fictional rows"><strong>Committed rows</strong><code>{writer?'1 account · 1 membership':'0 accounts · 0 memberships'}</code>
      <button type="button" onClick={()=>{fail(true);review(false);report()}}>Fault-probe missing MEMBER</button>
      {failedMembership&&<p>Separate address · foreign key rejected · account rolled back · 0 surviving rows for this probe.</p>}</div>
    <div className="ej-receipts">
      <button type="button" aria-pressed={uniformPolicy} onClick={()=>{configure(!uniformPolicy);review(false);report()}}>{uniformPolicy?'Restore revealing receipt':'Apply uniform intake receipt'}</button>
      <button type="button" disabled={!bothFinished} onClick={compare}>Compare both public receipts</button>
      {reviewed&&<dl><div><dt>Committed intake</dt><dd><code>{uniform}</code></dd></div><div><dt>Duplicate intake</dt><dd><code>{uniformPolicy?uniform:'409 · {"status":"duplicate-address"}'}</code></dd></div></dl>}
      <button type="button" onClick={()=>{change(initialLanes);commit(undefined);append([]);fail(false);configure(false);review(false)}}>Replay this ledger</button>
    </div>
    <p className="ej-note" role="status">{reviewed
      ? !uniformPolicy?'The revealing response distinguishes a duplicate. Apply one public intake contract.':
        !bothSawEmpty?'These transactions did not both observe an empty key. Replay and interleave their reads.':
        !failedMembership?'The public receipts match. Verify the membership rollback separately.':
        'Both public receipts match. One account and membership survived. The fault probe left no rows.'
      : 'Observe both transaction outcomes and a membership rollback before comparing the public receipts.'}</p>
  </section>
}
