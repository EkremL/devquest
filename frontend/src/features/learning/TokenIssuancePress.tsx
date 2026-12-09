import { useState } from 'react'
import { ArrowDown, Braces, ContactRound } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { encodeTokenPart, tokenBytes } from './tokenLaboratoryBytes'
import './token-laboratory.css'
import './token-issuance-press.css'

type Props = {report:ReportActivity}
const header=JSON.stringify({alg:'RS256',kid:'stage-b'})

export function CompactInputPress({report}:Props) {
  const [national,setNational]=useState(false)
  const [spaces,setSpaces]=useState(false)
  const [index,setIndex]=useState(0)
  const [baseline,setBaseline]=useState<string>()
  const [comparisons,setComparisons]=useState<string[]>([])
  const subject=national?'acct-é2':'acct-42'
  const payload=JSON.stringify({iss:'identity.example.test',sub:subject,aud:'support-api',iat:120,exp:180},null,spaces?2:0)
  const segment=encodeTokenPart(payload)
  const bytes=Array.from(subject,char=>({char,hex:tokenBytes(char)}))
  const inspected=bytes[index]
  const offset=bytes.slice(0,index).reduce((sum,point)=>sum+point.hex.length,0)
  const captured=baseline===segment
  function mark() {
    if(!baseline) {
      setBaseline(segment)
      report()
      return
    }
    const type=captured?'':national&&!spaces?'utf8':!national&&spaces?'format':''
    const seen=[...new Set([...comparisons,...(type?[type]:[])])]
    setComparisons(seen)
    report(seen.length===2)
  }
  return <section className="ti tp-press" aria-label="Compact JWS signing-input press">
    <header><Braces aria-hidden="true"/><div><h3>Watch text become the bytes signed.</h3><p>Pin the original. Change its subject and its JSON spacing independently.</p></div></header>
    <div className="ti-controls">
      <button type="button" aria-pressed={national} onClick={()=>{setNational(!national);setIndex(5);report()}}>{national?'Unicode subject':'ASCII subject'}</button>
      <button type="button" aria-pressed={spaces} onClick={()=>{setSpaces(!spaces);report()}}>{spaces?'Indented JSON':'Compact JSON'}</button>
      <button type="button" disabled={!baseline&&(national||spaces)} onClick={mark}>{baseline?'Compare with pinned bytes':'Pin original input'}</button>
    </div>
    <div className="tp-strip" role="group" aria-label="Subject characters">
      {bytes.map((value,i)=><button key={i} type="button" aria-pressed={i===index} aria-label={`Character ${i+1}: ${value.char}`}
        onClick={()=>{setIndex(i);report()}}><strong>{value.char}</strong><code>{value.hex.join(' ')}</code></button>)}
    </div>
    <small>Subject byte offset {offset} · <code>{inspected.hex.join(' ')}</code> · {inspected.hex.length} {inspected.hex.length===1?'byte':'bytes'}</small>
    <div className="tp-order">
      <div><small>01 · UTF-8 JSON</small><code>{payload}</code></div>
      <ArrowDown aria-hidden="true"/>
      <div><small>02 · Base64URL of payload, without padding</small><code>{segment}</code></div>
      <ArrowDown aria-hidden="true"/>
      <div><small>03 · Exact input before signing</small><code>{encodeTokenPart(header)}<b>.</b>{segment}</code></div>
    </div>
    <p role="status">{baseline?captured?'Exact baseline bytes.':`Signing bytes changed. ${spaces?'Spacing affects the serialized bytes. ':''}${national?'The subject includes a multibyte character.':''}`:
      'The preview ends at the signing input.'} {comparisons.length} / 2 independent changes recorded.</p>
  </section>
}

const contract=[
  {label:'Subject', field:'sub', trusted:'principal.acct-42', requested:'body.overrideSubject'},
  {label:'Audience',field:'aud',trusted:'approved support-api',requested:'body.requestedAudience'},
  {label:'Authorities',field:'scope',trusted:'service read grant',requested:'body.requestedScopes'},
] as const
export function IssuanceProvenance({report}:Props) {
  const [inputs,setInputs]=useState([false,false,false])
  const [checked,setChecked]=useState(false)
  const [safeReceipt,setSafeReceipt]=useState(false)
  const [ sawRefusal,setSawRefusal ]=useState(false)
  const eligible=inputs.every(Boolean)&&safeReceipt
  return <section className="ti tp-origin" aria-label="Issuer provenance and response">
    <header><ContactRound aria-hidden="true"/><div><h3>Give the encoder authoritative inputs.</h3><p>Repair the source of each claim. Keep the signed credential separate from the private account record.</p></div></header>
    <div className="tp-provenance">
      {contract.map((part,i)=><div key={part.field} data-approved={inputs[i]}><span>{part.label}</span>
        <button type="button" aria-pressed={inputs[i]} onClick={()=>{
          setInputs(inputs.map((value,index)=>index===i?!value:value));setChecked(false);report()
        }}>{inputs[i]?part.trusted:part.requested}</button><code>{part.field}</code></div>)}
      <div data-approved="true"><span>Times</span><b>Issuer clock 120 s + profile 60 s</b><code>iat / exp</code></div>
    </div>
    <div className="ti-controls">
      <button type="button" aria-pressed={safeReceipt} onClick={()=>{setSafeReceipt(!safeReceipt);setChecked(false);report()}}>
        {safeReceipt?'Bounded response selected':'Response includes account record'}</button>
      <button type="button" onClick={()=>{
        setChecked(true);setSawRefusal(sawRefusal||!eligible);report(sawRefusal&&eligible)
      }}>Check issuance contract</button>
    </div>
    {checked&&eligible&&<pre className="tp-receipt" aria-label="Bounded example response">{'{ "access_token": "[sealed fixture]", "token_type": "Bearer", "expires_in": 60 }'}</pre>}
    <p role="status">{checked?eligible?'The shaped input and bounded response satisfy this issuer contract.':'Issuance refused. A claim source or output projection still crosses the wrong boundary.':
      'Fixture only. The issuing service must choose the principal, grant, audience and time.'}</p>
  </section>
}
