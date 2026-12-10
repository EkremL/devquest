import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './test-context-cutaway.css'

type Props={report:ReportActivity}
const sources=[
  {label:'No principal fixture',principal:'Anonymous or absent',authority:'None'},
  {label:'Mock user with role',principal:'Spring Security User',authority:'ROLE_REPORT_READER'},
  {label:'Scoped application fixture',principal:'ReportPrincipal',authority:'report:read'},
] as const
const outcomes=['Unestablished identity','Type or grant mismatch','Report context accepted'] as const
export function TestContextCutaway({report}:Props){
  const [source,setSource]=useState(0)
  const [seen,setSeen]=useState<number[]>([])
  const [notice,setNotice]=useState<string>()
  function decide(value:number){
    if(value!==source){setNotice('Check the installed type and exact authority together.');report();return}
    const next=[...new Set([...seen,source])]
    setSeen(next)
    setNotice(outcomes[source]+'. '+(source===2?'The synthetic context matches the production contract.':'The request does not supply the required principal and capability.'))
    report(next.length===sources.length)
  }
  return <section className="engr test-context-cutaway" aria-label="Synthetic security context object inspection">
    <h3>Inspect what the test put in the context.</h3>
    <p>The report fixture checks both an application principal type and an exact capability.</p>
    <div className="engr-controls">{sources.map(({label},index)=><button key={label} type="button" aria-pressed={source===index}
      onClick={()=>{setSource(index);setNotice(undefined);report()}}>{label}</button>)}</div>
    <div className="context-shell"><small>SecurityContext · controlled fixture</small><div className="context-sections">
      <div><small>Principal type</small><code>{sources[source].principal}</code></div>
      <div><small>Granted authorities</small><code>{sources[source].authority}</code></div>
      <div><small>Credential verification</small><strong>Outside this fixture</strong></div>
    </div></div>
    <div className="engr-controls">{outcomes.map((label,index)=><button key={label} type="button" onClick={()=>decide(index)}>{label}</button>)}</div>
    <p className="engr-result" role="status">{notice??'Read the object before recording the expected case.'} {seen.length}/3 outcomes verified.</p>
  </section>
}
const requests=['Anonymous read','Authenticated write without proof','Authenticated write with proof'] as const
export function ContextScopeSuite({report}:Props){
  const [security,setSecurity]=useState(false)
  const [realistic,setRealistic]=useState(false)
  const [checks,setChecks]=useState<Record<string,string>>({})
  function edit(change:()=>void){change();setChecks({});report()}
  function probe(index:number){
    const result=!security?'Security boundary absent from this harness':index===0?'401 · entry point':
      !realistic?'Wrong application principal shape':index===1?'403 · request proof missing':'200 · intended write observed'
    const next={...checks,[requests[index]]:result}
    setChecks(next)
    report(security&&realistic&&Object.keys(next).length===requests.length)
  }
  return <section className="engr context-scope-suite" aria-label="Test fixture scope and proof controls">
    <h3>Make each green result claim the right boundary.</h3>
    <p>Wire the filter chain and correct identity shape. Verify the anonymous, missing-proof and legitimate paths independently.</p>
    <div className="engr-controls">
      <button type="button" aria-pressed={security} onClick={()=>edit(()=>setSecurity(!security))}>Apply Spring Security filters</button>
      <button type="button" aria-pressed={realistic} onClick={()=>edit(()=>setRealistic(!realistic))}>Use application principal fixture</button>
    </div>
    {requests.map((name,index)=><div className="context-trial" key={name}><button type="button" onClick={()=>probe(index)}>{name}</button><small>{checks[name]??'Evidence pending'}</small></div>)}
    <p className="engr-result" role="status">{Object.keys(checks).length}/3 evidence points for this configuration. Changing a fixture clears earlier evidence.</p>
  </section>
}
