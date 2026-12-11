import { useState } from 'react'
import { BriefcaseBusiness, Globe2, Network, Waypoints } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './gateway-switchboard.css'

type Props = { report: ReportActivity }
type Replica = 'Primary' | 'Standby'
type RecordChoice = 'Owned report' | 'Colleague report'
type Verdict = 'unavailable' | 'denied' | 'allowed'
type Delivery = { replica: Replica, record: RecordChoice, verdict: Verdict }
const replicas: Replica[] = ['Primary', 'Standby']
const records: RecordChoice[] = ['Owned report', 'Colleague report']

const decisions: Record<Verdict, string> = {
  unavailable: 'No ingress connection. Reports did not receive this request.',
  denied: 'Gateway admitted the route. Reports withheld the colleague’s record.',
  allowed: 'Gateway admitted the route. Reports confirmed current ownership.',
}

export function GatewaySwitchboard({ report }: Props) {
  const [replica, setReplica] = useState<Replica>('Primary')
  const [ready, setReady] = useState<Record<Replica, boolean>>({ Primary: false, Standby: true })
  const [record, setRecord] = useState<RecordChoice>('Owned report')
  const [prediction, setPrediction] = useState<Verdict>()
  const [delivery, setDelivery] = useState<Delivery>()
  const [marks, setMarks] = useState<string[]>([])
  const goals = ['Primary:Owned report:unavailable', 'Standby:Owned report:allowed', 'Standby:Colleague report:denied']

  function change(update: () => void) {
    update()
    setDelivery(undefined)
    setPrediction(undefined)
    report()
  }

  function send() {
    const verdict = !ready[replica] ? 'unavailable' : record === 'Colleague report' ? 'denied' : 'allowed'
    setDelivery({ replica, record, verdict })
    const next = prediction === verdict ? [...new Set([...marks, `${replica}:${record}:${verdict}`])] : marks
    setMarks(next)
    report(goals.every(goal => next.includes(goal)))
  }

  return <Station title="Recover the public route and retain the record decision." variant="gate-switchboard">
    <p>Primary is offline. Predict the result, route through its identical standby and compare access to both Reports records.</p>
    <div className="gate-board" data-route={replica} data-verdict={delivery?.verdict}>
      <div className="gate-source"><Globe2 aria-hidden="true" /><strong>Public caller</strong><small>Verified credential · reports:read</small></div>
      <div className="gate-bank" role="group" aria-label="Ingress replicas">
        {replicas.map(name => <div key={name} className="gate-replica" data-selected={replica === name}>
          <button type="button" aria-pressed={replica === name} onClick={() => change(() => setReplica(name))}><Network aria-hidden="true" size={17} /> Route through {name}</button>
          <button type="button" className="gate-breaker" aria-label={`${name} availability`} aria-pressed={ready[name]} onClick={() => change(() => setReady({ ...ready, [name]: !ready[name] }))}>{ready[name] ? 'Ready' : 'Offline'}</button>
        </div>)}
      </div>
      <div className="gate-reports" role="group" aria-label="Records owned by Reports">
        <strong><BriefcaseBusiness aria-hidden="true" size={17} /> Reports</strong>
        {records.map(name => <button key={name} type="button" aria-pressed={record === name} onClick={() => change(() => setRecord(name))}>{name}</button>)}
      </div>
    </div>
    <dl className="gate-receipt" aria-label="Receipt from each boundary">
      <div><dt>Selected ingress</dt><dd>{delivery ? delivery.verdict === 'unavailable' ? `${delivery.replica} offline · route failed` : `${delivery.replica} verified caller and admitted route` : 'Awaiting request'}</dd></div>
      <div><dt>Reports authorization</dt><dd>{delivery ? delivery.verdict === 'unavailable' ? 'Skipped' : delivery.verdict === 'allowed' ? `${delivery.record} allowed` : `${delivery.record} denied by local policy` : 'Awaiting relay'}</dd></div>
    </dl>
    <div className="ds-tools" role="group" aria-label="Predict the outcome">
      {([['unavailable', 'Predict route failure'], ['denied', 'Predict record denial'], ['allowed', 'Predict read allowed']] as const).map(([key, label]) =>
        <button key={key} type="button" aria-pressed={prediction === key} onClick={() => { setPrediction(key); setDelivery(undefined); report() }}>{label}</button>)}
      <button type="button" className="ds-advance" disabled={!prediction} onClick={send}>Send through switchboard</button>
    </div>
    <Readout tone={delivery ? prediction === delivery.verdict ? 'pass' : 'hold' : undefined}>
      {delivery ? (prediction === delivery.verdict ? 'Prediction confirmed. ' : 'Recheck your prediction. ') + decisions[delivery.verdict] :
        'Choose a route, a report and a prediction.'} {goals.filter(goal => marks.includes(goal)).length}/3 causal checks.
    </Readout>
  </Station>
}

