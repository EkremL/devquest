import { useState } from 'react'
import { Fingerprint, KeyRound, Network, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './identity-protocol-lab.css'

type Activity = {report:ReportActivity}
const paths=[{id:'oauth',label:'API access only'},{id:'oidc',label:'OpenID Connect login'}] as const
const steps=['Browser request','Provider interaction','Code callback','Back-channel exchange','Application decision']
export function OidcLoginTrace({report}:Activity) {
  const [path,setPath]=useState<(typeof paths)[number]['id']>('oauth')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const oidc=path==='oidc'
  const evidence=[
    oidc?'Client → provider · registered callback · openid and reports.read · state · S256 · nonce':'Client → provider · registered callback · reports.read · state · S256',
    'Provider authenticates the user and evaluates approval',
    'Provider → browser → client · code and state · application verifies callback correlation',
    oidc?'Client → token endpoint · code and verifier · provider returns ID and access evidence':'Client → token endpoint · code and verifier · provider returns access evidence',
    oidc?'Relying party validates identity evidence. Reports independently checks access and ownership.':'Reports validates the access credential. The client has no OIDC login evidence.',
  ]
  return <div className="mx-canvas browser-boundary-lab routing-lab identity-protocol" data-work="oidc-trace">
    <LabHeading label="Protocol comparison" title="Follow the same redirect flow with two purposes">
      Trace both fixtures. The confidential client uses its registered callback and authenticates at redemption. Login adds identity evidence for the relying party.
    </LabHeading>
    <Switcher label="Grant purpose" options={paths} value={path} onChange={v=>{setPath(v);setStep(0);report()}}/>
    <ol className="identity-steps">{steps.map((label,i)=><li key={label} data-current={i===step-1}><span>{i+1}</span>{label}<small>{i<step?'Observed':'Pending'}</small></li>)}</ol>
    <p className="routing-note" aria-live="polite">{evidence[step-1]??'The client is ready to begin.'}</p>
    <button type="button" className="primary-button" disabled={step===steps.length} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===steps.length?[...new Set([...seen,path])]:seen
      setStep(nextStep);setSeen(next);report(next.length===paths.length)
    }}>Advance identity exchange</button>
    {step===steps.length&&<Feedback title={oidc?'Login and API evidence separated':'Delegated access only'} tone="trusted">
      The two artifacts have separate recipients and validation rules. Neither replaces record authorization.
    </Feedback>}
  </div>
}

const tokens=[{id:'id',label:'ID token'},{id:'access',label:'Opaque access token'}] as const
const recipients=[{id:'rp',label:'Relying party'},{id:'api',label:'Reports API'}] as const
export function OidcTokenRouter({report}:Activity) {
  const [token,setToken]=useState<(typeof tokens)[number]['id']>('id')
  const [recipient,setRecipient]=useState<(typeof recipients)[number]['id']>('rp')
  const [seen,setSeen]=useState<string[]>([])
  const [shown,setShown]=useState(false)
  const accepted=token==='id'?recipient==='rp':recipient==='api'
  const result=!accepted?'Token purpose rejected':token==='id'?'Identity evidence delivered':'Access evidence delivered'
  return <div className="mx-canvas browser-boundary-lab routing-lab identity-protocol" data-work="oidc-router">
    <LabHeading label="Evidence routing" title="Deliver the right artifact to each verifier">
      Try the full two-by-two recipient matrix. Both credentials are within their validity windows.
    </LabHeading>
    <Switcher label="Artifact" options={tokens} value={token} onChange={v=>{setToken(v);setShown(false);report()}}/>
    <dl className="routing-ledger">
      <div><dt>Issuer and purpose</dt><dd>Internal Provider · {token==='id'?'login assertion':'delegated reports.read'}</dd></div>
      <div><dt>Recipient and representation</dt><dd>{token==='id'?'console-client · signed JWT':'Reports audience · opaque reference with trusted introspection'}</dd></div>
    </dl>
    <Switcher label="Send to" options={recipients} value={recipient} onChange={v=>{setRecipient(v);setShown(false);report()}}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,token+'-'+recipient])]
      setSeen(next);setShown(true);report(next.length===4)
    }}>Route fixture token</button>
    {shown&&<Feedback title={result} tone={accepted?'trusted':'pending'}>
      {!accepted?'This recipient has no contract for that token purpose.':token==='id'?'The relying party still verifies the ID token and correlates the transaction.':'The API still validates the grant and evaluates current record permissions.'}
    </Feedback>}
  </div>
}

const checks=[
  {id:'valid',label:'All checks pass',stage:3,result:'Login identity verified'},
  {id:'signature',label:'Signature invalid',stage:0,result:'Signature rejected'},
  {id:'issuer',label:'Unexpected issuer',stage:1,result:'Issuer rejected'},
  {id:'audience',label:'Wrong audience',stage:1,result:'Audience rejected'},
  {id:'party',label:'Wrong authorized party',stage:1,result:'Authorized party rejected'},
  {id:'expiry',label:'Outside validity window',stage:2,result:'Expiration rejected'},
  {id:'nonce',label:'Nonce mismatch',stage:3,result:'Authentication transaction rejected'},
] as const
export function OidcValidationBench({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof checks)[number]['id']>('valid')
  const [seen,setSeen]=useState<string[]>([])
  const [shown,setShown]=useState(false)
  const check=checks.find(row=>row.id===fixture)!
  const nodes=[
    {id:'signature',icon:KeyRound,label:'Signature'},
    {id:'claims',icon:ShieldCheck,label:'Issuer and recipient'},
    {id:'time',icon:Network,label:'Validity'},
    {id:'transaction',icon:Fingerprint,label:'Nonce correlation'},
  ]
  return <div className="mx-canvas browser-boundary-lab routing-lab identity-protocol" data-work="oidc-validation">
    <LabHeading label="Relying-party validation" title="Find the first check that blocks login">
      Run each fixture. This relying party pins its issuer, trusts only its own audience, checks any authorized party, and requires the nonce it sent.
    </LabHeading>
    <Switcher label="ID token fixture" options={checks} value={fixture} onChange={v=>{setFixture(v);setShown(false);report()}}/>
    <TechnicalPath label="ID token checks" nodes={nodes.map((node,i)=>({
      ...node,boundary:i===3,value:!shown?'Pending':i>check.stage?'Skipped':i===check.stage&&fixture!=='valid'?check.result:'Passed',
      tone:!shown||i>check.stage?'quiet':i===check.stage&&fixture!=='valid'?'rejected':'trusted',
    }))}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,fixture])];setSeen(next);setShown(true);report(next.length===checks.length)
    }}>Validate identity fixture</button>
    {shown&&<Feedback title={check.result} tone={fixture==='valid'?'trusted':'pending'}>
      Transaction nonce, callback state, PKCE and client authentication protect different decisions.
    </Feedback>}
  </div>
}

