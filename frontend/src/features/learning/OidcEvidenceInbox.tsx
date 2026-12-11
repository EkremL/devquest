import { useState } from 'react'
import { Fingerprint, Inbox, Server, ShieldCheck } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './oidc-evidence-inbox.css'

type Props={report:ReportActivity}
const artifacts=['ID token','Access token','UserInfo profile'] as const
const destinations=['Console relying party','Reports resource'] as const
const evidence=[
  {owner:'OpenID Provider',address:'console-client',purpose:'Issuer, audience, nonce and subject'},
  {owner:'Authorization server',address:'reports-api',purpose:'Opaque grant under the resource contract'},
  {owner:'UserInfo endpoint',address:'console-client',purpose:'Optional profile tied to the authenticated subject'},
] as const
export function OidcEvidenceInbox({report}:Props){
  const [selected,setSelected]=useState(0)
  const [routed,setRouted]=useState<number>()
  const [observed,setObserved]=useState<string[]>([])
  function deliver(destination:number){
    setRouted(destination)
    const next=[...new Set([...observed,selected+':'+destination])]
    setObserved(next);report(['0:0','0:1','1:1','1:0','2:0'].every(key=>next.includes(key)))
  }
  const accepts=routed===(selected===1?1:0)
  const selectedEvidence=evidence[selected]
  return <Station title="Deliver identity and API evidence to separate inboxes." variant="oidc-inbox">
    <p>One sign-in produced distinct artifacts. Each recipient checks the evidence intended for its own decision.</p>
    <div className="oidc-artifacts" aria-label="Fictional evidence tray">{artifacts.map((name,index)=><button type="button" key={name} aria-pressed={selected===index} onClick={()=>{setSelected(index);setRouted(undefined);report()}}>
      <Fingerprint size={17} aria-hidden="true"/> {name}</button>)}</div>
    <dl className="oidc-evidence"><div><dt>Produced by</dt><dd>{selectedEvidence.owner}</dd></div><div><dt>Intended consumer</dt><dd><code>{selectedEvidence.address}</code></dd></div><div><dt>Evidence</dt><dd>{selectedEvidence.purpose}</dd></div></dl>
    <div className="oidc-destinations">{destinations.map((label,index)=><button type="button" key={label} onClick={()=>deliver(index)} data-status={routed===index?(accepts?'received':'refused'):undefined}>
      {index===0?<Inbox size={23} aria-hidden="true"/>:<Server size={23} aria-hidden="true"/>}<b>Deliver to {label}</b>
      <small>{routed===index?(accepts?'Appropriate evidence':'Wrong evidence for this inbox'):'No delivery'}</small>
    </button>)}</div>
    <Readout tone={routed===undefined?undefined:accepts?'pass':'hold'}>{routed===undefined?'Route each artifact. Also test both token kinds at the other destination.':accepts?
      ['ID token is eligible for the relying party’s validation.','Reports checks the API credential and applies its own scope policy.','Console can enrich the profile after checking the authenticated subject.'][selected]:
      'The recipient refuses this artifact for the requested purpose.'}</Readout>
  </Station>
}

const tickets=[
  {label:'Approved provider',failure:'',api:'Authorized read available'},
  {label:'Unexpected issuer',failure:'Issuer mismatch · login withheld',api:'Authorized read available'},
  {label:'Different authorized party',failure:'Authorized-party mismatch · login withheld',api:'Authorized read available'},
  {label:'Different nonce',failure:'Nonce correlation failed · login withheld',api:'Authorized read available'},
  {label:'UserInfo subject differs',failure:'Profile refused · identity preserved',api:'Authorized read available'},
  {label:'API scope missing',failure:'Login accepted',api:'API scope refused'},
] as const
export function OidcIndependentVerdicts({report}:Props){
  const [selected,setSelected]=useState(0)
  const [stage,setStage]=useState(0)
  const [seen,setSeen]=useState<number[]>([])
  const fixture=tickets[selected]
  const checks=['Issuer and audience','Authorized party','Nonce','UserInfo subject']
  const issue=selected===0||selected===5?-1:selected-1
  const edge=issue<0?4:issue+1
  function trace(){
    setStage(stage+1)
    if(stage+1!==edge){report();return}
    const next=[...new Set([...seen,selected])];setSeen(next);report(next.length===tickets.length)
  }
  return <Station title="Find why sign-in and API access disagree." variant="oidc-verdict">
    <p>The RP checks the configured issuer, audience, authorized party and initiating nonce. Reports evaluates a previously issued access grant independently.</p>
    <div className="ds-tools">{tickets.map(({label},index)=><button key={label} type="button" aria-pressed={selected===index} onClick={()=>{setSelected(index);setStage(0);report()}}>{label}</button>)}</div>
    <div className="oidc-verdict-comparison">
      <ol aria-label="Relying-party check path">{checks.map((check,index)=><li key={check} data-outcome={index===issue&&stage>index?'held':stage>index?'verified':undefined}>
        <span>{check}</span><b>{stage>index?(index===issue?'Held':'Verified'):stage===edge?'Skipped':'Pending'}</b>
      </li>)}</ol>
      <div><ShieldCheck size={22} aria-hidden="true"/><strong>Independent resource</strong><small>{stage===edge?fixture.api:'Awaiting comparison'}</small></div>
    </div>
    <button type="button" className="ds-advance" disabled={stage===edge} onClick={trace}>Inspect next identity check</button>
    <Readout tone={stage===edge?(selected===0?'pass':'hold'):undefined}>
      {stage===edge?(fixture.failure||'Login accepted'):'Follow claimed identity and compare the independent API result.'} {seen.length}/6 comparisons.
    </Readout>
  </Station>
}
