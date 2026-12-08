import { useState } from 'react'
import { FileSearch, Paperclip } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './incident-docket.css'

type Props = {report:ReportActivity}
const incidentFiles = [
  {id:'malformed',title:'Rejected command',trace:'MVC request argument validation',owner:'MVC advice',status:400,code:'invalid-request'},
  {id:'duplicate',title:'Internal enrollment conflict',trace:'Service rolled back after the named unique constraint',owner:'MVC advice',status:409,code:'duplicate-account'},
  {id:'invalid',title:'Basic authentication refusal',trace:'BasicAuthenticationFilter rejected the submitted evidence',owner:'AuthenticationEntryPoint',status:401,code:'login_failed'},
  {id:'denied',title:'Verified caller denied',trace:'AuthorizationFilter refused access after authentication',owner:'AccessDeniedHandler',status:403,code:'access_denied'},
] as const
const responders = ['MVC advice','AuthenticationEntryPoint','AccessDeniedHandler'] as const
type Responder = typeof responders[number]

export function IncidentRoutingDocket({report}:Props) {
  const [index,file]=useState(0)
  const [selected,choose]=useState<Responder>()
  const [routed,mark]=useState<string[]>([])
  const incident=incidentFiles[index]
  const correct=selected===incident.owner
  function route(owner:Responder) {
    choose(owner)
    const next=owner===incident.owner?[...new Set([...routed,incident.id])]:routed
    mark(next)
    report(next.length===incidentFiles.length)
  }
  return <section className="incident-docket" data-docket="routing">
    <header><FileSearch size={25} aria-hidden="true"/><div><p>Response routing / incident docket</p><h3>Who was in a position to write the response?</h3>
      <p>Review each execution note and place it with its responder. The duplicate intake is from an authorized internal API.</p></div></header>
    <div className="id-files" role="group" aria-label="Incident files">{incidentFiles.map((entry,i)=>
      <button key={entry.id} type="button" aria-pressed={index===i} onClick={()=>{file(i);choose(undefined)}}>{entry.title}</button>)}</div>
    <div className="id-case"><span>Last deciding observation</span><strong>{incident.trace}</strong>
      <div className="id-routes" role="group" aria-label="Response writers">
        {responders.map(owner=><button key={owner} type="button" aria-pressed={selected===owner} onClick={()=>route(owner)}>{owner}</button>)}</div>
      {correct&&<div className="id-stamp"><strong>HTTP {incident.status}</strong><code>{incident.code}</code>{incident.status===401&&<code>WWW-Authenticate: Basic realm="Accounts"</code>}</div>}
    </div>
    <p className="id-receipt" role="status">{correct?'This writer observes the failure at the stated boundary.':selected?
      'This selection cannot handle that failure in the stated path. Inspect the deciding observation.':'Select the responder that owns this failure.'} {routed.length} of 4 routed cases verified.</p>
  </section>
}

const tickets = [
  {ref:'AC-048L',cause:'Account locked',boundary:'Credential policy'},
  {ref:'AC-053D',cause:'Account disabled',boundary:'Account eligibility'},
  {ref:'AC-066B',cause:'Proof mismatch',boundary:'Credential verification'},
] as const
type Ticket=typeof tickets[number]
const challenge='Basic realm="Accounts"'

export function CorrelationDesk({report}:Props) {
  const [caseIndex,pick]=useState(0)
  const [event,pin]=useState<Ticket>()
  const [includeCause,include]=useState(true)
  const [withChallenge,header]=useState(false)
  const [seen,mark]=useState<string[]>([])
  const [reviewed,review]=useState(false)
  const ticket=tickets[caseIndex]
  const aligned=event?.ref===ticket.ref
  const publishable=aligned&&!includeCause&&withChallenge
  function resolve() {
    review(true)
    const next=publishable?[...new Set([...seen,ticket.ref])]:seen
    mark(next)
    report(next.length===tickets.length)
  }
  return <section className="incident-docket id-support" data-docket="correlation">
    <header><Paperclip size={25} aria-hidden="true"/><div><p>Support case / restricted event join</p><h3>Resolve the ticket from the request ID.</h3>
      <p>Attach the event with the same trusted ID. Keep the public error uniform and preserve the required Basic challenge before closing each case.</p></div></header>
    <div className="id-tickets" role="group" aria-label="Support tickets">{tickets.map((entry,index)=><button key={entry.ref} type="button"
      aria-pressed={caseIndex===index} onClick={()=>{pick(index);pin(undefined);review(false)}}>Ticket {index+1}<code>{entry.ref}</code></button>)}</div>
    <div className="id-views">
      <div><h4>Public capture</h4><code>HTTP 401</code><code className="id-header">WWW-Authenticate: {withChallenge?challenge:'absent'}</code>
        <pre aria-label="Public problem fields">{JSON.stringify({
          code:'login_failed',requestId:ticket.ref,...(includeCause&&event?{diagnostic:event.cause,stack:'[fixture stack marker]'}:{})
        },null,2)}</pre>
        <button type="button" aria-pressed={!includeCause} onClick={()=>{include(!includeCause);review(false);report()}}>{includeCause?'Exclude internal details':'Include diagnostic fields'}</button>
        <button type="button" aria-pressed={withChallenge} onClick={()=>{header(!withChallenge);review(false);report()}}>{withChallenge?'Remove Basic challenge':'Preserve Basic challenge'}</button></div>
      <div><h4>Restricted event ledger</h4><ul>{[tickets[1],tickets[2],tickets[0]].map(record=><li key={record.ref}>
        <button type="button" aria-pressed={event?.ref===record.ref} onClick={()=>{pin(record);review(false)}}>Attach event {record.ref}</button>
        {event?.ref===record.ref&&<p>{record.boundary} · {record.cause}</p>}</li>)}</ul>
      </div>
    </div>
    <button type="button" onClick={resolve}>Resolve correlated case</button>
    <p className="id-receipt" role="status">{!reviewed?'Compare the caller-visible artifact with the restricted event.':!aligned?
      'The event ID does not match the public ticket. Use the exact trusted correlation ID.':includeCause?
      'The response still contains internal diagnostic fields. Remove them before publishing.':!withChallenge?
      'The response lacks the Basic challenge required by this fixture.': 'Case resolved. The public contract is uniform while the private event retains its cause.'} {seen.length} of 3 tickets resolved.</p>
  </section>
}
