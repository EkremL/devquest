import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './collaborator-ledger.css'

type Props={report:ReportActivity}
const accounts=[
  {name:'New account',state:'Name available',lookup:'No matching account',encode:'Encoder called once',write:'Create called once'},
  {name:'Existing account',state:'Name already registered',lookup:'Matching account found',encode:'Encoder skipped',write:'Create skipped'},
  {name:'Storage unavailable',state:'Could not establish availability',lookup:'Lookup failed',encode:'Encoder skipped',write:'Create skipped'},
] as const
const collaborators=['Repository lookup','Password encoding','Account persistence'] as const
export function CollaboratorLedger({report}:Props) {
  const [active,setActive]=useState(0)
  const [inspected,setInspected]=useState(false)
  const [verified,setVerified]=useState<number[]>([])
  const [notice,setNotice]=useState<string>()
  const fixture=accounts[active]
  function check(calls:string){
    const expected=active===0?'All three boundaries':'Repository only'
    if(!inspected||calls!==expected){
      setNotice(inspected?'The ledger shows a different call footprint.':'Inspect the actual collaborator receipt first.')
      report()
      return
    }
    const next=[...new Set([...verified,active])]
    setVerified(next)
    setNotice(active===0?'The eligible unit path reaches encoding and account persistence.':'The configured check refuses before encoding or persistence.')
    report(next.length===accounts.length)
  }
  return <section className="engr collaborator-ledger" aria-label="Registration service collaborator evidence">
    <h3>Read the call receipt before trusting the return.</h3>
    <p>Compare a new account with an existing name and a lookup failure. Record which dependencies were reached.</p>
    <div className="engr-controls">{accounts.map(({name},index)=><button key={name} type="button" aria-pressed={active===index} onClick={()=>{
      setActive(index);setInspected(false);setNotice(undefined);report()
    }}>{name}</button>)}</div>
    <div className="collaboration-receipt"><small>Service input</small><strong>{fixture.state}</strong>
      <dl aria-label="Call order">{collaborators.map((label,index)=><div key={label}
        data-call={!inspected?'pending':index>0&&active!==0?'skipped':index===0&&active===2?'failed':'reached'}>
        <dt>{label}</dt><dd>{!inspected?'Awaiting result':[fixture.lookup,fixture.encode,fixture.write][index]}</dd>
      </div>)}</dl>
    </div>
    <div className="engr-controls">
      <button type="button" onClick={()=>{setInspected(true);setNotice(undefined);report()}}>Read collaborator receipt</button>
      {['Repository only','All three boundaries'].map(choice=><button key={choice} type="button" onClick={()=>check(choice)}>{choice}</button>)}
    </div>
    <p className="engr-result" role="status">{notice??'The fixed fixture varies name availability and repository evidence.'} {verified.length}/3 verified.</p>
  </section>
}

const checks=['Decision','Persisted transition','Uncalled issuer'] as const
const regressions=['Wrong reuse decision','Extra replacement record','Unexpected issuer call'] as const
export function RenewalUnitAudit({report}:Props) {
  const [chosen,setChosen]=useState<number[]>([0])
  const [ran,setRan]=useState(false)
  const [weak,setWeak]=useState(false)
  function run(){
    setRan(true)
    const hasGap=weak||chosen.length<checks.length
    setWeak(hasGap)
    report(hasGap&&chosen.length===checks.length)
  }
  return <section className="engr renewal-audit" aria-label="Refresh unit assertion coverage">
    <h3>Add assertions that would catch a false green.</h3>
    <p>The same retired-input fixture is checked by the decision, requested persistence and issuing collaborator.</p>
    <div className="renewal-assertions">{checks.map((name,index)=><div key={name}>
      <button type="button" aria-pressed={chosen.includes(index)} onClick={()=>{
        setChosen(chosen.includes(index)?chosen.filter(item=>item!==index):[...chosen,index]);setRan(false);report()
      }}>{name}</button>
      <span>{regressions[index]}</span><b>{!ran?'Pending':chosen.includes(index)?'Caught':'Survived'}</b>
    </div>)}</div>
    <button type="button" onClick={run}>Verify the unit suite</button>
    <p className="engr-result" role="status">{!ran?'Start with the existing decision assertion.':chosen.length===3?'All three seeded regressions are distinguished.':'The current test can pass despite a changed collaborator effect.'}</p>
  </section>
}
