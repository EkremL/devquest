import { useState } from 'react'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CircuitBoard, ScanLine } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './http-exchange-theater.css'

type Mission = { report: ReportActivity }
type Credential = 'missing' | 'retired' | 'reader' | 'writer'
type Exchange = { credential: Credential; status: number; headers: string; note: string }
const probes = [
  { id:'missing', label:'No Authorization' },
  { id:'retired', label:'Retired bearer credential' },
  { id:'writer', label:'Verified create-only credential' },
  { id:'reader', label:'Verified read credential' },
] as const
const request = (credential: Credential, host: string) => [
  'GET /reports/17 HTTP/1.1',
  'Host: '+host,
  credential==='missing' ? '' : 'Authorization: Bearer [redacted]',
].filter(Boolean).join('\n')

export function simulateReport(credential: Credential): Exchange {
  switch (credential) {
    case 'missing':
      return {credential,status:401,headers:'WWW-Authenticate: Bearer realm="reports"',note:'The origin did not receive authentication evidence. The response advertises the required scheme.'}
    case 'retired':
      return {credential,status:401,headers:'WWW-Authenticate: Bearer realm="reports", error="invalid_token"',note:'A bearer field reached the origin. Its fixture verifier rejected the retired credential.'}
    case 'writer':
      return {credential,status:403,headers:'WWW-Authenticate: Bearer realm="reports", error="insufficient_scope", scope="report:read"',note:'The verifier accepted the caller. The policy refused this read because the credential grants only create.'}
    case 'reader':
      return {credential,status:200,headers:'Content-Type: application/json',note:'The verifier accepted the credential and policy permitted the report read.'}
  }
}
const reason: Record<number,string> = {200:'OK',401:'Unauthorized',403:'Forbidden'}
const response = ({status,headers}: Exchange) => `HTTP/1.1 ${status} ${reason[status]}\n${headers}`

export function ExchangeRecorder({ report }: Mission) {
  const [log, append] = useState<Exchange[]>([])
  const [selected, select] = useState(0)
  const entry = log[selected]
  function send(credential: Credential) {
    const next = [...log,simulateReport(credential)]
    append(next)
    select(next.length-1)
    report(new Set(next.map(row=>row.credential)).size===probes.length)
  }
  return <div className="http-theater" data-exchange="recorder">
    <header className="he-title"><p>Report origin · HTTP/1.1 view</p><h3>Follow the header from request to reply.</h3>
      <p>Send the same report request with different evidence. Compare two 401 exchanges, a permission refusal and a successful read. Values in the log are redacted.</p></header>
    <div className="he-send" aria-label="Send a fictional request" role="group">
      {probes.map(({id,label}) => <button type="button" key={id} onClick={() => send(id)}><ArrowUpRight size={17} aria-hidden="true"/>{label}</button>)}
    </div>
    <div className="he-workspace">
      <section className="he-history" aria-label="Captured exchanges">
        <h4>Exchange history</h4>
        {!log.length && <p>Send a request to capture the first exchange.</p>}
        <ol>{log.map((row,index) => <li key={index}><button type="button" aria-pressed={selected===index} onClick={() => select(index)}>
          <span>{String(index+1).padStart(2,'0')}</span><strong>{probes.find(p=>p.id===row.credential)?.label}</strong><code data-status={row.status}>{row.status}</code>
        </button></li>)}</ol>
      </section>
      {entry && <div className="he-packets">
        <figure><figcaption><ArrowUpRight size={16} aria-hidden="true"/> Browser → origin</figcaption><pre>{request(entry.credential,'reports.example.test')}</pre></figure>
        <figure><figcaption><ArrowDownLeft size={16} aria-hidden="true"/> Origin → browser</figcaption><pre>{response(entry)}</pre></figure>
      </div>}
    </div>
    <p className="he-note" role="status">{entry?.note ?? 'No exchange selected.'}</p>
  </div>
}

type Fix = 'current' | 'basic' | 'forward'
type Trace = { id: string; credential: Credential; upstream: Credential; exchange: Exchange; fixed: Fix }
const rolloutOptions = [
  {id:'current',title:'Current route',description:'The proxy forwards no Authorization field on this route.'},
  {id:'basic',title:'Replace the prompt with Basic',description:'Only the advertised scheme changes. The header forwarding rule stays as it was.'},
  {id:'forward',title:'Forward the route’s Bearer field',description:'Preserve the field to the intended origin over the validated internal TLS connection. Keep the origin challenge intact.'},
] as const
const rolloutProbes = probes.filter(probe=>probe.id!=='retired')
const hops = ['Edge capture','Origin capture'] as const
type Hop = typeof hops[number]

