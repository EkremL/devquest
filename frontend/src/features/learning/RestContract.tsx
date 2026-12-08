import { useState } from 'react'
import { Braces, PanelTop } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './rest-contract.css'

type Props = {report:ReportActivity}
const fixtures = [
  { id:'status',method:'GET',path:'/api/status',identity:false,label:'Public status · anonymous' },
  { id:'anonymous',method:'GET',path:'/api/profile',identity:false,label:'Profile · anonymous' },
  { id:'profile',method:'GET',path:'/api/profile',identity:true,label:'Profile · verified caller' },
  { id:'unknown',method:'GET',path:'/api/debug',identity:true,label:'Unlisted route · verified caller' },
] as const
type Fixture = typeof fixtures[number]
type Exchange = {code:number; rule:string; handler:string; headers:string; body:string}

export function inspectRestContract(fixture:Fixture, authenticateProfile:boolean, restrictedProjection:boolean):Exchange {
  const profile=fixture.path==='/api/profile'
  const rule=profile?(authenticateProfile?'authenticated()':'permitAll()'):fixture.id==='status'?'permitAll()':'denyAll()'
  if(fixture.id==='unknown')return {code:403,rule,handler:'Skipped',headers:'No challenge in this fixture',body:'No controller body'}
  if(profile&&authenticateProfile&&!fixture.identity)return {code:401,rule,handler:'Skipped',headers:'WWW-Authenticate: Basic realm="Fixture"',body:'No controller body'}
  const payload=profile
    ? fixture.identity
      ? restrictedProjection?{displayName:'fixture-reviewer'}:{displayName:'fixture-reviewer',internalAccountRef:'account-fixture-17'}
      : {displayName:null}
    : {status:'up'}
  return {code:200,rule,handler:profile?'ProfileController':'StatusController',headers:'Content-Type: application/json',body:JSON.stringify(payload,null,2)}
}

function ExchangePane({fixture,exchange}:{fixture:Fixture;exchange:Exchange}) {
  return <div className="rc-exchange">
    <div><strong>{fixture.method} {fixture.path}</strong><span data-http={exchange.code}>{exchange.code}</span></div>
    <dl><div><dt>Authorization</dt><dd><code>{exchange.rule}</code></dd></div><div><dt>Handler</dt><dd>{exchange.handler}</dd></div></dl>
    <code className="rc-headers">{exchange.headers}</code>
    <pre aria-label="Response body">{exchange.body}</pre>
  </div>
}

export function RouteExposureWorkbench({report}:Props) {
  const [authenticate,protect]=useState(false)
  const [receipt,show]=useState<{fixture:Fixture;exchange:Exchange}>()
  const [exposure,observe]=useState(false)
  const [proof,prove]=useState<string[]>([])
  function send(fixture:Fixture) {
    const exchange=inspectRestContract(fixture,authenticate,true)
    show({fixture,exchange})
    const exposed=exposure||(fixture.id==='anonymous'&&exchange.code===200)
    const next=authenticate?[...new Set([...proof,fixture.id])]:proof
    observe(exposed)
    prove(next)
    report(authenticate&&exposed&&next.length===fixtures.length)
  }
  return <section className="rest-contract" data-rest-contract="route">
    <header><p><PanelTop aria-hidden="true" size={16}/> Local HTTP model · no requests sent</p><h3>What did this route expose?</h3>
      <p>Compare public and protected probes. Then repair the profile rule and check the exact allowlist.</p></header>
    <div className="rc-workbench">
      <div className="rc-policy">
        <p>Request authorization</p>
        <dl><div><dt>GET /api/status</dt><dd>permitAll()</dd></div>
          <div><dt>GET /api/profile</dt><dd><button type="button" aria-pressed={authenticate} onClick={()=>{protect(!authenticate);show(undefined)}}>{authenticate?'Make profile public':'Require profile identity'}</button><code>{authenticate?'authenticated()':'permitAll()'}</code></dd></div>
          <div><dt>Other requests</dt><dd>denyAll()</dd></div></dl>
      </div>
      <div className="rc-inbox">{fixtures.map(fixture=><button type="button" key={fixture.id} aria-pressed={receipt?.fixture.id===fixture.id} onClick={()=>send(fixture)}>{fixture.label}</button>)}</div>
    </div>
    {receipt&&<ExchangePane {...receipt}/>}
    <p className="rc-note" role="status">{receipt?receipt.exchange.code+' · '+(receipt.exchange.handler==='Skipped'?'Controller skipped.':'Controller reached.'):'Select a probe to open its receipt.'} {exposure?'Accidental public profile observed.':'Observe the anonymous profile before repairing it.'} {proof.length} of 4 protected-policy probes run.</p>
  </section>
}

export function ProjectionReview({report}:Props) {
  const [minimal,restrict]=useState(false)
  const [last,show]=useState<{fixture:Fixture;exchange:Exchange}>()
  const [before,record]=useState(false)
  const [proof,prove]=useState<string[]>([])
  function send(fixture:Fixture) {
    const response=inspectRestContract(fixture,true,minimal)
    const leaked=before||(fixture.id==='profile'&&!minimal)
    const next=minimal?[...new Set([...proof,fixture.id])]:proof
    record(leaked)
    prove(next)
    show({fixture,exchange:response})
    report(minimal&&leaked&&next.length===3)
  }
  return <section className="rest-contract" data-rest-contract="projection">
    <header><p><Braces aria-hidden="true" size={16}/> Response contract · protected profile</p><h3>Two successful requests, one safe payload.</h3>
      <p>Inspect the authenticated profile before replacing its broad projection. Verify the public, challenged and approved exchanges afterward.</p></header>
    <div className="rc-diff">
      <div data-selected={!minimal}><code>displayName + internalAccountRef</code><span>Broad account projection</span></div>
      <div data-selected={minimal}><code>displayName</code><span>Minimal profile DTO</span></div>
      <button type="button" aria-pressed={minimal} onClick={()=>{restrict(!minimal);show(undefined)}}>{minimal?'Restore broad projection':'Return only displayName'}</button>
    </div>
    <div className="rc-probes" role="group" aria-label="Release exchanges">{fixtures.slice(0,3).map(fixture=><button type="button" key={fixture.id} aria-pressed={last?.fixture.id===fixture.id} onClick={()=>send(fixture)}>{fixture.label}</button>)}</div>
    {last&&<ExchangePane {...last}/>}
    <p className="rc-note" role="status">{last?.fixture.id==='profile'?(minimal?'The profile still returns 200. Its internal reference is absent.':'This 200 includes an unnecessary internal account reference.'):last?'Compare the response with the intended route contract.':'Review the body as well as the status.'} {before?'Broad response observed.':'Capture the broad profile first.'} {proof.length} of 3 corrected exchanges verified.</p>
  </section>
}
