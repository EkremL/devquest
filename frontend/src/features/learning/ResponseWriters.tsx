import { useState } from 'react'
import { Brackets, ScanLine } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './response-writers.css'

type Props = {report:ReportActivity}
const exchanges = [
  { id:'missing', label:'No Basic header', basic:'Continues without verification', authorization:'Anonymous request denied', writer:'Anonymous entry point', source:'ExceptionTranslationFilter', code:401, publicCode:'login_failed' },
  { id:'wrong', label:'Rejected Basic proof', basic:'Verification failed', authorization:'Skipped', writer:'Basic failure entry point', source:'BasicAuthenticationFilter', code:401, publicCode:'login_failed' },
  { id:'creator', label:'Verified creator', basic:'Verified · TASK_CREATE', authorization:'TASK_READ missing', writer:'AccessDeniedHandler', source:'ExceptionTranslationFilter', code:403, publicCode:'access_denied' },
  { id:'reader', label:'Verified reader', basic:'Verified · TASK_READ', authorization:'Route authorized', writer:'Summary controller', source:'DispatcherServlet', code:200, publicCode:'summary' },
] as const
type Exchange = typeof exchanges[number]
const pairs = [
  {name:'Compare both 401s', left:exchanges[0],right:exchanges[1],reason:'The public 401 exchanges agree. Only the absent-header case reaches request authorization.'},
  {name:'Compare verified callers', left:exchanges[2],right:exchanges[3],reason:'Both credentials establish identity. Only the reader satisfies the operation’s authority rule.'},
] as const

export function WriterComparison({report}:Props) {
  const [pair,choose]=useState(0)
  const [opened,open]=useState<string[]>([])
  const comparison=pairs[pair]
  function inspect(exchange:Exchange) {
    const next=[...new Set([...opened,exchange.id])]
    open(next)
    report(next.length===exchanges.length)
  }
  return <section className="response-writers" data-writers="compare">
    <header><p><ScanLine aria-hidden="true" size={16}/> Request comparison · GET /api/tasks/summary</p><h3>Same status. Different writer.</h3>
      <p>Open the writer for each fresh fictional request. Compare the last frame reached with the HTTP response.</p></header>
    <div className="rw-probes" role="group" aria-label="Exchange pairs">{pairs.map((item,index)=><button type="button" key={item.name} aria-pressed={index===pair} onClick={()=>choose(index)}>{item.name}</button>)}</div>
    <div className="rw-pair">{[comparison.left,comparison.right].map(exchange=><div key={exchange.id}>
      <h4>{exchange.label}<code>{exchange.code}</code></h4>
      <dl><div><dt>Basic filter</dt><dd>{exchange.basic}</dd></div><div><dt>Authorization</dt><dd>{exchange.authorization}</dd></div></dl>
      <button type="button" aria-pressed={opened.includes(exchange.id)} onClick={()=>inspect(exchange)}>Inspect {exchange.label.toLowerCase()} writer</button>
      {opened.includes(exchange.id)&&<div className="rw-frame"><strong>{exchange.writer}</strong><span>Invoked by {exchange.source}</span></div>}
    </div>)}</div>
    <p className="rw-receipt" role="status">{opened.includes(comparison.left.id)&&opened.includes(comparison.right.id)?comparison.reason:'Open both writers to compare where their execution paths diverge.'} {opened.length} of 4 writers inspected.</p>
  </section>
}

export function commitResponse(exchange:Exchange,lateAnonymous:boolean) {
  const late=exchange.id==='missing'&&lateAnonymous
  const status=exchange.code
  const requiresChallenge=status===401
  const body=status===200?{openTasks:3}:{code:exchange.publicCode}
  return {status,late,challenge:requiresChallenge&&!late?'Basic realm="Task API"':undefined,body}
}

export function ResponseCommitReview({report}:Props) {
  const [late,change]=useState(true)
  const [last,show]=useState<Exchange>()
  const [broken,observe]=useState(false)
  const [seen,verify]=useState<string[]>([])
  const receipt=last?commitResponse(last,late):undefined
  function exercise(exchange:Exchange) {
    show(exchange)
    const response=commitResponse(exchange,late)
    const observed=broken||response.late
    const next=late?seen:[...new Set([...seen,exchange.id])]
    observe(observed)
    verify(next)
    report(!late&&observed&&next.length===exchanges.length)
  }
  return <section className="response-writers" data-writers="commit">
    <header><p><Brackets aria-hidden="true" size={16}/> Response recorder · stable public error contract</p><h3>Read the response at commit.</h3>
      <p>The anonymous entry point flushes before setting the challenge. Identify the lost header, then repair that writer and verify the full matrix.</p></header>
    <div className="rw-probes" role="group" aria-label="Commit probes">{exchanges.map(exchange=><button type="button" key={exchange.id} aria-pressed={last?.id===exchange.id} onClick={()=>exercise(exchange)}>{exchange.label}</button>)}</div>
    {last&&receipt&&<div className="rw-commit">
      <div><h4>{last.writer}</h4><ol aria-label="Writer operations">
        <li>Set status {last.code} and JSON content type</li>
        {last.code===401&&!receipt.late&&<li>Set WWW-Authenticate</li>}
        <li className="rw-boundary">Commit · flush JSON</li>
        {receipt.late&&<li>Attempted challenge header · too late</li>}
      </ol></div>
      <div className="rw-wire"><h4>What the client sees</h4>
        <code>HTTP {receipt.status}</code>
        <code>{receipt.challenge?'WWW-Authenticate: '+receipt.challenge:'WWW-Authenticate absent'}</code>
        <code>Content-Type: application/json</code>
        <pre aria-label="Public JSON response">{JSON.stringify(receipt.body,null,2)}</pre>
      </div>
    </div>}
    <button type="button" aria-pressed={!late} onClick={()=>{change(!late);show(undefined)}}>{late?'Set anonymous challenge before flush':'Restore late anonymous challenge'}</button>
    <p className="rw-receipt" role="status">{receipt?.late?'The 401 is already committed. The late header is absent.':receipt?'The receipt reflects the active writer and its commit order.':'Select a request to examine the operation order.'} {broken?'Late challenge observed.':'Capture the broken challenge first.'} {seen.length} of 4 corrected probes verified.</p>
  </section>
}