function trace(credential: Credential, fixed: Fix): Trace {
  const upstream = fixed==='forward' ? credential : 'missing'
  const exchange=simulateReport(upstream)
  return {id:fixed+'/'+credential,credential,upstream,exchange:fixed==='basic' ? {...exchange,headers:'WWW-Authenticate: Basic realm="reports"'} : exchange,fixed}
}

export function ReportRollout({ report }: Mission) {
  const [variant, change] = useState<Fix>('current')
  const [rows, add] = useState<Trace[]>([trace('reader','current')])
  const [selected, setSelected] = useState(0)
  const [seenHops, collect] = useState<Hop[]>([])
  const [hop, setHop] = useState<Hop>('Edge capture')
  const captured = rows[selected]
  const fixed = rows.filter(row=>row.fixed==='forward').length

  function inspect(next: Hop) {
    setHop(next)
    if (captured.id==='current/reader' && !seenHops.includes(next)) {
      collect([...seenHops,next])
      report()
    }
  }

  function run(credential: Credential) {
    const item = trace(credential,variant)
    const existing = rows.findIndex(row=>row.id===item.id)
    const next = existing<0 ? [...rows,item] : rows
    add(next)
    setSelected(existing<0 ? next.length-1 : existing)
    report(seenHops.length===2 && rolloutProbes.every(probe=>next.some(row=>row.id==='forward/'+probe.id)))
  }

  return <div className="http-theater" data-exchange="rollout">
    <header className="he-title"><p>Rollout incident · proxy and origin</p><h3>A reader hit a sign-in prompt. Find the first divergence.</h3>
      <p>The origin expects Bearer on this HTTPS route. Inspect the same request on both sides of the proxy. Then test a repair with a reader, an anonymous caller and a caller lacking the read grant.</p></header>
    <div className="he-workspace">
      <section className="he-history" aria-label="Rollout captures"><h4>Captured requests</h4><ol>
        {rows.map((row,index) => <li key={row.id}><button type="button" aria-pressed={selected===index} onClick={()=>setSelected(index)}>
          <span>{String(index+1).padStart(2,'0')}</span><strong>{probes.find(probe=>probe.id===row.credential)?.label}<small>{rolloutOptions.find(option=>option.id===row.fixed)?.title}</small></strong>
          <code data-status={row.exchange.status}>{row.exchange.status}</code>
        </button></li>)}
      </ol></section>
      <div className="he-packets">
        <div className="he-tabs" role="group" aria-label="Capture point">{hops.map(point=><button type="button" aria-pressed={hop===point} key={point} onClick={()=>inspect(point)}>
          <ScanLine size={16} aria-hidden="true"/>{point}
        </button>)}</div>
        <figure><figcaption>{hop==='Edge capture'?'Client → proxy':'Proxy → origin'}</figcaption>
          <pre>{hop==='Edge capture' ? request(captured.credential,'reports.example.test') : request(captured.upstream,'reports.internal.example.test')}</pre></figure>
        <figure><figcaption>{hop==='Edge capture'?'Proxy → client':'Origin → proxy'}</figcaption>
          <pre>{response(hop==='Origin capture' ? simulateReport(captured.upstream) : captured.exchange)}</pre></figure>
      </div>
    </div>
    <div className="he-repair">
      <div className="he-tabs" role="group" aria-label="Proxy route policy">
        {rolloutOptions.map(option => <button type="button" key={option.id} aria-pressed={variant===option.id} disabled={seenHops.length<2}
          onClick={()=>{change(option.id); report()}}><CircuitBoard size={17} aria-hidden="true"/>{option.title}</button>)}
      </div>
      <p>{seenHops.length<2 ? 'Inspect both capture points for the first request to enable policy changes.' : rolloutOptions.find(option=>option.id===variant)?.description}</p>
      <div className="he-send" role="group" aria-label="Replay rollout request">
        {rolloutProbes.map(probe=><button type="button" key={probe.id} disabled={seenHops.length<2} onClick={()=>run(probe.id)}><ArrowRight size={16} aria-hidden="true"/>{probe.label}</button>)}
      </div>
    </div>
    <p className="he-note" role="status">{captured.fixed==='basic' ? 'Changing the prompt only rewrites the proxy response. The origin still lacks the bearer field.' : captured.exchange.note} <strong>{fixed} of 3 corrected-route captures.</strong></p>
  </div>
}
