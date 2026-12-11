import { useState } from 'react'
import { BadgeCheck, Database, Fingerprint, LockKeyhole } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './identity-lifecycle-graph.css'

type Props={report:ReportActivity}
const readings=['Check new sign-in','Check already issued grant','Check live status'] as const
const checkpoints=['true:false:0','false:false:0','false:false:1','false:false:2','false:true:1']
export function IdentityLifecycleGraph({report}:Props){
  const [active,setActive]=useState(true)
  const [expired,setExpired]=useState(false)
  const [receipts,setReceipts]=useState<Record<string,string>>({})
  const [seen,setSeen]=useState<string[]>([])
  const [lastReceipt,setLastReceipt]=useState<string>()
  function inspect(index:number){
    const values=[active?'Sign-in permitted':'New sign-in held · account disabled',
      expired?'Local grant expired':'The existing grant remains within its validity window',
      active?'Current directory status eligible':'Live authority reports account disabled']
    setReceipts({...receipts,[readings[index]]:values[index]})
    setLastReceipt(values[index])
    const next=[...new Set([...seen,[active,expired,index].join(':')])]
    setSeen(next);report(checkpoints.every(item=>next.includes(item)))
  }
  function change(action:()=>void){action();setReceipts({});setLastReceipt(undefined);report()}
  return <Station title="Disable the directory account and follow what changes." variant="identity-lifecycle">
    <p>One resource trusts a bounded local token. A separate checkpoint obtains current account status. Probe both after changing the directory record.</p>
    <div className="identity-directory">
      <Database size={26} aria-hidden="true"/><div><b>Directory account U-34</b><small>{active?'Active':'Disabled'}</small></div>
      <button type="button" aria-pressed={!active} onClick={()=>change(()=>setActive(!active))}>{active?'Disable account':'Reactivate account'}</button>
    </div>
    <div className="identity-spread">{readings.map((name,index)=>{
      const Icon=[Fingerprint,LockKeyhole,BadgeCheck][index]
      return <div key={name}><Icon size={22} aria-hidden="true"/><button type="button" onClick={()=>inspect(index)}>{name}</button>
        <strong>{receipts[name]??'Awaiting observation'}</strong></div>
    })}</div>
    <button type="button" aria-pressed={expired} onClick={()=>change(()=>setExpired(!expired))}>{expired?'Return before grant expiry':'Advance past grant expiry'}</button>
    <Readout>{lastReceipt??'Probe all three consumers after disabling the account. Compare before and after expiry.'} {checkpoints.filter(item=>seen.includes(item)).length}/5 observations.</Readout>
  </Station>
}

const vendors=['Custom provider','Self-hosted platform','Managed platform'] as const
const dimensions=['Centralized sign-in and MFA','Deployment boundary','Provider patch ownership','Application record policy'] as const
export function IdentityOperationsDecision({report}:Props){
  const [restricted,setRestricted]=useState(false)
  const [operator,setOperator]=useState(false)
  const [design,setDesign]=useState<typeof vendors[number]>('Custom provider')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const responsibilities={
    'Custom provider':['Organization builds and verifies capabilities','Organization operates the system','Organization maintains foundation','Each resource'],
    'Self-hosted platform':['Established platform under configuration','Organization hosts it inside the boundary','Local platform team patches runtime','Each resource'],
    'Managed platform':['Provider delivers contracted features','Contracted service boundary','Provider operates platform patches under contract','Each resource'],
  } as const
  const reason=design==='Custom provider'?'The specific engineering budget does not fund building and maintaining the platform.':
    design==='Managed platform'&&restricted?'Policy requires the identity system within the organization’s hosting boundary.':
    design==='Self-hosted platform'&&!operator?'The defined operating plan has no team accountable for patching and availability.':
    'This deployment has an accountable operator and keeps current record permissions in the resource.'
  const fits=design!=='Custom provider'&&(design==='Managed platform'?!restricted:operator)
  function review(){
    const next=fits?[...new Set([...seen,restricted?'restricted':design==='Managed platform'?'managed':'other'])]:seen
    setSeen(next);setChecked(true);report(next.includes('managed')&&next.includes('restricted'))
  }
  function update(change:()=>void){change();setChecked(false);report()}
  return <Station title="Change one constraint and revisit the operating model." variant="identity-operations">
    <p>The organization wants central identity and MFA. Begin without internal platform staff. Then require local hosting and assign a team.</p>
    <div className="ds-tools"><button type="button" aria-pressed={restricted} onClick={()=>update(()=>setRestricted(!restricted))}>Require local hosting</button>
      <button type="button" aria-pressed={operator} onClick={()=>update(()=>setOperator(!operator))}>Assign platform operations team</button></div>
    <div className="identity-vendor-select">{vendors.map(name=><button key={name} type="button" aria-pressed={design===name} onClick={()=>update(()=>setDesign(name))}>{name}</button>)}</div>
    <dl className="identity-responsibility">{dimensions.map((name,index)=><div key={name}><dt>{name}</dt><dd>{responsibilities[design][index]}</dd></div>)}</dl>
    <button type="button" className="ds-advance" onClick={review}>Review the operating contract</button>
    <Readout tone={checked?(fits?'pass':'hold'):undefined}>{checked?reason:'Requirements determine the outcome for this fictional organization.'} {seen.filter(item=>item!=='other').length}/2 operating contracts confirmed.</Readout>
  </Station>
}
