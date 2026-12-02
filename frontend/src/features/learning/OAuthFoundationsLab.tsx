import { useState } from 'react'
import { ArrowRight, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './oauth-foundations-lab.css'

type Activity = {report: ReportActivity}
const roles=[
  {id:'owner',label:'Resource owner',detail:'The fictional user can approve a grant for their protected resources.'},
  {id:'client',label:'Client application',detail:'The confidential server-side web client requests access and holds its client authentication material.'},
  {id:'issuer',label:'Authorization server',detail:'Hosts both endpoints, manages approval and issues credentials under policy.'},
  {id:'resource',label:'Resource server',detail:'Validates access tokens and enforces current Reports permissions.'},
] as const
const exchanges=[
  {title:'Authorization request',who:'Client → browser → authorization server',channel:'Front channel',request:'GET /authorize · response_type=code · registered redirect · state · S256 challenge',response:'Authorization server opens its interaction'},
  {title:'Owner decision',who:'Resource owner ↔ authorization server',channel:'Browser interaction',request:'User verification and approval under provider policy',response:'Reports read approved for this client'},
  {title:'Registered callback',who:'Authorization server → browser → client',channel:'Redirect',request:'302 to exact registered callback',response:'Callback carries short-lived code and state'},
  {title:'Token redemption',who:'Client server → authorization server',channel:'Direct HTTPS',request:'POST /token · authorization_code · code · same redirect URI · verifier · client authentication',response:'Code, verifier and client checks pass · issue access token and optional refresh token'},
  {title:'Protected API request',who:'Client server → resource server',channel:'Direct HTTPS',request:'GET /reports · issued access token',response:'Resource validates token and applies report policy'},
] as const

export function OAuthCodeTrace({report}: Activity) {
  const [role,setRole]=useState<(typeof roles)[number]['id']>('client')
  const [seen,setSeen]=useState<string[]>([])
  const [step,setStep]=useState(0)
  const [refresh,setRefresh]=useState(false)
  const current=exchanges[step-1]
  const complete=step===exchanges.length&&seen.length===roles.length
  return <div className="mx-canvas browser-boundary-lab routing-lab oauth-lab" data-work="oauth-code">
    <LabHeading label="Authorization Code sequence" title="Follow one grant across the browser and back channel">
      Inspect all four roles, then advance the exchange. This confidential web client uses its registered callback, transaction state, S256 and token-endpoint client authentication. All values are fictional or redacted.
    </LabHeading>
    <Switcher label="OAuth protocol role" options={roles} value={role} onChange={v=>{
      const next=[...new Set([...seen,v])]
      setRole(v);setSeen(next);report(step===exchanges.length&&next.length===roles.length)
    }}/>
    <p className="routing-note">{roles.find(item=>item.id===role)!.detail} {seen.length} of 4 roles inspected.</p>
    <ol className="oauth-sequence" aria-label="Authorization Code exchange sequence">{exchanges.map((row,index)=><li key={row.title} data-step={index+1===step?'current':index<step?'observed':'pending'}>
      <span>{index+1}</span><strong>{row.title}</strong><small>{index+1===step?'Current exchange':index<step?'Observed':'Pending'}</small>
    </li>)}</ol>
    <div className="oauth-wire" aria-live="polite">
      <p><ArrowRight aria-hidden="true" size={17}/><strong>{current?.who??'Begin at the client'}</strong></p>
      {current&&<small>{current.channel}</small>}
      <dl><dt>Request</dt><dd><code>{current?.request??'No exchange has been run.'}</code></dd><dt>Result</dt><dd>{current?.response??'Waiting for first exchange.'}</dd></dl>
      {step>=4&&<small>{refresh?'This provider profile also issued a refresh token to the client for future token requests.':'This provider profile issued access only.'}</small>}
    </div>
    <label><input type="checkbox" checked={refresh} onChange={e=>{setRefresh(e.currentTarget.checked);setStep(0);report()}}/> Model a provider that issues a refresh token</label>
    <button type="button" className="primary-button" disabled={step===exchanges.length} onClick={()=>{
      const next=step+1
      setStep(next);report(next===exchanges.length&&seen.length===roles.length)
    }}>Advance authorization exchange</button>
    {step===exchanges.length&&<Feedback title={complete?'Authorization Code flow traced':'Inspect remaining roles'} tone={complete?'trusted':'pending'}>
      The redirect code was redeemed at the token endpoint. Reports received the resulting access token.
    </Feedback>}
  </div>
}

const proofs=[
  {id:'match',label:'Original verifier',result:'Code redemption accepted'},
  {id:'mismatch',label:'Different verifier',result:'PKCE verification rejected'},
  {id:'expired',label:'Original verifier, expired code',result:'Code lifetime rejected'},
] as const
export function PkceEvidenceBench({report}: Activity) {
  const [proof,setProof]=useState<(typeof proofs)[number]['id']>('match')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=proofs.find(item=>item.id===proof)!
  return <div className="mx-canvas browser-boundary-lab routing-lab oauth-lab" data-work="oauth-pkce">
    <LabHeading label="S256 evidence bench" title="Check what links redemption to its authorization request">
      The authorization transaction already recorded a challenge. Compare the original, different, and expired fixtures. The registered redirect, state and client checks pass in these examples.
    </LabHeading>
    <Switcher label="Redemption fixture" options={proofs} value={proof} onChange={v=>{setProof(v);setRan(false);report()}}/>
    <TechnicalPath label="Code redemption evidence" nodes={[
      {id:'challenge',label:'Authorization request',value:'Recorded S256 challenge',icon:LockKeyhole,tone:'identity'},
      {id:'verifier',label:'Token request',value:proof==='mismatch'?'Different verifier fixture':'Original verifier fixture',icon:KeyRound,tone:'identity'},
      {id:'validation',label:'Grant decision',value:ran?row.result:'Awaiting comparison and code checks',icon:ShieldCheck,tone:!ran?'quiet':proof==='match'?'trusted':'rejected',boundary:true},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,proof])];setSeen(next);setRan(true);report(next.length===proofs.length)
    }}>Evaluate code redemption</button>
    {ran&&<Feedback title={row.result} tone={proof==='match'?'trusted':'pending'}>
      {proof==='mismatch'?'The presented verifier does not derive the transaction’s saved challenge.':proof==='expired'?'A matching verifier does not extend the short-lived code.':'The S256 comparison and other fixture grant checks both passed.'}
    </Feedback>}
  </div>
}

