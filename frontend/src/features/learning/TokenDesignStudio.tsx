import { useState } from 'react'
import { ArrowRight, BookOpen, Boxes } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './token-laboratory.css'
import './token-design-studio.css'

type Props = {report:ReportActivity}
const recipients=['support-api','audit-api'] as const
const envelopes=[
  {name:'Support access',aud:'support-api',purpose:'Access'},
  {name:'Audit access',aud:'audit-api',purpose:'Access'},
  {name:'Renewal proof',aud:'issuer',purpose:'Refresh'},
] as const

export function TokenDestinationAtlas({report}:Props) {
  const [sample,setSample]=useState(0)
  const [receiver,setReceiver]=useState<typeof recipients[number]>()
  const [evidence,setEvidence]=useState<string[]>([])
  const carrier=envelopes[sample]
  const accepted=carrier.aud===receiver&&carrier.purpose==='Access'
  function route(target:typeof recipients[number]){
    setReceiver(target)
    const outcome=carrier.purpose==='Refresh'?'purpose':carrier.aud===target?`admitted-${target}`:'audience'
    const next=[...new Set([...evidence,outcome])]
    setEvidence(next)
    report(next.length===4)
  }
  return <section className="ti td-atlas" aria-label="Token recipient atlas">
    <header><Boxes aria-hidden="true"/><div><h3>A credential has a destination.</h3><p>Send the envelope to its consumer. Compare both APIs and the renewal specimen.</p></div></header>
    <div className="ti-controls" role="group" aria-label="Issuer's fictional envelope">
      {envelopes.map((entry,index)=><button key={entry.name} type="button" aria-pressed={sample===index}
        onClick={()=>{setSample(index);setReceiver(undefined)}}>{entry.name}</button>)}
    </div>
    <div className="td-network">
      <div className="td-origin"><small>Issued by</small><strong>Identity service</strong><code>sub: acct-42</code>
        <code>aud: {carrier.aud}</code><span>{carrier.purpose} credential</span></div>
      <svg viewBox="0 0 230 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60h55c62 0 53-32 113-32h62" data-route={receiver==='support-api'?accepted?'allowed':'blocked':'idle'}/>
        <path d="M0 60h55c62 0 53 32 113 32h62" data-route={receiver==='audit-api'?accepted?'allowed':'blocked':'idle'}/>
      </svg>
      <div className="td-receivers">
        {recipients.map(target=><button type="button" key={target} aria-pressed={receiver===target} data-route={receiver===target?accepted?'allowed':'blocked':'idle'}
          onClick={()=>route(target)}><strong>{target}</strong><small>{receiver===target?accepted?'Recipient accepted':'Recipient refused':'Send to this receiver'}</small></button>)}
      </div>
    </div>
    <p role="status">{!receiver?'Both APIs enforce their own recipient contracts.':accepted?'Audience and purpose satisfy this recipient. Its authorization rules still apply.':
      carrier.purpose==='Refresh'?'Renewal belongs at the issuer, outside either API’s access-token path.':'The credential is authentic in this model, but its audience does not contain this receiver.'} {evidence.length} / 4 outcomes observed.</p>
    <small>Fictional envelopes. All cryptographic verification is assumed here so purpose and audience can be isolated.</small>
  </section>
}

const contractFields=[
  {id:'iss',value:'identity.example.test'}, {id:'sub',value:'acct-42'}, {id:'aud',value:'support-api'},
  {id:'exp',value:160}, {id:'contact',value:'[private account contact]'}, {id:'recoveryRef',value:'[issuer-only]'},
] as const
export function TokenDisclosureBoundary({report}:Props) {
  const [forward,setForward]=useState([true,true,true,true,true,true])
  const [logout,setLogout]=useState(false)
  const [fresh,setFresh]=useState(false)
  const [seen,setSeen]=useState(false)
  const [sawRetention,setSawRetention]=useState(false)
  const selected=contractFields.filter((_,index)=>forward[index])
  const sealed=forward.every((field,index)=>field===(index<4))
  const outcome=!sealed?'Contract mismatch':logout&&fresh?'Denied by server state':'Accepted until expiry'
  function test() {
    setSeen(true)
    const retained=sawRetention||sealed&&logout&&!fresh
    setSawRetention(retained)
    report(sealed&&logout&&fresh&&retained)
  }
  return <section className="ti td-disclosure" aria-label="Token disclosure and freshness">
    <header><BookOpen aria-hidden="true"/><div><h3>Keep private values on the issuer side.</h3><p>Build the Support claim set. Test what its valid signature can still prove after logout.</p></div></header>
    <div className="td-divider">
      <div><h4>Issuer record</h4>{contractFields.map((field,index)=><button type="button" key={field.id} aria-pressed={forward[index]} onClick={()=>{
        setForward(forward.map((on,i)=>i===index?!on:on));setSeen(false);report()
      }}><code>{field.id}</code><span>{forward[index]?'Delivered':'Issuer only'}</span></button>)}</div>
      <ArrowRight aria-hidden="true"/>
      <div><h4>Readable claims</h4><pre aria-label="Delivered claims">{JSON.stringify(Object.fromEntries(selected.map(field=>[field.id,field.value])),null,2)}</pre></div>
    </div>
    <div className="ti-controls">
      <button type="button" aria-pressed={logout} onClick={()=>{setLogout(!logout);setSeen(false);report()}}>{logout?'Logout recorded':'Record logout'}</button>
      <button type="button" aria-pressed={fresh} onClick={()=>{setFresh(!fresh);setSeen(false);report()}}>{fresh?'Server-state check enabled':'Local validation only'}</button>
      <button type="button" onClick={test}>Inspect receiver decision</button>
    </div>
    <p role="status">{seen?outcome+'. The fixture is inside its expiry window with a valid signature.':
      'Preserve the four required fields and observe logout under both receiver policies.'}</p>
  </section>
}
