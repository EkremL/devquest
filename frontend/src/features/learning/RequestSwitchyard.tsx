import { useState } from 'react'
import { ArrowDown, ArrowLeftRight, Braces, GitCompareArrows, Route } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './request-switchyard.css'

type Rule = 'read' | 'manage' | 'edit' | 'status' | 'account' | 'admin' | 'fallback'
type Grant = 'work:read' | 'work:edit' | 'ROLE_MANAGER' | 'ROLE_ADMIN'
type Caller = 'Visitor' | 'Reader' | 'Editor' | 'Manager' | 'Administrator'
type Request = {method: 'GET' | 'PATCH' | 'DELETE'; path: string; caller: Caller}
type Props = {report: ReportActivity}

const grants: Record<Caller,readonly Grant[]> = {
  Visitor: [], Reader: ['work:read'], Editor: ['work:read','work:edit'], Manager: ['ROLE_MANAGER'], Administrator: ['ROLE_ADMIN'],
}
const rules: Record<Rule,{method?: Request['method']; path: string; requires: Grant | 'public' | 'authenticated' | 'deny'}> = {
  status: {method:'GET',path:'/status',requires:'public'},
  account: {method:'GET',path:'/account',requires:'authenticated'},
  read: {method:'GET',path:'/work/**',requires:'work:read'},
  manage: {method:'GET',path:'/work/manage',requires:'ROLE_MANAGER'},
  edit: {method:'PATCH',path:'/work/items',requires:'work:edit'},
  admin: {method:'GET',path:'/admin',requires:'ROLE_ADMIN'},
  fallback: {path:'anyRequest()',requires:'deny'},
}
const repaired: readonly Rule[] = ['status','account','manage','read','edit','admin','fallback']
const shipped: readonly Rule[] = ['status','account','read','manage','edit','admin','fallback']

function matches(rule: Rule, request: Request) {
  const row = rules[rule]
  return rule==='fallback' || (row.method===request.method &&
    (rule==='read' ? request.path==='/work' || request.path.startsWith('/work/') : row.path===request.path))
}

export function evaluateRequestFixture(request: Request, specificFirst: boolean) {
  const order=specificFirst?repaired:shipped
  const winner=order.find(rule=>matches(rule,request))??'fallback'
  const requirement=rules[winner].requires
  const allowed=requirement==='public' || (requirement==='authenticated' && request.caller!=='Visitor') ||
    (requirement!=='authenticated' && requirement!=='deny' && grants[request.caller].includes(requirement))
  return {winner,allowed}
}

const switches = [
  {label:'Manager · queue',method:'GET',path:'/work/manage',caller:'Manager'},
  {label:'Reader · queue',method:'GET',path:'/work/manage',caller:'Reader'},
  {label:'Reader · items',method:'GET',path:'/work/items',caller:'Reader'},
] as const

export function RequestSwitchyard({report}: Props) {
  const [specificFirst,setSpecificFirst]=useState(false)
  const [selected,setSelected]=useState<number>()
  const [observations,setObservations]=useState<string[]>([])
  const request=selected===undefined?undefined:switches[selected]
  const outcome=request?evaluateRequestFixture(request,specificFirst):undefined
  const decisions: readonly Rule[]=specificFirst?['manage','read']:['read','manage']

  function record(index: number, order: boolean) {
    const key=`${order}:${index}`
    const next=[...new Set([...observations,key])]
    setObservations(next)
    report(['false:0','false:1','true:0','true:1','true:2'].every(evidence=>next.includes(evidence)))
  }

  return <section className="ac rq-yard" aria-label="Request switchyard">
    <header><Route aria-hidden="true"/><div><h3>Send the request down its first match.</h3><p>Dispatch both queue requests. Move the rule, then check which callers keep access.</p></div></header>
    <div className="rq-siding">
      <div className="rq-arrivals" role="group" aria-label="Dispatch request specimen">
        {switches.map((fixture,index)=><button type="button" key={fixture.label} aria-pressed={selected===index}
          onClick={()=>{setSelected(index);record(index,specificFirst)}}><strong>{fixture.label}</strong><code>{fixture.method} {fixture.path}</code></button>)}
      </div>
      <svg className="rq-track" viewBox="0 0 100 170" preserveAspectRatio="none" aria-hidden="true">
        {[27,85,143].map((start,index)=><path key={start} d={`M0 ${start} H16 Q35 ${start} 49 85 H55`}
          data-route={selected===index?'active':undefined}/>)}
        {[27,85].map((end,index)=><path key={end} d={`M55 85 Q71 85 89 ${end} H100`}
          data-route={outcome&&decisions[index]===outcome.winner?'active':undefined}/>)}
        <circle cx="54" cy="85" r="6" data-live={Boolean(outcome)}/>
      </svg>
      <div className="rq-cutaway">
        <ol aria-label="Rules in evaluation order">
          {decisions.map((rule,index)=>{
            const state=outcome?.winner===rule?'selected':outcome&&index>decisions.indexOf(outcome.winner)?'unvisited':'waiting'
            return <li key={rule} data-route={state}>
              <span className="rq-stop" aria-hidden="true">{index+1}</span>
              <div><code>GET {rules[rule].path}</code><small>{state==='selected'?'Matched first':state==='unvisited'?'Skipped after match':outcome?'Did not match':'Awaiting request'}</small></div>
              <kbd>{rules[rule].requires}</kbd>
            </li>
          })}
        </ol>
        <button className="rq-reorder" type="button" onClick={()=>{
          setSpecificFirst(!specificFirst)
          if(selected===undefined)report()
          else record(selected,!specificFirst)
        }}><ArrowDown aria-hidden="true"/> {specificFirst?'Move general read rule first':'Move management rule first'}</button>
      </div>
    </div>
    <div className="rq-terminal" data-allowed={outcome?.allowed}>
      <span aria-hidden="true" />
      <p role="status">{outcome? (outcome.allowed?'Permitted':'Denied')+` · ${request?.caller} reached ${rules[outcome.winner].path}; the rule requires ${rules[outcome.winner].requires}.`:
        'Awaiting a request. Both management fixtures have the same path and different trusted authorities.'}</p>
    </div>
    <small>Fixture: one selected chain. This cutaway shows only the two overlapping GET rules. The request stops at the first matcher, even when its policy denies.</small>
  </section>
}

