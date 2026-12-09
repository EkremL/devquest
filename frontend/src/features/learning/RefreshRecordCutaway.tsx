import { useState } from 'react'
import { Archive, KeySquare, ScanLine } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './refresh-record-cutaway.css'

type Props={report:ReportActivity}
const specimens=[
  {name:'Specimen A',source:'Generation evidence missing',eligible:false},
  {name:'Specimen B',source:'Approved CSPRNG fixture receipt',eligible:true},
] as const
export function RefreshRecordCutaway({report}:Props) {
  const [selected,setSelected]=useState(0)
  const [opened,setOpened]=useState(false)
  const [result,setResult]=useState<string>()
  const [verified,setVerified]=useState<number[]>([])
  const specimen=specimens[selected]
  function inspect(){
    setOpened(true);setResult(undefined);report()
  }
  function checkIssuer(){
    if(!opened){setResult('Open the issuance receipt before reaching a conclusion.');report();return}
    const next=[...new Set([...verified,selected])]
    setVerified(next)
    setResult(specimen.eligible?'Generation evidence meets the controlled issuer profile.':'Shape agrees with the profile, but generation quality is unverified.')
    report(next.length===2)
  }
  return <section className="sl rr-cutaway" aria-label="Opaque credential custody cutaway">
    <header><ScanLine aria-hidden="true"/><div><h3>Two opaque forms. Only one receipt establishes provenance.</h3><p>Hold the wire shape constant and inspect what the issuer can actually verify.</p></div></header>
    <div className="sl-controls" role="group" aria-label="Fictional credential specimens">{specimens.map((caseData,index)=><button
      type="button" key={caseData.name} aria-pressed={selected===index} onClick={()=>{setSelected(index);setOpened(false);setResult(undefined);report()}}>{caseData.name}</button>)}</div>
    <div className="rr-exploded">
      <div><KeySquare aria-hidden="true"/><small>Client envelope</small><strong>Opaque · 32 bytes in fixture</strong>
        <span>Displayed shape contains no identity claims</span></div>
      <div><small>Issuer record</small><strong>Verifier · linked account</strong><span>Lookup label plus device reference</span></div>
      <div data-opened={opened}><small>Issuance receipt</small><button type="button" onClick={inspect}>Reveal generation evidence</button>
        {opened&&<strong>{specimen.source}</strong>}</div>
    </div>
    <div className="sl-controls"><button type="button" onClick={checkIssuer}>Check issuance evidence</button><span>{verified.length} / 2 specimens verified</span></div>
    <p role="status">{result??'The database verifier and issuer provenance answer different questions.'}</p>
    <small>Fixture metadata only. The cutaway does not generate, expose or transmit a credential.</small>
  </section>
}

const rows=[
  {id:'A-04',description:'Active · exp t=24',keep:true,reason:'Current eligibility is separate from age.'},
  {id:'A-09',description:'Retired · successor linked',keep:true,reason:'Keep linked records while incident retention applies.'},
  {id:'B-11',description:'Expired · no link · retention passed',keep:false,reason:'This unlinked row is beyond the stated retention window.'},
  {id:'B-16',description:'Expired · still in retention',keep:true,reason:'Expiry ends eligibility but retention has its own cutoff.'},
] as const
export function RefreshRetentionTray({report}:Props) {
  const [selected,setSelected]=useState<number>()
  const [probed,setProbed]=useState<number[]>([])
  const [marked,setMarked]=useState<number[]>([])
  const [applied,setApplied]=useState(false)
  const [refused,setRefused]=useState(false)
  const [result,setResult]=useState<string>()
  function inspect(index:number){
    setSelected(index)
    setProbed([...new Set([...probed,index])])
    setResult(`Index located ${rows[index].id}. ${rows[index].reason}`)
    report()
  }
  function apply(){
    const ready=marked.length===1&&!rows[marked[0]].keep
    if(!ready)setRefused(true)
    setApplied(ready)
    setResult(ready?'Only B-11 was removed from the fictional store. The current and linked records remain.':
      'Cleanup withheld. Reconcile the selected rows with expiry, links and policy retention.')
    report(ready&&refused&&probed.length===4)
  }
  return <section className="sl rr-retention" aria-label="Refresh record index and retention tray">
    <header><Archive aria-hidden="true"/><div><h3>Keep the evidence after eligibility ends.</h3><p>Inspect the rows and apply cleanup under the fixed retention policy.</p></div></header>
    <ul className="rr-records">{rows.map((item,index)=><li key={item.id} data-removed={applied&&marked.includes(index)}>
      <button type="button" aria-pressed={selected===index} disabled={applied&&marked.includes(index)} onClick={()=>inspect(index)}>
        <b>{item.id}</b><small>{applied&&marked.includes(index)?'Removed':item.description}</small></button>
      <button type="button" aria-label={`Select ${item.id} for cleanup`} aria-pressed={marked.includes(index)} disabled={applied}
        onClick={()=>{setMarked(marked.includes(index)?marked.filter(i=>i!==index):[...marked,index]);setResult(undefined);report()}}>{marked.includes(index)?'Selected':'Select'}</button>
    </li>)}</ul>
    <div className="sl-controls"><button type="button" disabled={applied} onClick={apply}>Validate and apply retention</button>
      {applied&&<button type="button" onClick={()=>{setApplied(false);setMarked([]);setSelected(undefined);setResult(undefined);report()}}>Reopen fixture tray</button>}</div>
    <p role="status">{result??'Use each lookup label to inspect its lifecycle before selecting records.'}</p>
    <small>Retention fixture at t=18. An indexed selector finds metadata. It proves neither credential verification nor eligibility to renew.</small>
  </section>
}
