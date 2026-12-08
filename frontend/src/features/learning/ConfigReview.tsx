import { useState } from 'react'
import { GitCompare, Layers, MoveUp } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './config-review.css'

type Props = {report:ReportActivity}
const rules = [
  {id:'deny',label:'"/api/**" → denyAll()',hint:'Broad fallback within /api'},
  {id:'status',label:'GET "/api/status" → permitAll()',hint:'Public health route'},
  {id:'profile',label:'GET "/api/profile" → authenticated()',hint:'Require a verified caller'},
  {id:'fallback',label:'anyRequest() → denyAll()',hint:'Catch-all chain guard'},
] as const
const probes = [
  {id:'status',method:'GET',path:'/api/status',verified:false},
  {id:'profile',method:'GET',path:'/api/profile',verified:true},
  {id:'anonymous',method:'GET',path:'/api/profile',verified:false},
  {id:'method',method:'POST',path:'/api/status',verified:false},
  {id:'fallback',method:'GET',path:'/health-details',verified:true},
] as const
type Probe = typeof probes[number]
type Result = {winner:typeof rules[number]; outcome:string}

export function matchReviewRule(probe:Probe, narrowFirst:boolean):Result {
  if(narrowFirst&&probe.id==='status')return {winner:rules[1],outcome:'Public rule permits'}
  if(narrowFirst&&(probe.id==='profile'||probe.id==='anonymous'))
    return {winner:rules[2],outcome:probe.verified?'Verified caller permitted':'Verified caller required'}
  if(probe.path.startsWith('/api/'))return {winner:rules[0],outcome:'Denied'}
  return {winner:rules[3],outcome:'Denied'}
}

export function ConfigRuleDiff({report}:Props) {
  const [changed,move]=useState(false)
  const [rows,record]=useState<Partial<Record<Probe['id'],Result>>>({})
  const [shadow,observe]=useState(false)
  const ordered=changed?[rules[1],rules[2],rules[0],rules[3]]:rules
  function probe(request:Probe){
    const result=matchReviewRule(request,changed)
    const next={...rows,[request.id]:result}
    const observed=shadow||(request.id==='status'&&result.winner.id==='deny')
    record(next)
    observe(observed)
    report(changed&&observed&&Object.keys(next).length===probes.length)
  }
  return <section className="config-review" data-config-review="diff">
    <header><p><GitCompare size={16} aria-hidden="true"/> Policy diff · first matching rule</p><h3>Move the narrow rules without opening their neighbors.</h3>
      <p>Probe the shadowed public GET, then change the rule order and build the authorization evidence matrix. Earlier filters, including CSRF, are outside this matcher-only experiment.</p></header>
    <div className="cr-rules">
      <ol aria-label="Ordered configuration">{ordered.map((rule,index)=><li key={rule.id} data-moved={changed&&(rule.id==='status'||rule.id==='profile')}>
        <span>{index+1}</span><code>{rule.label}</code><small>{rule.hint}</small>
      </li>)}</ol>
      <button type="button" aria-pressed={changed} onClick={()=>{move(!changed);record({})}}><MoveUp size={17} aria-hidden="true"/>{changed?'Restore broad first':'Move exact rules above broad deny'}</button>
    </div>
    <table className="cr-matrix"><caption>Independent request authorization probes</caption>
      <thead><tr><th scope="col">Request</th><th scope="col">First match</th><th scope="col">Result</th></tr></thead>
      <tbody>{probes.map(request=><tr key={request.id}>
        <th scope="row"><button type="button" onClick={()=>probe(request)}>{request.method} {request.path}<small>{request.verified?'Verified':'Anonymous'}</small></button></th>
        <td>{rows[request.id]?.winner.hint??'—'}</td><td>{rows[request.id]?.outcome??'Pending'}</td>
      </tr>)}</tbody>
    </table>
    <p className="cr-receipt" role="status">{shadow?'Shadowed public route observed.':'Observe how the broad deny shadows the exact public GET.'} {changed?Object.keys(rows).length+' of 5 revised rules probed.':'Move the narrow rules and rerun the matrix.'}</p>
  </section>
}

export function ContextPolicyReview({report}:Props) {
  type Mode = 'session'|'stateless'
  const [mode,select]=useState<Mode>('session')
  const [step,move]=useState(0)
  const [seen,verify]=useState<Mode[]>([])
  function run(){
    if(step===0){move(1);report(seen.length===2);return}
    if(step===1){
      const next=[...new Set([...seen,mode])]
      verify(next)
      report(next.length===2)
    }
    move(step===1?2:0)
  }
  return <section className="config-review" data-config-review="continuity">
    <header><p><Layers size={16} aria-hidden="true"/> Context policy · two separate requests</p><h3>The first GET passed. What about the next?</h3>
      <p>The first protected GET has valid evidence. For the second, submit only the same existing session identifier. The session-backed profile explicitly saves after authentication, and the stateless profile does not read authentication from the HTTP session.</p></header>
    <div className="cr-profiles" role="group" aria-label="Security context policy">
      <button type="button" aria-pressed={mode==='session'} onClick={()=>{select('session');move(0)}}>Session repository</button>
      <button type="button" aria-pressed={mode==='stateless'} onClick={()=>{select('stateless');move(0)}}>STATELESS policy</button>
    </div>
    <div className="cr-handoff">
      <div><span>GET ① · verified proof</span><strong>{step>0?'200 · fixture-reviewer':'Pending'}</strong><small>{step>0?(mode==='session'?'Context saved explicitly':'Request-local context only'):'Same protected route'}</small></div>
      <div><span>GET ② · session ID only</span><strong>{step<2?'Pending':mode==='session'?'200 · fixture-reviewer':'401 · identity required'}</strong><small>{step===2?(mode==='session'?'Repository restored context':'No security context read from the HTTP session'):'No fresh authentication evidence'}</small></div>
    </div>
    <button type="button" onClick={run}>{['Run first GET','Run second GET','Replay these requests'][step]}</button>
    <p className="cr-receipt" role="status">{step===2?(mode==='session'?'The explicit save supports the next request.':'The first GET still had a trusted caller. Its identity did not carry into the second request.'):'The active context policy controls identity continuity.'} {seen.length} of 2 continuity profiles compared.</p>
  </section>
}
