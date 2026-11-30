import { useState } from 'react'
import { FileKey2, Fingerprint, KeyRound } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'

type Activity = { report: ReportActivity }
const methods=[{id:'mac',label:'HS256 · shared key'},{id:'rsa',label:'RS256 · key pair'}] as const
type Method=typeof methods[number]['id']
export function KeyCapabilities({report}:Activity) {
  const [method,setMethod]=useState<Method>('mac')
  const [reached,setReached]=useState(-1)
  const [seen,setSeen]=useState<Method[]>([])
  const symmetric=method==='mac'
  return <div className="mx-canvas m3-lab jwt-lab jwt-keys" data-work="keys-capability">
    <LabHeading label="Key ownership trace" title="Which verifier also has signing capability?">
      Walk both illustrative paths from origin to verifier. The diagram identifies capabilities without performing cryptography.
    </LabHeading>
    <Switcher label="Signing family" options={methods} value={method} onChange={id=>{setMethod(id);setReached(-1);report()}}/>
    <TechnicalPath label="Issuer → message → verifier" nodes={[
      {id:'sign',label:'Issuer',value:reached<0?'Waiting':symmetric?'Shared secret':'Private key',icon:KeyRound,tone:'identity'},
      {id:'message',label:'Artifact',value:reached<1?'Waiting':symmetric?'Payload + MAC':'Payload + signature',icon:FileKey2,tone:'pending'},
      {id:'verifier',label:'Verifier',value:reached<2?'Waiting':symmetric?'Same secret · can create MACs':'Trusted public key · verify only',icon:Fingerprint,tone:reached===2?'trusted':'quiet',boundary:true},
    ]}/>
    <button className="primary-button" type="button" disabled={reached===2} onClick={()=>{
      const next=reached===1?[...new Set([...seen,method])]:seen
      setReached(reached+1);setSeen(next);report(next.length===methods.length)
    }}>Advance key path</button>
    {reached===2&&<Feedback title={symmetric?'Signing capability is shared':'Verification is separated'} tone="trusted">
      {symmetric?'Both holders can compute authentication tags with this key.':'The public key verifies signatures while the private key remains at the issuer.'}
    </Feedback>}
  </div>
}

export function KeyPolicy({report}:Activity) {
  const [method,setMethod]=useState<Method>('mac')
  const [strong,setStrong]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const minimum=method==='mac'?256:2048
  const actual=strong?minimum:minimum/2
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab jwt-keys" data-work="keys-policy">
    <LabHeading label="Cryptographic policy" title="Measure the right property for each algorithm">
      Compare a below-minimum fixture and the JOSE minimum for both cryptographic families.
    </LabHeading>
    <Switcher label="Algorithm profile" options={methods} value={method} onChange={id=>{setMethod(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={strong} onChange={e=>{setStrong(e.target.checked);clear()}}/> Use the minimum-size fixture</label>
    <div className="jwt-window"><span>{method==='mac'?'Shared key size':'RSA modulus'}</span><strong>{actual} bits</strong><span>{minimum} bits minimum</span></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,method+':'+strong])]
      setSeen(next);setChecked(true);report(next.length===4)
    }}>Check key size</button>
    {checked&&<Feedback title={strong?'Key meets the JOSE minimum':'Key is below the JOSE minimum'} tone={strong?'trusted':'rejected'}>
      {strong?'A size check passes. The deployment still needs approved parameters and trusted origin.':
        method==='mac'?'A shorter secret misses the required HS256 key size.':'This RSA modulus is below the required minimum.'}
    </Feedback>}
  </div>
}