const fields = [
  { id:'grant', label:'Verified Reports grant', source:'Configured issuer', target:'Relay unchanged' },
  { id:'note', label:'Caller identity annotation', source:'Untrusted public input', target:'Quarantine' },
  { id:'context', label:'Verified subject projection', source:'Gateway verification', target:'Internal metadata' },
] as const
const dispositions = ['Relay unchanged', 'Internal metadata', 'Quarantine'] as const
type Disposition = typeof dispositions[number]
type Handoff = { reports?: string, archive?: string }

export function GatewayHandoffWorkbench({ report }: Props) {
  const [assignment, setAssignment] = useState<Partial<Record<string, Disposition>>>({})
  const [delivery, setDelivery] = useState<Handoff>({})
  const valid = fields.every(field => assignment[field.id] === field.target)
  function send(destination: keyof Handoff) {
    const message = !valid ? 'Draft held at ingress · review the field destinations' :
      destination === 'archive' ? 'Archive refused · Reports audience remains unchanged' : 'Reports verified independently · trusted handoff recorded'
    const next = { ...delivery, [destination]: message }
    setDelivery(next)
    report(valid && Boolean(next.reports && next.archive))
  }
  return <Station title="Build a verified handoff with a small projection." variant="gate-handoff">
    <p>Use each trusted field for its stated purpose. The modeled gateway holds incomplete drafts and never sends caller identity annotations downstream.</p>
    <div className="gate-fields">
      {fields.map(field => <label key={field.id}>
        <span><b>{field.label}</b><small>{field.source}</small></span>
        <select value={assignment[field.id] ?? ''} onChange={event => {
          setAssignment({ ...assignment, [field.id]: event.currentTarget.value as Disposition })
          setDelivery({})
          report()
        }}>
          <option value="">Choose destination</option>
          {dispositions.map(option => <option key={option}>{option}</option>)}
        </select>
      </label>)}
    </div>
    <div className="gate-destinations" aria-label="Bounded handoff receipts">
      <div><button type="button" onClick={() => send('reports')}><Waypoints aria-hidden="true" size={17} /> Verify Reports handoff</button><small>{delivery.reports ?? 'Expected audience: Reports'}</small></div>
      <div><button type="button" onClick={() => send('archive')}><Waypoints aria-hidden="true" size={17} /> Compare Archive handoff</button><small>{delivery.archive ?? 'Expected audience: Archive'}</small></div>
    </div>
    <Readout tone={delivery.reports || delivery.archive ? valid ? 'pass' : 'hold' : undefined}>
      {delivery.reports || delivery.archive ? valid ? 'This projection preserves the grant’s recipient. Compare both consumer receipts.' : 'Nothing was relayed. Preserve the verified grant, quarantine the annotation and project only verified subject evidence.' : 'A metadata projection cannot retarget the original credential.'}
    </Readout>
  </Station>
}
