import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './vault-custody-lab.css'

type Props = { report: ReportActivity }
const installation = [
  { label:'Development', namespace:'demo / development', principal:'Dev workload' },
  { label:'Production', namespace:'demo / production', principal:'Prod workload' },
] as const
const subjects = ['Workload signs','Build job requests export','Operator reads audit'] as const
export function VaultCustodyLab({ report }: Props) {
  const [environment,setEnvironment] = useState(0)
  const [scoped,setScoped] = useState(false)
  const [sealed,setSealed] = useState(false)
  const [evidence,setEvidence] = useState<Record<string,string>>({})
  const active = installation[environment]
  function update(action:()=>void) { action();setEvidence({});report() }
  function inspect(name:typeof subjects[number]) {
    const status = name===subjects[0] ? scoped ? 'Signature permitted within ' + active.namespace : 'Workload lacks an environment-scoped grant' :
      name===subjects[1] ? sealed ? 'Key export refused' : 'Release held · export permission remains' : 'Redacted operation record available'
    const next = {...evidence,[name]:status}
    setEvidence(next)
    report(scoped&&sealed&&subjects.every(key=>key in next)&&environment===1)
  }
  return (
    <section className="so vault-custody" aria-label="Environment-scoped secret custody">
      <h3>Let the workload sign while the key stays sealed.</h3>
      <p>Commission the production workload. The same image moves between environments without carrying a credential.</p>
      <div className="so-controls">{installation.map(({label},index)=><button key={label} type="button" aria-pressed={environment===index}
        onClick={()=>update(()=>setEnvironment(index))}>{label}</button>)}</div>
      <div className="vault-layout">
        <div className="vault-image"><small>Immutable image</small><strong>No credentials</strong></div>
        <div className="vault-workload"><small>{active.principal}</small><button type="button" aria-pressed={scoped}
          onClick={()=>update(()=>setScoped(!scoped))}>Bind environment identity</button></div>
        <div className="vault-seal" data-sealed={sealed}><code>{active.namespace}</code><button type="button" aria-pressed={sealed}
          onClick={()=>update(()=>setSealed(!sealed))}>Restrict key export</button></div>
      </div>
      <ul className="vault-requests">{subjects.map(name=><li key={name}><button type="button"
        onClick={()=>inspect(name)}>{name}</button><span>{evidence[name]??'Pending'}</span></li>)}</ul>
      <p className="so-note" role="status">{Object.keys(evidence).length}/3 operations observed. {environment===1 && scoped && sealed && Object.keys(evidence).length===3 ?
        'Production signing and redacted audit work. The build cannot export key material.' : 'Confirm function and custody independently on the production setup.'}</p>
    </section>
  )
}

export function RotationWindow({ report }: Props) {
  const [published,setPublished] = useState(false)
  const [active,setActive] = useState<'K1'|'K2'>('K1')
  const [clock,setClock] = useState(0)
  const [retired,setRetired] = useState(false)
  const [records,setRecords] = useState<string[]>([])
  const [message,setMessage] = useState<string>()
  function observe(record:string,text:string) {
    const next=[...new Set([...records,record])]
    setRecords(next)
    setMessage(text)
    report(['hold','overlap','retired'].every(item=>next.includes(item)))
  }
  return (
    <section className="so rotation-window" aria-label="Overlapping verification window">
      <h3>Change the signer without losing valid receipts.</h3>
      <p>Check an early retirement, publish replacement verification material, then prove overlap and retire safely.</p>
      <div className="so-controls">
        <button type="button" disabled={published} onClick={()=>{setPublished(true);setMessage(undefined);report()}}>Publish K2 verification</button>
        <button type="button" disabled={!published||active==='K2'} onClick={()=>{setActive('K2');setMessage(undefined);report()}}>Sign new work as K2</button>
        <button type="button" onClick={()=>{setPublished(false);setActive('K1');setClock(0);setRetired(false);setMessage(undefined);report()}}>Restart rotation fixture</button>
      </div>
      <div className="rotation-window-track">
        <p><b>Signing</b><strong>{active}</strong></p>
        <p><b>Published verification</b><strong>{retired ? 'K2' : published ? 'K1 + K2' : 'K1'}</strong></p>
        <p><b>T+{clock} min</b><strong>{clock<5?'K1 fixture receipt in window':'K1 fixture receipt expired'}</strong></p>
      </div>
      <div className="so-controls">
        <button type="button" disabled={clock===5||active==='K1'} onClick={()=>{setClock(5);setMessage(undefined);report()}}>Reach K1 receipt deadline</button>
        <button type="button" disabled={retired} onClick={()=>{
          if(active==='K1'||clock<5){observe('hold','Retirement held. K1 is still active or an old receipt remains valid.');return}
          setRetired(true);observe('retired','Retirement verified. Only K2 remains in the published set.')
        }}>Review K1 retirement</button>
        <button type="button" onClick={()=>{
          if(active==='K2'&&published&&!retired&&clock<5){observe('overlap','K2 signs new work and both verification keys still cover valid fixture receipts.');return}
          setMessage('A valid old receipt and an active replacement must overlap to record this observation.');report()
        }}>Compare both receipt paths</button>
      </div>
      <p className="so-note" role="status">{message??'Start with the current receipt and a bounded five-minute lifetime.'} {records.length}/3 observations.</p>
      <small>This is the planned rotation fixture. An exposed key can require an emergency response with a different retirement policy.</small>
    </section>
  )
}