const formats=[{id:'opaque',label:'Opaque access token'},{id:'jwt',label:'JWT access token'}] as const
const clients=[{id:'accepted',label:'Verified machine client'},{id:'rejected',label:'Client authentication failed'}] as const
export function OAuthTokenPaths({report}: Activity) {
  const [format,setFormat]=useState<(typeof formats)[number]['id']>('opaque')
  const [client,setClient]=useState<(typeof clients)[number]['id']>('accepted')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=client==='rejected'?'No token issued':format==='opaque'?'Opaque service token verified':'JWT service token verified'
  return <div className="mx-canvas browser-boundary-lab routing-lab oauth-lab" data-work="oauth-machine">
    <LabHeading label="Machine grant and token formats" title="Keep the grant flow independent of token representation">
      A confidential worker requests service-owned access. Compare one failed client authentication and two configured access-token formats. No human or authorization redirect participates.
    </LabHeading>
    <Switcher label="Client evidence" options={clients} value={client} onChange={v=>{setClient(v);setRan(false);report()}}/>
    <Switcher label="Resource token format" options={formats} value={format} onChange={v=>{setFormat(v);setRan(false);report()}}/>
    <dl className="routing-ledger">
      <div><dt>Issuer</dt><dd><code>POST /token · client_credentials</code></dd></div>
      <div><dt>Resource</dt><dd>{format==='opaque'?'Configured introspection checks the opaque reference':'Configured JWT verifier checks signature and claims'}</dd></div>
      <div><dt>Refresh</dt><dd>Not issued in this machine fixture</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setRan(true);report(next.length===3)
    }}>Run machine grant fixture</button>
    {ran&&<Feedback title={result} tone={client==='accepted'?'trusted':'pending'}>
      {client==='accepted'?'The worker may exercise only the issued service grant. OAuth stands for the authorization protocol, independently of representation.':'Client authentication stops the token request before a resource can be reached.'}
    </Feedback>}
  </div>
}

