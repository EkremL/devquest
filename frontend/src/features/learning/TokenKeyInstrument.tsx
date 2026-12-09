import { useEffect, useState } from 'react'
import { ArrowRight, KeyRound, Repeat2 } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { decodeTokenPart } from './tokenLaboratoryBytes'
import { tokenKeyFixture } from './tokenKeyFixture'
import './token-laboratory.css'
import './token-key-instrument.css'

type Props={report:ReportActivity}

export async function verifyCourseRsaFixture(usePublishedKey:boolean){
  const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}
  const key=await crypto.subtle.importKey('jwk',usePublishedKey?tokenKeyFixture.first:tokenKeyFixture.second,algorithm,false,['verify'])
  return crypto.subtle.verify(algorithm,key,decodeTokenPart(tokenKeyFixture.tag),new TextEncoder().encode(tokenKeyFixture.input))
}

export function KeyCapabilityInstrument({report}:Props) {
  const [shared,setShared]=useState(false)
  const [received,setReceived]=useState<boolean>()
  const [readings,setReadings]=useState<boolean[]>()
  const [exposure,setExposure]=useState(false)
  const [seen,setSeen]=useState<number[]>([])
  const [unavailable,setUnavailable]=useState(false)
  useEffect(()=>{
    let mounted=true
    Promise.all([verifyCourseRsaFixture(true),verifyCourseRsaFixture(false)]).then(
      values=>{if(mounted)setReadings(values)},()=>{if(mounted)setUnavailable(true)})
    return ()=>{mounted=false}
  },[])
  function attach(mode:boolean){
    setShared(mode)
    setReceived(undefined)
    if(mode)setExposure(true)
    report((exposure||mode)&&seen.length===2&&readings?.[0]===true&&readings[1]===false)
  }
  function use(index:number) {
    const match=readings?.[index]
    if(match===undefined)return
    setReceived(match)
    const next=[...new Set([...seen,index])]
    setSeen(next)
    report(exposure&&next.length===2&&readings?.[0]===true&&readings[1]===false)
  }
  return <section className="ti tk-instrument" aria-label="Signing and verification capabilities">
    <header><KeyRound aria-hidden="true"/><div><h3>Which capability did you hand over?</h3><p>Change the material that reaches the verifier. Then check the same signed fixture with two public keys.</p></div></header>
    <div className="ti-controls" role="group" aria-label="Verifier key custody">
      <button type="button" aria-pressed={shared} onClick={()=>attach(true)}>Route shared secret</button>
      <button type="button" aria-pressed={!shared} onClick={()=>attach(false)}>Route public key</button>
    </div>
    <div className="tk-custody" data-shared={shared}>
      <div><small>Issuer</small><strong>{shared?'Shared secret':'Private key'}</strong><span>{shared?'Produce and check MAC':'Produce signature'}</span></div>
      <div className="tk-link"><ArrowRight aria-hidden="true"/><code>{shared?'same secret':'public material'}</code></div>
      <div><small>Verifier</small><strong>{shared?'Shared secret':'Public key'}</strong><span>{shared?'Produce and check MAC':'Check signature only'}</span></div>
    </div>
    {!shared&&<div className="tk-optics">
      <small>Fixed RSA signature · SHA-256 · 2048-bit fixture keys</small>
      <div className="ti-controls">
        <button type="button" disabled={!readings} onClick={()=>use(0)}>Apply published key A</button>
        <button type="button" disabled={!readings} onClick={()=>use(1)}>Apply unrelated key B</button>
      </div>
      <strong data-result={received}>{received===undefined?'No fixture result selected':received?'Signature verified with key A':'Verification rejected with key B'}</strong>
    </div>}
    <p role="status">{shared?'Both holders can produce MACs. Treat the shared verifier as another signing-capable trust boundary.':
      unavailable?'Local Web Crypto is unavailable. Use the key-role model without a verification result.':
        'The issuer’s private key stays at the issuer. The signature probe executes with local Web Crypto.'}</p>
  </section>
}

export function KeyOverlapScale({report}:Props) {
  const [published,setPublished]=useState(false)
  const [signer,setSigner]=useState<'A'|'B'>('A')
  const [time,setTime]=useState(3)
  const [old,setOld]=useState(true)
  const [verified,setVerified]=useState<string[]>([])
  const [show,setShow]=useState(false)
  const currentA=old&&time<6
  const currentB=published&&signer==='B'
  function evaluate(){
    setShow(true)
    const result=signer==='B'&&!published?'missing':
      signer==='B'&&currentA&&currentB?'overlap':time>=6&&!old&&currentB?'completed':''
    const next=[...new Set([...verified,...(result?[result]:[])])]
    setVerified(next);report(next.length===3)
  }
  return <section className="ti tk-overlap" aria-label="Key rotation overlap">
    <header><Repeat2 aria-hidden="true"/><div><h3>Retire a key after its last eligible token.</h3><p>Probe a premature switch, a working overlap and a completed retirement.</p></div></header>
    <div className="ti-controls">
      <button type="button" aria-pressed={published} onClick={()=>{setPublished(!published);setShow(false);report()}}>{published?'Key B published':'Publish verifier key B'}</button>
      <button type="button" onClick={()=>{setSigner(signer==='A'?'B':'A');setShow(false);report()}}>Issuer signs with {signer}</button>
      <button type="button" aria-pressed={old} onClick={()=>{setOld(!old);setShow(false);report()}}>{old?'Withdraw public key A':'Restore public key A'}</button>
    </div>
    <div className="tk-rail" aria-hidden="true">
      <div><span>Old A</span><b data-eligible={old} style={{width:'60%'}}>Last A expiry · t6</b></div>
      <div><span>New B</span><b data-eligible={published} style={{width:'100%'}}>{published?'Published':'Not distributed'}</b></div>
      <i style={{left:`calc(64px + (100% - 64px) * ${time/10})`}}/>
    </div>
    <label className="tk-time">Verifier clock t{time}<input type="range" min={0} max={10} value={time} onChange={event=>{setTime(Number(event.currentTarget.value));setShow(false);report()}}/></label>
    <div className="ti-controls"><button type="button" onClick={evaluate}>Check both generations</button></div>
    <p role="status">{show?`Old A: ${currentA?'verification available':time>=6?'expired':'missing key'}. New B: ${currentB?'verification available':signer==='A'?'issuer still signs with A':'no published key'}.`:
      'The fictional receiver has a trusted key registry and the old token expires at t6.'}</p>
  </section>
}