export function MethodOverlay({report}: Props) {
  const [caller,setCaller]=useState<'Reader'|'Editor'>('Reader')
  const [method,setMethod]=useState<'GET'|'PATCH'|'DELETE'>('GET')
  const [seen,setSeen]=useState<string[]>([])
  function compare(nextMethod: typeof method, nextCaller: typeof caller) {
    setMethod(nextMethod);setCaller(nextCaller)
    const next=[...new Set([...seen,`${nextCaller}:${nextMethod}`])]
    setSeen(next)
    report(['Reader:GET','Reader:PATCH','Editor:PATCH','Editor:DELETE'].every(value=>next.includes(value)))
  }
  const decision=evaluateRequestFixture({method,caller,path:'/work/items'},true)
  return <section className="ac rq-method" aria-label="HTTP method overlay">
    <header><Braces aria-hidden="true"/><div><h3>Change the verb. Keep the path.</h3><p>Verify read and write separately, then test the unlisted method using an editor.</p></div></header>
    <div className="rq-address"><div className="ac-controls" role="group" aria-label="HTTP method">
      {(['GET','PATCH','DELETE'] as const).map(verb=><button type="button" key={verb} aria-pressed={method===verb}
        onClick={()=>compare(verb,caller)}>{verb}</button>)}</div><code>/work/items</code></div>
    <div className="rq-method-state">
      <div><small>Verified identity</small><button type="button" onClick={()=>compare(method,caller==='Reader'?'Editor':'Reader')}>
        <ArrowLeftRight aria-hidden="true"/> Switch to {caller==='Reader'?'Editor':'Reader'}</button>
        <code>{grants[caller].join(' · ')}</code></div>
      <div><small>Selected requirement</small><strong>{rules[decision.winner].requires}</strong><code>{rules[decision.winner].path}</code></div>
    </div>
    <p role="status">{method} as {caller}: {decision.allowed?'permitted by its rule':'denied by its rule'}.</p>
    <small>The qualifier is the method as well as the path. The model starts after authentication and isolates the authorization step.</small>
  </section>
}

const controls: (Request & {label:string; expected:boolean})[] = [
  {label:'Public liveness',caller:'Visitor',method:'GET',path:'/status',expected:true},
  {label:'Anonymous account',caller:'Visitor',method:'GET',path:'/account',expected:false},
  {label:'Management queue',caller:'Manager',method:'GET',path:'/work/manage',expected:true},
  {label:'Ordinary reader at queue',caller:'Reader',method:'GET',path:'/work/manage',expected:false},
  {label:'Read-only edit',caller:'Reader',method:'PATCH',path:'/work/items',expected:false},
  {label:'Approved editor',caller:'Editor',method:'PATCH',path:'/work/items',expected:true},
  {label:'Manager at admin entrance',caller:'Manager',method:'GET',path:'/admin',expected:false},
  {label:'Unlisted method',caller:'Editor',method:'DELETE',path:'/work/items',expected:false},
]

export function RequestContractDiff({report}: Props) {
  const [candidate,setCandidate]=useState(false)
  const [row,setRow]=useState<number>()
  const [observed,setObserved]=useState<number[]>([])
  function inspect(index: number) {
    const result=evaluateRequestFixture(controls[index],candidate)
    const next=candidate && result.allowed===controls[index].expected?[...new Set([...observed,index])]:observed
    setRow(index);setObserved(next);report(next.length===controls.length)
  }
  const fixture=row===undefined?undefined:controls[row]
  const result=fixture?evaluateRequestFixture(fixture,candidate):undefined
  return <section className="ac rq-diff" aria-label="Request policy regression comparison">
    <header><GitCompareArrows aria-hidden="true"/><div><h3>Read the change like a regression suite.</h3><p>Apply the candidate order. Inspect every assertion on the candidate before signing off.</p></div></header>
    <div className="ac-controls"><button type="button" aria-pressed={candidate} onClick={()=>{setCandidate(!candidate);setRow(undefined);report()}}>
      {candidate?'Compare shipped rule order':'Apply candidate rule order'}</button><span>{observed.length} / {controls.length} candidate cases verified</span></div>
    <ol className="rq-receipts" aria-label="Request authorization fixtures">
      {controls.map((test,index)=>{
        const baseline=evaluateRequestFixture(test,false)
        const actual=evaluateRequestFixture(test,candidate)
        return <li key={test.label} data-changed={baseline.allowed!==actual.allowed}>
          <button type="button" aria-pressed={row===index} onClick={()=>inspect(index)}>{test.label}</button>
          <code>{test.method} {test.path}</code><span>{actual.allowed?'Permit':'Deny'}</span><small>{observed.includes(index)?'Checked':baseline.allowed!==actual.allowed?'Changed':'Same outcome'}</small>
        </li>
      })}
    </ol>
    <p role="status">{result&&fixture?
      `${fixture.label} · ${rules[result.winner].path} · expected ${fixture.expected?'permit':'deny'} · observed ${result.allowed?'permit':'deny'}.`:
      'Open a case to inspect the winning rule and compare the observed outcome with its expectation.'}</p>
  </section>
}
