import { useState } from 'react'
import { ArrowRight, Route, Webhook } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './oauth-handoff-theater.css'

type Props={report:ReportActivity}
const touchpoints=[
  {from:'Client',to:'Authorization endpoint',artifact:'Permission request and PKCE challenge',channel:'Browser'},
  {from:'Resource owner',to:'Authorization server',artifact:'Consent recorded for the requested scope',channel:'Browser'},
  {from:'Authorization server',to:'Client callback',artifact:'Authorization code and transaction state return',channel:'Browser'},
  {from:'Public client',to:'Token endpoint',artifact:'Code and original verifier checked',channel:'Back channel'},
  {from:'Client',to:'Resource server',artifact:'Resource grant presented and local scope checked',channel:'API channel'},
] as const
const outcomes=['Protected read allowed','Callback correlation refused','Code redemption refused'] as const
export function OAuthHandoffTheater({report}:Props){
  const [scenario,setScenario]=useState(0)
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<number[]>([])
  const finish=scenario===0?5:scenario===1?3:4
  function next(){
    const count=step+1;setStep(count)
    if(count!==finish){report();return}
    const recorded=[...new Set([...seen,scenario])]
    setSeen(recorded);report(recorded.length===outcomes.length)
  }
  const caseNames=['Matching transaction','Wrong callback state','Different verifier'] as const
  return <Station title="Follow the grant across three communication channels." variant="oauth-handoff">
    <p>The console uses Authorization Code with PKCE. A callback belongs to one initiating transaction. Redemption proves possession of that transaction’s verifier.</p>
    <div className="ds-tools">{caseNames.map((name,index)=><button type="button" key={name} aria-pressed={scenario===index} onClick={()=>{setScenario(index);setStep(0);report()}}>{name}</button>)}</div>
    <ol className="oauth-exchange" aria-label="Procedure from browser to token endpoint and resource">
      {touchpoints.map(({from,to,artifact,channel},index)=>{
        const refused=scenario!==0&&index===finish-1&&step===finish
        const skipped=index>=finish&&step===finish
        return <li key={artifact} data-frame={refused?'held':skipped?'skipped':step>index?'reached':undefined}>
          <small>{channel}</small><b>{from}</b><ArrowRight size={18} aria-hidden="true"/><b>{to}</b>
          <span>{refused?outcomes[scenario]:skipped?'Skipped':step>index?artifact:'Awaiting prior step'}</span></li>
      })}
    </ol>
    <button type="button" className="ds-advance" disabled={step===finish} onClick={next}>Advance protocol message</button>
    <Readout tone={step===finish?(scenario===0?'pass':'hold'):undefined}>{step===finish?outcomes[scenario]:'Message '+step+' of '+touchpoints.length+' observed.'} {seen.length}/3 transactions resolved.</Readout>
  </Station>
}

const purposes=['Delegated console read','Scheduled statistics'] as const
const routes=['Authorization Code + PKCE','Client Credentials'] as const
export function OAuthGrantDestination({report}:Props){
  const [job,setJob]=useState(0)
  const [choice,setChoice]=useState<number>()
  const [control,setControl]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const [outcome,setOutcome]=useState<string>()
  function send(){
    const result=choice===undefined?'Attach a grant path first':choice!==job?
      'Wrong grant for the intended actor':control?'Resource refused the missing scope':'Resource accepted the verified scoped grant'
    setOutcome(result)
    if(choice===undefined||choice!==job){report();return}
    const next=[...new Set([...seen,job+':'+control])]
    setSeen(next);report(next.length===4)
  }
  return <Station title="Give each operation its own grant path." variant="oauth-destinations">
    <p>The console represents a person. The scheduled worker uses its own identity. Verify each purpose with an allowed and a missing-scope control.</p>
    <div className="oauth-channel-select">{purposes.map((name,index)=><button key={name} type="button" aria-pressed={job===index} onClick={()=>{setJob(index);setChoice(undefined);setOutcome(undefined);report()}}><Route size={15} aria-hidden="true"/> {name}</button>)}</div>
    <div className="oauth-route-select">{routes.map((name,index)=><button type="button" key={name} aria-pressed={choice===index} onClick={()=>{setChoice(index);setOutcome(undefined);report()}}><Webhook size={15} aria-hidden="true"/> {name}</button>)}</div>
    <div className="ds-tools"><button type="button" aria-pressed={control} onClick={()=>{setControl(!control);setOutcome(undefined);report()}}>Use missing-scope control</button>
      <button type="button" className="ds-advance" onClick={send}>Inspect resource decision</button></div>
    <Readout>{outcome??'Select the intended caller and route.'} {seen.length}/4 scoped outcomes verified.</Readout>
  </Station>
}
