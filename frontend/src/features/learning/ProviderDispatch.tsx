import { useState } from 'react'
import { ArrowRight, Cable } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './provider-dispatch.css'

type Props = { report: ReportActivity }
const evidence = [
  {key:'password',label:'Password input',type:'UsernamePasswordAuthenticationToken',provider:'DAO provider',result:'Verified password identity'},
  {key:'bearer',label:'Bearer input',type:'BearerTokenAuthenticationToken',provider:'JWT provider',result:'Verified JWT identity'},
  {key:'unsupported',label:'Unbound fixture input',type:'FixtureAuthentication',provider:'No supported provider',result:'ProviderNotFoundException'},
] as const
const callers = [
  {title:'ProviderManager',hint:'Receives the request token and inspects the configured providers.'},
  {title:'DAO provider',hint:'supports accepts the username/password class.'},
  {title:'JWT provider',hint:'supports accepts the bearer token class.'},
  {title:'No supported provider',hint:'No configured provider supports the fixture class.'},
] as const

export function ProviderPatchBay({report}:Props) {
  const [fixture,select]=useState(0)
  const [stage,advance]=useState(0)
  const [prediction,predict]=useState<string>()
  const [seen,mark]=useState<string[]>([])
  const request=evidence[fixture]
  const verdict=prediction===request.provider
  function step() {
    if(stage===2){advance(0);predict(undefined);return}
    if(stage===1&&verdict){
      const next=[...new Set([...seen,request.key])]
      mark(next)
      report(next.length===evidence.length)
    }else report(seen.length===evidence.length)
    advance(stage+1)
  }
  return <div className="provider-dispatch" data-provider="patch">
    <header><p><Cable aria-hidden="true" size={17}/> Authentication input · provider ports</p><h3>Which collaborator can evaluate this token?</h3>
      <p>Connect the typed input to the expected destination. The fixed manager has two providers and no parent.</p></header>
    <div className="pd-fixtures" role="group" aria-label="Authentication fixtures">{evidence.map((entry,index)=>
      <button type="button" key={entry.key} aria-pressed={index===fixture} onClick={()=>{select(index);advance(0);predict(undefined)}}>{entry.label}</button>)}</div>
    <div className="pd-bay">
      <div className="pd-input"><small>Typed input</small><code>{request.type}</code><ArrowRight aria-hidden="true" size={18}/><strong>{callers[0].title}</strong><p>{callers[0].hint}</p></div>
      <ul aria-label="Possible routing outcomes">{callers.slice(1).map(entry=><li key={entry.title} data-port={stage>0&&entry.title===request.provider?'reached':'pending'}>
        <button type="button" aria-pressed={prediction===entry.title} disabled={stage>0} onClick={()=>predict(entry.title)}>{entry.title}</button>
        {stage>0&&<small>{entry.title===request.provider?entry.hint:'Skipped for this input.'}</small>}
      </li>)}</ul>
    </div>
    <button type="button" disabled={stage===0&&!prediction} onClick={step}>{['Check dispatch','Inspect returned result','Try this input again'][stage]}</button>
    <p className="pd-receipt" role="status">{stage===0?'Predict which port receives the call.':stage===1?
      (verdict?'Prediction confirmed. ':'Review the selected port and retry this input. ') + request.provider + '.':
      request.result + (fixture===0?' after account lookup and proof comparison.':fixture===1?' after verification by the configured decoder.':'. No Authentication is returned.')} {seen.length} of 3 predicted paths verified.</p>
  </div>
}

const cases = [
  { key:'valid',label:'Active account · matching proof',outcome:'Trusted Authentication',lookup:'Active account',proof:'Matched' },
  { key:'bad',label:'Active account · mismatched proof',outcome:'BadCredentialsException',lookup:'Active account',proof:'Did not match' },
  { key:'locked',label:'Locked account · matching proof',outcome:'LockedException',lookup:'Locked account',proof:'No accepted proof' },
] as const

export function ProviderReleaseContract({report}:Props) {
  const [dao,wire]=useState(false)
  const [unsupported,remember]=useState(false)
  const [last,show]=useState<{name:string; lookup:string; proof:string; output:string}>()
  const [seen,mark]=useState<string[]>([])
  function sample(item:typeof cases[number]){
    if(!dao){
      remember(true)
      show({name:item.label,lookup:'Skipped',proof:'Skipped',output:'ProviderNotFoundException'})
      report(seen.length===cases.length)
      return
    }
    const next=[...new Set([...seen,item.key])]
    mark(next)
    show({name:item.label,lookup:item.lookup,proof:item.proof,output:item.outcome})
    report(unsupported&&next.length===cases.length)
  }
  return <div className="provider-dispatch" data-provider="contract">
    <header><p>Release check · password integration</p><h3>Restore the password route.</h3>
      <p>The manager starts with only a JWT provider. Observe the unsupported path, attach the DAO provider, then verify three password results.</p></header>
    <div className="pd-roster"><span>ProviderManager</span><span>01 · JWT provider</span>
      <button type="button" aria-pressed={dao} onClick={()=>{wire(!dao);show(undefined)}}>{dao?'Detach DAO provider':'Attach DAO provider'}</button></div>
    <div className="pd-fixtures" role="group" aria-label="Password release fixtures">{cases.map(item=><button type="button" key={item.key} onClick={()=>sample(item)}>{item.label}</button>)}</div>
    <dl className="pd-return">
      <div><dt>Account lookup</dt><dd>{last?.lookup??'Pending'}</dd></div>
      <div><dt>Proof result</dt><dd>{last?.proof??'Pending'}</dd></div>
      <div><dt>Manager result</dt><dd>{last?.output??'Pending'}</dd></div>
    </dl>
    <p className="pd-receipt" role="status">{last?last.name+'. '+(last.output==='Trusted Authentication'?
      'The integration can associate the result with its holder.':last.output==='ProviderNotFoundException'?
      'No provider supports the password token.':last.output==='LockedException'?
      'Account rejection prevents success and stops ProviderManager from consulting later providers.':
      'The configured DAO provider rejected the proof. No other provider supports this token.'):'Choose a password fixture to inspect the manager receipt.'} {Number(unsupported)+seen.length} of 4 outcomes collected.</p>
  </div>
}