export function KeyProvision({report}:Activity) {
  const [generated,setGenerated]=useState(false)
  const [vault,setVault]=useState(false)
  const [publicOnly,setPublicOnly]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=generated&&vault&&publicOnly
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab jwt-keys" data-work="keys-provision">
    <LabHeading label="Provisioning workbench" title="Prepare the issuer without distributing its private key">
      Adjust how the fixture generates, holds and publishes key material. The underlying key values are never displayed or generated here.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={generated} onChange={e=>{setGenerated(e.target.checked);clear()}}/> Use an approved cryptographic generator</label>
      <label><input type="checkbox" checked={vault} onChange={e=>{setVault(e.target.checked);clear()}}/> Restrict signing to managed key storage</label>
      <label><input type="checkbox" checked={publicOnly} onChange={e=>{setPublicOnly(e.target.checked);clear()}}/> Publish public verification material only</label>
    </div><dl className="ir-display">
      <div><dt>Generation</dt><dd>{generated?'Cryptographic generator':'Human-authored fixture'}</dd></div>
      <div><dt>Private custody</dt><dd>{vault?'Restricted signer boundary':'General build artifact'}</dd></div>
      <div><dt>Verifier download</dt><dd>{publicOnly?'Public key metadata':'Private material included'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Review provisioning chain</button>
    {checked&&<Feedback title={ready?'Provisioning chain verified':'Provisioning chain blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'Only the authorized signer operates on the private key. Verification needs public material.':
        [generated?'':'The source does not establish key entropy.',vault?'':'Private material escapes the signing boundary.',publicOnly?'':'The verifier publication includes private material.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}

const windows=[{id:'early',label:'First new token'},{id:'overlap',label:'Old token still current'},{id:'retire',label:'Old window ended'}] as const
type WindowId=typeof windows[number]['id']
export function RotationTimeline({report}:Activity) {
  const [window,setWindow]=useState<WindowId>('early')
  const [publish,setPublish]=useState(false)
  const [retain,setRetain]=useState(false)
  const [result,setResult]=useState('')
  const [seen,setSeen]=useState<string[]>([])
  const valid=window==='early'?publish:window==='overlap'?retain:false
  function clear(){setResult('');report()}
  return <div className="mx-canvas m3-lab jwt-lab jwt-keys" data-work="keys-rotation">
    <LabHeading label="Rotation timeline" title="Which key is in the verifier's cache?">
      Repair publication before new signing and retain the old public key through its acceptance window. Test the first new token, an old valid token, and an old token after retirement.
    </LabHeading>
    <Switcher label="Key lifecycle window" options={windows} value={window} onChange={id=>{setWindow(id);clear()}}/>
    <div className="ir-controls">
      <label><input type="checkbox" checked={publish} onChange={e=>{setPublish(e.target.checked);clear()}}/> Publish the next key and wait for cache propagation</label>
      <label><input type="checkbox" checked={retain} onChange={e=>{setRetain(e.target.checked);clear()}}/> Retain old verification until expiry plus leeway</label>
    </div>
    <div className="jwt-window"><span>Publish next key</span><strong>Switch signing · overlap</strong><span>Retire old key</span></div>
    <div className="m3-lanes"><div><strong>Fixture key ID</strong><code>{window==='early'?'next':'previous'}</code></div>
      <div><strong>Trusted candidate</strong><code>{valid?'Present':'Unavailable'}</code></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      const complete=window==='early'&&!publish?'early-miss':window==='overlap'&&!retain?'old-miss':window
      const next=[...new Set([...seen,complete])]
      setSeen(next);setResult(valid?'Verification key available':'No permitted verification key')
      report(['early','overlap','retire'].every(x=>next.includes(x)))
    }}>Resolve the fixture key</button>
    {result&&<Feedback title={result} tone={valid?'trusted':'pending'}>
      {valid?'The candidate is present in the configured issuer key set. Signature and token policy still need to pass.':
        window==='early'?'The verifier cache has not observed the next public key.':window==='overlap'?'The previous public key was removed too early.':'The old acceptance window has closed and the previous key is retired.'}
    </Feedback>}
  </div>
}

export function VerificationRelease({report}:Activity) {
  const [pinned,setPinned]=useState(false)
  const [directory,setDirectory]=useState(false)
  const [reduced,setReduced]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=pinned&&directory&&reduced
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab jwt-keys" data-work="keys-release">
    <LabHeading label="Verifier incident" title="Keep header hints inside the verifier's trust boundary">
      Repair algorithm policy and key lookup. The fixture is signed-only, so also remove sensitive claims from its public payload.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={pinned} onChange={e=>{setPinned(e.target.checked);clear()}}/> Pin the configured algorithm and key type</label>
      <label><input type="checkbox" checked={directory} onChange={e=>{setDirectory(e.target.checked);clear()}}/> Limit key lookup to the configured issuer</label>
      <label><input type="checkbox" checked={reduced} onChange={e=>{setReduced(e.target.checked);clear()}}/> Keep sensitive data on the server</label>
    </div><dl className="ir-display">
      <div><dt>Unexpected header algorithm</dt><dd>{pinned?'Rejected before signature verification':'No fixed verifier policy'}</dd></div>
      <div><dt>Unknown key ID</dt><dd>{directory?'Reject missing trusted candidate':'Unbounded lookup policy'}</dd></div>
      <div><dt>Readable signed payload</dt><dd>{reduced?'Minimal claims only':'Includes private fixture metadata'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Verify key policy release</button>
    {checked&&<Feedback title={ready?'Key policy release verified':'Key policy release blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'Verification uses local trust policy, and the readable payload contains only the intended claims.':
        [pinned?'':'Algorithm choice lacks a trusted bound.',directory?'':'The key identifier could expand the lookup boundary.',reduced?'':'Signing leaves the private data readable.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