const operations=[{id:'read',label:'Read a report'},{id:'write',label:'Modify a report'}] as const
export function OAuthScopeBench({report}: Activity) {
  const [askWrite,setAskWrite]=useState(false)
  const [approve,setApprove]=useState(true)
  const [action,setAction]=useState<(typeof operations)[number]['id']>('read')
  const [owner,setOwner]=useState(true)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=!approve?'No grant issued':action==='write'?'Issued scope insufficient':!owner?'Resource ownership denied':'Report read allowed'
  return <div className="mx-canvas browser-boundary-lab routing-lab oauth-lab" data-work="oauth-scope">
    <LabHeading label="Approval and scope matrix" title="Compare requested, granted and actually permitted access">
      The fictional provider will approve only read access even when the client asks for write. Change approval, operation and current ownership to identify which boundary decides.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Request and policy inputs</legend>
      <label><input type="checkbox" checked={askWrite} onChange={e=>{setAskWrite(e.currentTarget.checked);setRan(false);report()}}/> Request read and write</label>
      <label><input type="checkbox" checked={approve} onChange={e=>{setApprove(e.currentTarget.checked);setRan(false);report()}}/> Resource owner approves the provider’s proposed read grant</label>
      <label><input type="checkbox" checked={owner} onChange={e=>{setOwner(e.currentTarget.checked);setRan(false);report()}}/> Subject owns the current report</label>
    </fieldset>
    <Switcher label="Resource operation" options={operations} value={action} onChange={v=>{setAction(v);setRan(false);report()}}/>
    <dl className="routing-ledger"><div><dt>Requested scope</dt><dd>{askWrite?'reports.read + reports.write':'reports.read'}</dd></div>
      <div><dt>Issued scope</dt><dd>{ran?(approve?'reports.read':'No credential'):'Awaiting decision'}</dd></div></dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setRan(true);report(next.length===4)
    }}>Evaluate scope and consent</button>
    {ran&&<Feedback title={result} tone={result==='Report read allowed'?'trusted':'pending'}>
      Provider consent and scope limit the grant. The resource still applies current record policy.
    </Feedback>}
  </div>
}

const contract=['Use authorization code with S256 for the web client','Use client credentials for the scheduled worker','Send access tokens only to their intended resource','Keep resource authorization separate from token representation'] as const
export function OAuthProtocolReview({report}: Activity) {
  const [chosen,setChosen]=useState<string[]>([])
  const [ran,setRan]=useState(false)
  const complete=chosen.length===contract.length
  return <div className="mx-canvas browser-boundary-lab routing-lab oauth-lab routing-case" data-work="oauth-final">
    <LabHeading label="Protocol release review" title="Approve two flows without confusing their purposes">
      A user needs delegated report access. A scheduled worker needs its own grant. The original design treated OAuth as a JWT format and sent the wrong evidence to Reports.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Protocol decisions</legend>{contract.map(label=><label key={label}><input type="checkbox" checked={chosen.includes(label)} onChange={e=>{
      setChosen(e.currentTarget.checked?[...chosen,label]:chosen.filter(item=>item!==label));setRan(false);report()
    }}/>{label}</label>)}</fieldset>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(complete)}}>Run OAuth protocol review</button>
    {ran&&<dl className="routing-ledger">
      <div><dt>User and worker grant paths</dt><dd>{chosen.includes(contract[0])&&chosen.includes(contract[1])?'Both approved under their own grant policy':'Grant responsibilities unresolved'}</dd></div>
      <div><dt>Wrong evidence at Reports</dt><dd>{chosen.includes(contract[2])?'Authorization code and refresh token rejected':'Token-purpose check unverified'}</dd></div>
      <div><dt>Opaque or JWT access token</dt><dd>{chosen.includes(contract[3])?'Configured verifier, same resource policy':'Representation and authorization still conflated'}</dd></div>
    </dl>}
    {ran&&<Feedback title={complete?'OAuth protocol contract verified':'Protocol review incomplete'} tone={complete?'trusted':'pending'}>
      OAuth delegates resource permission. A client that needs authenticated user identity uses an explicit identity protocol.
    </Feedback>}
  </div>
}
