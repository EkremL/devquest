import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './credential-compartments.css'

type Props = { report: ReportActivity }
const stores = [
  { name:'Memory', lifetime:'Current document only', script:true, delivery:'App adds Authorization' },
  { name:'sessionStorage', lifetime:'This tab’s page session', script:true, delivery:'App adds Authorization' },
  { name:'localStorage', lifetime:'Other same-origin tabs can read it', script:true, delivery:'App adds Authorization' },
  { name:'HttpOnly cookie', lifetime:'Browser-managed cookie lifetime', script:false, delivery:'Browser attaches eligible cookie' },
] as const

export function CredentialCompartments({ report }: Props) {
  const [store, setStore] = useState(0)
  const [view, setView] = useState('Current document')
  const [observed, setObserved] = useState<string[]>([])
  const [probe, setProbe] = useState<string>()
  const specimen = stores[store]
  const survives = view === 'Current document' || store > 1 || (store===1 && view === 'Reload same tab')
  function inspect(kind: 'script' | 'request') {
    const key = kind === 'script' ? store === 3 ? 'http-only-script' : store === 1 && view === 'New isolated tab' ? 'tab-scope' :
      store === 2 && view === 'New isolated tab' ? 'origin-scope' : '' : store === 3 ? 'cookie-delivery' : store === 0 && view === 'Reload same tab' ? 'memory-lost' : ''
    const next = key ? [...new Set([...observed,key])] : observed
    setObserved(next)
    setProbe(kind === 'script' ? !survives ? 'This document has no retained value.' : specimen.script ?
      'Same-origin script can read the retained value.' : 'The browser withholds the HttpOnly value from script.' :
      !survives ? 'No retained credential is available for this request.' : specimen.delivery + '.')
    report(next.length === 5)
  }
  function adjust(action:()=>void) { action(); setProbe(undefined); report() }
  return (
    <section className="so custody-compartments" aria-label="Credential compartments and delivery">
      <h3>Move between documents. Probe who can use the value.</h3>
      <p>Compare memory after reload, tab versus origin scope in a new tab, and both probes for HttpOnly.</p>
      <div className="so-controls">{stores.map(({name},index)=><button type="button" key={name} aria-pressed={store===index}
        onClick={()=>adjust(()=>setStore(index))}>{name}</button>)}</div>
      <div className="custody-deck">
        <div><small>Visit-local contexts</small>
          {['Current document','Reload same tab','New isolated tab'].map(name=><button key={name} type="button" aria-pressed={view===name} onClick={()=>adjust(()=>setView(name))}>{name}</button>)}
        </div>
        <div className="custody-specimen"><small>{specimen.name}</small><strong>{survives?'Fixture retained':'Fixture absent'}</strong><small>{specimen.lifetime}</small></div>
        <div><small>Independent probes</small><button type="button" onClick={()=>inspect('script')}>Inspect script access</button>
          <button type="button" onClick={()=>inspect('request')}>Inspect request delivery</button></div>
      </div>
      <p className="so-note" role="status">{probe??'Choose a context and inspect who reads or delivers the retained value.'} {observed.length}/5 observations.</p>
      <small>Fixed same-origin fixture with eligible cookie scope. The new tab has no opener. No browser storage or credentials are actually used.</small>
    </section>
  )
}

const routes = ['Browser → BFF', 'BFF → API', 'Native → API'] as const
const custody = ['Session cookie','Service-held access','Native-held access'] as const
export function TransportWiring({ report }: Props) {
  const [active,setActive] = useState(0)
  const [assignment,setAssignment] = useState<Record<number,string>>({})
  const [intent,setIntent] = useState(false)
  const [evidence,setEvidence] = useState<string>()
  const intact = routes.every((_,index)=>assignment[index]===custody[index]) && intent
  function assign(value:string) { setAssignment({...assignment,[active]:value}); setEvidence(undefined); report() }
  return (
    <section className="so transport-wiring" aria-label="Browser BFF and native custody plan">
      <h3>Wire two clients without exposing the BFF token.</h3>
      <p>Assign a credential to each connection, then prove the browser’s write still requires independent intent evidence.</p>
      <div className="wiring-routes">{routes.map((label,index)=><button key={label} type="button" aria-pressed={active===index}
        onClick={()=>{setActive(index);report()}}><strong>{label}</strong><small>{assignment[index]??'No credential connected'}</small></button>)}</div>
      <div className="so-controls" role="group" aria-label="Connect credential to selected route">
        {custody.map(value=><button key={value} type="button" onClick={()=>assign(value)}>{value}</button>)}
      </div>
      <div className="so-controls">
        <button type="button" aria-pressed={intent} onClick={()=>{setIntent(!intent);setEvidence(undefined);report()}}>Require browser intent proof</button>
        <button type="button" onClick={()=>{
          const missing=routes.find((_,index)=>assignment[index]!==custody[index])
          setEvidence(missing ? missing+' has the wrong credential boundary.' : !intent ?
            'The browser’s ambient session can reach the write without intent evidence.' :
            'The browser holds only its session association. The API receives a scoped credential on each path.')
          report(intact)
        }}>Verify three connections</button>
      </div>
      <p className="so-note" role="status">{evidence??'Verification pending on the current wiring.'}</p>
    </section>
  )
}