const metadata=[
  {id:'issuer',label:'Issuer',value:'https://login.example.test'},
  {id:'authorization',label:'Authorization endpoint',value:'https://login.example.test/authorize'},
  {id:'token',label:'Token endpoint',value:'https://login.example.test/token'},
  {id:'userinfo',label:'UserInfo endpoint',value:'https://login.example.test/userinfo'},
  {id:'keys',label:'JWK Set URI',value:'https://login.example.test/keys'},
] as const
const providers=[{id:'approved',label:'Approved metadata'},{id:'wrong',label:'Inconsistent issuer'}] as const
export function OidcDiscoveryBench({report}:Activity) {
  const [doc,setDoc]=useState<(typeof providers)[number]['id']>('approved')
  const [field,setField]=useState<(typeof metadata)[number]['id']>('issuer')
  const [seen,setSeen]=useState<string[]>([])
  const [verified,setVerified]=useState<string[]>([])
  const [shown,setShown]=useState(false)
  const record=metadata.find(row=>row.id===field)!
  return <div className="mx-canvas browser-boundary-lab routing-lab identity-protocol" data-work="oidc-discovery">
    <LabHeading label="Provider metadata inspector" title="Pin the provider before selecting endpoints">
      Inspect each field and check both documents. The expected issuer comes from deployment configuration and never from a token.
    </LabHeading>
    <Switcher label="Metadata fixture" options={providers} value={doc} onChange={v=>{setDoc(v);setShown(false);report()}}/>
    <Switcher label="Discovery field" options={metadata} value={field} onChange={v=>{
      const next=[...new Set([...seen,v])];setField(v);setSeen(next);report(next.length===metadata.length&&verified.length===2)
    }}/>
    <p className="routing-note"><strong>{record.label}</strong> <code>{doc==='wrong'&&field==='issuer'?'https://other.example.test':record.value}</code></p>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...verified,doc])];setVerified(next);setShown(true);report(seen.length===metadata.length&&next.length===2)
    }}>Check provider binding</button>
    {shown&&<Feedback title={doc==='approved'?'Trusted configuration matched':'Discovery issuer mismatch'} tone={doc==='approved'?'trusted':'pending'}>
      Reject mismatched metadata before relying on its endpoints or verification keys.
    </Feedback>}
  </div>
}

export function OidcIdentityReview({report}:Activity) {
  const [profile,setProfile]=useState(false)
  const [subject,setSubject]=useState(true)
  const [login,setLogin]=useState(false)
  const [owner,setOwner]=useState(false)
  const [ran,setRan]=useState(false)
  const [results,setResults]=useState<string[]>([])
  const verdict=!login?'Login evidence missing':!subject?'UserInfo claims discarded':owner?'Login and authorized read verified':'Login verified, API denied'
  return <div className="mx-canvas browser-boundary-lab routing-lab identity-protocol routing-case" data-work="oidc-final">
    <LabHeading label="Integration review" title="Repair login without broadening access">
      OAuth access works, but this client has been using access evidence to establish login. Require validated ID evidence, compare both UserInfo subject cases and verify a permitted owner and denied non-owner. Request profile only when needed.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Relying party and resource checks</legend>
      <label><input type="checkbox" checked={login} onChange={e=>{setLogin(e.currentTarget.checked);setRan(false);report()}}/> Require validated ID token and transaction nonce</label>
      <label><input type="checkbox" checked={subject} onChange={e=>{setSubject(e.currentTarget.checked);setRan(false);report()}}/> UserInfo subject matches the ID token</label>
      <label><input type="checkbox" checked={profile} onChange={e=>{setProfile(e.currentTarget.checked);setRan(false);report()}}/> Request optional profile data</label>
      <label><input type="checkbox" checked={owner} onChange={e=>{setOwner(e.currentTarget.checked);setRan(false);report()}}/> Authenticated subject owns the current report</label>
    </fieldset>
    <dl className="routing-ledger">
      <div><dt>Requested identity scope</dt><dd>{profile?'openid profile':'openid'}</dd></div>
      <div><dt>Usable UserInfo</dt><dd>{!ran?'Await verification':!login||!subject?'No claims used':profile?'Subject and available display name · other claims absent':'Subject only'}</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...results,verdict])];setResults(next);setRan(true);report(next.length===4)
    }}>Run relying-party review</button>
    {ran&&<Feedback title={verdict} tone={verdict==='Login and authorized read verified'?'trusted':'pending'}>
      A signed claim can identify a subject under the relying-party policy. Reports still requires its own access grant and current ownership.
    </Feedback>}
  </div>
}
