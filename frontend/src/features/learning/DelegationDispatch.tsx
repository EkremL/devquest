import { useState } from 'react'
import { FileKey, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './delegation-dispatch.css'

type Props={report:ReportActivity}
const strategyNames=['Original access grant','Exchanged grant','Signed internal context'] as const
const recipients=['Archive index','Billing ledger'] as const
type Recipient=typeof recipients[number]
const statuses={
 'Original access grant':{actor:'Console',recipient:'Reports API',scope:'reports:read',issuer:'Application issuer'},
 'Exchanged grant':{actor:'Reports service',recipient:'Archive index',scope:'index:write',issuer:'Approved exchange service'},
 'Signed internal context':{actor:'Reports service',recipient:'Archive index',scope:'index:write',issuer:'Configured internal signer'},
} as const
export function DelegationDispatch({report}:Props){
  const [mode,setMode]=useState<typeof strategyNames[number]>('Original access grant')
  const [destination,setDestination]=useState<Recipient>()
  const [seen,setSeen]=useState<string[]>([])
  const ticket=statuses[mode]
  const allowed=destination===ticket.recipient
  function send(dest:Recipient){
    setDestination(dest)
    const next=[...new Set([...seen,[mode,dest].join(':')])]
    setSeen(next)
    report(['Original access grant:Archive index','Exchanged grant:Archive index','Signed internal context:Archive index','Exchanged grant:Billing ledger'].every(item=>next.includes(item)))
  }
  return <Station title="Open the grant before it crosses a service boundary." variant="delegation-dispatch">
    <p>Reports wants Archive to index a single record on behalf of a verified user. Inspect each communication contract and route it to the intended receiver.</p>
    <div className="ds-tools">{strategyNames.map(name=><button key={name} type="button" aria-pressed={mode===name} onClick={()=>{setMode(name);setDestination(undefined);report()}}>{name}</button>)}</div>
    <div className="delegation-envelope">
      <div className="delegation-stamp"><FileKey size={24} aria-hidden="true"/><b>{ticket.issuer}</b><small>Evidence source</small></div>
      <dl>
        <div><dt><UserRound size={16} aria-hidden="true"/>Subject</dt><dd>Person U-34</dd></div>
        <div><dt><ShieldCheck size={16} aria-hidden="true"/>Calling actor</dt><dd>{ticket.actor}</dd></div>
        <div><dt><MapPin size={16} aria-hidden="true"/>Intended recipient</dt><dd>{ticket.recipient}</dd></div>
        <div><dt>Bound capability</dt><dd><code>{ticket.scope}</code></dd></div>
      </dl>
    </div>
    <div className="delegation-targets">{recipients.map(name=><button key={name} data-outcome={destination===name?(allowed?'pass':'held'):undefined} type="button" onClick={()=>send(name)}>
      <strong>Deliver to {name}</strong><small>{destination===name?(allowed?'Matching recipient · scope checked':'Recipient refused'):'No receipt'}</small>
    </button>)}</div>
    <Readout tone={destination?(allowed?'pass':'hold'):undefined}>{destination?(allowed?'The receiving boundary recognizes this scoped contract.':'The receiving boundary expects a different audience.'):'Compare all three contracts at Archive and the exchanged grant at Billing.'}
      {' '}Model assumes configured trust and in-window fixture evidence. No credential is produced.</Readout>
  </Station>
}

const telemetry=['Opaque correlation ID','User contact detail','Complete grant'] as const
const demonstrations=['Archive eligible record','Archive denied record','Billing request'] as const
export function MinimalDelegationReview({report}:Props){
  const [fields,setFields]=useState<string[]>(['Opaque correlation ID','User contact detail'])
  const [findings,setFindings]=useState<Record<string,string>>({})
  const [leakObserved,setLeakObserved]=useState(false)
  const minimal=fields.length===1&&fields[0]===telemetry[0]
  function observe(index:number){
    const messages=['Verified delegate · permitted record','Verified delegate · record scope refused','Unrelated recipient · delivery refused']
    const next={...findings,[demonstrations[index]]:minimal?messages[index]:'Hold the release · telemetry is outside the record contract'}
    setFindings(next)
    const learned=leakObserved||!minimal
    setLeakObserved(learned);report(learned&&minimal&&Object.keys(next).length===demonstrations.length)
  }
  return <Station title="Release a small operational trace." variant="delegation-review">
    <p>Authorization already uses a scoped signed envelope. Compose the separate diagnostic projection before checking the final workflow.</p>
    <div className="delegation-chips">{telemetry.map(field=><button key={field} type="button" aria-pressed={fields.includes(field)} onClick={()=>{
      setFields(fields.includes(field)?fields.filter(item=>item!==field):[...fields,field]);setFindings({});report()
    }}>{field}</button>)}</div>
    <div className="delegation-projection"><span>Trace record</span><code>{fields.length?fields.join(' · '):'No correlation evidence'}</code></div>
    <div className="delegation-checks">{demonstrations.map((name,index)=><div key={name}><button type="button" onClick={()=>observe(index)}>{name}</button><small>{findings[name]??'Awaiting fresh evidence'}</small></div>)}</div>
    <Readout>{leakObserved?'The original projection was held.':'Inspect the initial trace contents by probing the flow.'} {Object.keys(findings).length}/3 checks with the selected projection.</Readout>
  </Station>
}
