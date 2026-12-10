import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './transport-cross-section.css'

type Props = { report: ReportActivity }
export function ProxyCrossSection({ report }: Props) {
  const [upstream,setUpstream] = useState(false)
  const [trusted,setTrusted] = useState(false)
  const [evidence,setEvidence] = useState<string>()
  const [recorded,setRecorded] = useState<string[]>([])
  function change(action:()=>void) { action();setEvidence(undefined);report() }
  function probe(kind:'transport'|'metadata') {
    const tag = kind==='transport' ? upstream?'verified':'clear' : trusted?'trusted':'untrusted'
    const next = [...new Set([...recorded,tag])]
    setRecorded(next)
    setEvidence(kind==='transport' ? upstream ? 'Both links use verified TLS. The edge and service terminate separate connections.' :
      'The client reached a TLS edge. The edge-to-service link is still cleartext in this model.' :
      trusted ? 'The service accepts the edge’s normalized scheme only from the trusted peer.' :
        'Forwarded protocol is untrusted. The service must not infer HTTPS from a client-supplied field.')
    report(next.length===4)
  }
  return (
    <section className="so proxy-cross-section" aria-label="Two independent transport connections">
      <h3>Inspect TLS on both sides of the proxy.</h3>
      <p>The browser connection stays verified. Change the second hop and the metadata trust boundary independently.</p>
      <div className="so-controls">
        <button type="button" aria-pressed={upstream} onClick={()=>change(()=>setUpstream(!upstream))}>Require verified upstream TLS</button>
        <button type="button" aria-pressed={trusted} onClick={()=>change(()=>setTrusted(!trusted))}>Trust normalized edge metadata</button>
      </div>
      <ol className="proxy-spans" aria-label="Client through reverse proxy to service">
        <li><b>Browser</b><small>Client session</small></li><li><small>Hop 1</small><b>Verified TLS</b></li>
        <li><b>Edge proxy</b><small>Terminates TLS</small></li><li data-verified={upstream}><small>Hop 2</small><b>{upstream?'Verified TLS':'Cleartext fixture'}</b></li>
        <li><b>Spring service</b><small>{trusted?'Trusted peer metadata':'Forwarded scheme untrusted'}</small></li>
      </ol>
      <div className="so-controls"><button type="button" onClick={()=>probe('transport')}>Inspect connection evidence</button>
        <button type="button" onClick={()=>probe('metadata')}>Inspect forwarded evidence</button></div>
      <p className="so-note" role="status">{evidence??'Inspect both evidence paths as you change the deployment.'} {recorded.length}/4 observations.</p>
    </section>
  )
}

const headers = [
  { label:'Script source', token:'Content-Security-Policy · script-src', legitimate:'Approved script allowed', negative:'Unlisted script restricted' },
  { label:'Framing', token:'Content-Security-Policy · frame-ancestors', legitimate:'Top-level dashboard allowed', negative:'Unlisted parent blocked' },
  { label:'Response storage', token:'Cache-Control · no-store', legitimate:'Direct dashboard response available', negative:'HTTP cache instructed to avoid storage' },
] as const
export function ResponseHeaderLab({ report }: Props) {
  const [applied,setApplied] = useState<string[]>([])
  const [outcomes,setOutcomes] = useState<string[]>([])
  function toggle(name:string) {
    setApplied(applied.includes(name)?applied.filter(value=>value!==name):[...applied,name])
    setOutcomes([])
    report()
  }
  function probe(label:string) {
    const next=[...new Set([...outcomes,label])]
    setOutcomes(next)
    report(headers.every(item=>applied.includes(item.label)&&next.includes(item.label)))
  }
  return (
    <section className="so header-layers" aria-label="Document response controls and evidence">
      <h3>Apply each header at the boundary it controls.</h3>
      <p>Use the three response layers, then probe each normal operation alongside its restricted case.</p>
      <div className="header-layers-doc"><small>Fictional report</small><strong>Private dashboard response</strong></div>
      {headers.map(item=><div className="header-layer" key={item.label}>
        <button type="button" aria-pressed={applied.includes(item.label)} onClick={()=>toggle(item.label)}><strong>{item.label}</strong><code>{item.token}</code></button>
        <button type="button" onClick={()=>probe(item.label)}>{'Probe '+item.label.toLowerCase()}</button>
        <span>{outcomes.includes(item.label) ? item.legitimate+' · '+(applied.includes(item.label)?item.negative:'Restriction absent'):'Awaiting observed behavior'}</span>
      </div>)}
      <p className="so-note" role="status">{outcomes.length}/3 probed for the current response. These directives apply independently in the configured fixture.</p>
    </section>
  )
}
