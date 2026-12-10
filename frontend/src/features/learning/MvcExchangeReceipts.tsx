import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './mvc-exchange-receipts.css'

type Props={report:ReportActivity}
const cases=[
  { label:'Public status', status:'200', writer:'Public controller', effect:'Zero new report rows' },
  { label:'Missing identity', status:'401', writer:'Authentication entry point', effect:'Zero new report rows' },
  { label:'Valid principal, missing permission', status:'403', writer:'Access-denied handler', effect:'Zero new report rows' },
  { label:'Entitled report writer', status:'201', writer:'Reports controller', effect:'One committed report row' },
] as const
const evidence=['Status','Response owner','Stored effect'] as const
export function EndpointReceiptInspector({report}:Props){
  const [active,setActive]=useState(0)
  const [opened,setOpened]=useState<number[]>([])
  const [seen,setSeen]=useState<number[]>([])
  const [notice,setNotice]=useState<string>()
  const fixture=cases[active]
  const contents=[fixture.status,fixture.writer,fixture.effect]
  function verify(){
    if(opened.length!==3){setNotice('The status alone cannot establish reached code or side effects.');report();return}
    const next=[...new Set([...seen,active])]
    setSeen(next)
    setNotice('Receipt verified for this route, response writer and stored effect.')
    report(next.length===cases.length)
  }
  return <section className="engr mvc-receipt-inspector" aria-label="Endpoint response and stored effect receipts">
    <h3>Open the response and the stored effect together.</h3>
    <p>The fixture needs different response writers for missing authentication and insufficient permission.</p>
    <div className="engr-controls">{cases.map(({label},index)=><button type="button" key={label} aria-pressed={active===index} onClick={()=>{
      setActive(index);setOpened([]);setNotice(undefined);report()
    }}>{label}</button>)}</div>
    <div className="mvc-receipt-strip">{evidence.map((name,index)=><button key={name} type="button" aria-pressed={opened.includes(index)}
      onClick={()=>{setOpened([...new Set([...opened,index])]);setNotice(undefined);report()}}>
      <small>{name}</small><strong>{opened.includes(index)?contents[index]:'Open observation'}</strong></button>)}</div>
    <div className="engr-controls"><button type="button" onClick={verify}>Verify exchange receipt</button></div>
    <p className="engr-result" role="status">{notice??'Open each independent artifact before accepting this test.'} {seen.length}/4 receipts verified.</p>
  </section>
}

const identityRows=[
  {label:'Owner with write capability',owns:true,manages:false,admin:false,capable:true},
  {label:'Peer with write capability',owns:false,manages:false,admin:false,capable:true},
  {label:'Manager of current workspace',owns:false,manages:true,admin:false,capable:true},
  {label:'Administrator without capability',owns:false,manages:false,admin:true,capable:false},
] as const
export function ScopeAssertionGrid({report}:Props){
  const [observed,setObserved]=useState<number[]>([])
  const [effects,setEffects]=useState(false)
  const [note,setNote]=useState<string>()
  function exercise(input:number){
    const row=identityRows[input]
    const allowed=row.capable&&(row.owns||row.manages||row.admin)
    const next=effects?[...new Set([...observed,input])]:observed
    setObserved(next)
    setNote(allowed?'201 · handler reached. '+(effects?'One committed row observed.':'Stored effect unasserted.'):
      '403 · permission or trusted relationship refused. '+(effects?'Zero new rows observed.':'Stored effect unasserted.'))
    report(next.length===identityRows.length)
  }
  return <section className="engr mvc-scope-grid" aria-label="Role scope and stored effect assertions">
    <h3>Hold the request constant. Change the actual relationship.</h3>
    <p>The policy requires both write capability and a trusted owner, current manager or administrator relation.</p>
    <div className="engr-controls"><button type="button" aria-pressed={effects} onClick={()=>{
      setEffects(!effects);setObserved([]);setNote(undefined);report()
    }}>Assert the stored effect</button></div>
    <div className="mvc-scope-lines">{identityRows.map((row,index)=><div key={row.label}><button type="button" onClick={()=>exercise(index)}>{row.label}</button><small>{observed.includes(index)?'Asserted':'Pending'}</small></div>)}</div>
    <p className="engr-result" role="status">{note??'Verify all four cases when both response and stored-state assertions are active.'} {observed.length}/4 cases.</p>
  </section>
}
