import { useState } from 'react'
import { ArrowRight, FileStack, Fingerprint } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './problem-response-workshop.css'

type Props = { report: ReportActivity }
const owners = ['AuthenticationEntryPoint','AccessDeniedHandler','MVC advice'] as const
const incidents = [
  { name:'Invalid Basic evidence', stop:0, status:401, code:'login_failed' },
  { name:'Verified caller denied', stop:1, status:403, code:'access_denied' },
  { name:'Invalid request body', stop:2, status:400, code:'invalid-request' },
  { name:'Authorized internal duplicate', stop:2, status:409, code:'duplicate-account' },
] as const

export function ResponseBoundaryMap({ report }:Props) {
  const [caseIndex,setCase] = useState(0)
  const [target,setTarget] = useState(2)
  const [observed,setObserved] = useState(false)
  const [passed,setPassed] = useState<number[]>([])
  const event = incidents[caseIndex]
  const formatted = target === event.stop
  function replay() {
    const next = formatted ? [...new Set([...passed,caseIndex])] : passed
    setObserved(true)
    setPassed(next)
    report(next.length === incidents.length)
  }
  return <section className="als pr-boundaries" aria-label="HTTP response boundary map">
    <h3><FileStack className="als-workbench-icon" aria-hidden="true"/> Find the boundary that actually writes.</h3>
    <div className="als-controls" role="group" aria-label="Incident origin">
      {incidents.map((incident,index) => <button type="button" key={incident.name} aria-pressed={caseIndex === index}
        onClick={() => {setCase(index);setObserved(false)}}>{incident.name}</button>)}
    </div>
    <ol className="pr-route">
      {['Credentials','Authorization','DispatcherServlet'].map((frame,index) => <li key={frame}
        data-path={!observed ? 'pending' : index === event.stop ? 'writes' : index < event.stop ? 'passed' : 'skipped'}>
        <span>{frame}<small>{!observed ? 'Awaiting trace' : index === event.stop ? 'Wrote response' : index < event.stop ? 'Passed' : 'Skipped'}</small></span>
        <ArrowRight aria-hidden="true"/>
        <button type="button" aria-label={owners[index]} aria-pressed={target === index} onClick={() => {
          setTarget(index);setObserved(false);report()
        }}>{index === 0 ? <>Authentication<wbr/>EntryPoint</> : index === 1 ?
          <>AccessDenied<wbr/>Handler</> : owners[index]}</button>
      </li>)}
    </ol>
    <div className="als-controls"><button type="button" onClick={replay}>Trace with this formatter</button></div>
    <div className="pr-http" data-formatted={observed && formatted}>
      <code>{observed ? `HTTP ${event.status}` : 'HTTP —'}</code>
      {observed && event.status === 401 && <code>{'WWW-Authenticate: Basic realm="Accounts"'}</code>}
      <code>{observed ? formatted ? `{"code":"${event.code}"}` : 'Problem formatter not reached' : 'No response captured'}</code>
    </div>
    <p role="status">{observed ? formatted ? `The formatter ran at the writer. ${passed.length} of 4 paths verified.` :
      'The selected formatter missed the observed response boundary.' : 'Attach the formatter, then trace until a responder writes.'}</p>
  </section>
}

const tickets = [
  { id:'AC-048L', reason:'Account locked' },
  { id:'AC-053D', reason:'Account disabled' },
  { id:'AC-066B', reason:'Credential mismatch' },
] as const
const fragments = ['Challenge header','Request ID','Failure code','Private reason','Stack entry'] as const

export function ProblemEvidenceJoin({ report }:Props) {
  const [caseIndex,setCase] = useState(0)
  const [selected,setSelected] = useState<string>()
  const [publicFields,setFields] = useState([false,true,true,true,true])
  const [closed,setClosed] = useState<string[]>([])
  const [verdict,setVerdict] = useState('')
  const current = tickets[caseIndex]
  const aligned = current.id === selected
  const safe = publicFields.every((visible,index) => visible === (index <= 2))
  function validate() {
    if(!aligned || !safe) {
      setVerdict(!aligned ? 'The internal event ID differs from the trusted ticket ID.' :
        'Check all public lines. Keep the Basic challenge and approved identifiers. Hold diagnostics privately.')
      report(false)
      return
    }
    const next = [...new Set([...closed,current.id])]
    setClosed(next)
    setVerdict(`Case verified with the correct internal event. ${next.length} of 3 tickets verified.`)
    report(next.length === 3)
  }
  return <section className="als pr-join" aria-label="Public response and restricted event evidence">
    <h3><Fingerprint className="als-workbench-icon" aria-hidden="true"/> Reassemble the caller-visible response.</h3>
    <div className="als-controls" role="group" aria-label="Trusted ticket">
      {tickets.map((ticket,index) => <button key={ticket.id} type="button" aria-pressed={caseIndex === index}
        onClick={() => {setCase(index);setSelected(undefined);setVerdict('')}}>{ticket.id}</button>)}
    </div>
    <div className="pr-evidence">
      <div><h4>Restricted event index</h4>
        {[tickets[2],tickets[0],tickets[1]].map(ticket => <button type="button" key={ticket.id}
          aria-label={ticket.id+' '+ticket.reason} aria-pressed={ticket.id === selected}
          onClick={() => {setSelected(ticket.id);setVerdict('');report()}}>
          <code>{ticket.id}</code><span>{ticket.reason}</span></button>)}</div>
      <div><h4>Response fragments</h4>
        {fragments.map((field,index) => <button key={field} type="button" aria-label={field} aria-pressed={publicFields[index]} onClick={() => {
          setFields(publicFields.map((visible,i) => i === index ? !visible : visible));setVerdict('');report()
        }}><span>{field}</span><small>{publicFields[index] ? 'Public' : 'Withheld'}</small></button>)}</div>
    </div>
    <div className="pr-http" data-formatted={safe} aria-label="Outgoing response">
      <code>HTTP 401</code>
      {publicFields[0] && <code>{'WWW-Authenticate: Basic realm="Accounts"'}</code>}
      <code>{JSON.stringify({
        ...(publicFields[1]?{requestId:current.id}:{}),
        ...(publicFields[2]?{code:'login_failed'}:{}),
        ...(publicFields[3]?{reason:tickets.find(ticket=>ticket.id===selected)?.reason ?? '[unmatched evidence]'}:{}),
        ...(publicFields[4]?{stack:'[synthetic trace marker]'}:{}),
      })}</code>
    </div>
    <div className="als-controls"><button type="button" onClick={validate}>Verify ticket and public envelope</button></div>
    <p role="status">{verdict || 'Match the trusted correlation ID and decide where each fragment belongs.'}</p>
  </section>
}
