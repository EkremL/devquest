import { useState } from 'react'
import { AppWindow, ArrowRight, KeyRound, Network, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './transport-lab.css'

type Activity = { report: ReportActivity }
const channels = [{ id: 'header', label: 'Explicit bearer header' }, { id: 'cookie', label: 'HttpOnly session cookie' }] as const
export function TransportChannels({ report }: Activity) {
  const [channel, setChannel] = useState<'header' | 'cookie'>('header')
  const [ownerPresent, setOwnerPresent] = useState(false)
  const [tested, setTested] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const header = channel === 'header'
  function change() { setTested(false); report() }
  return <div className="mx-canvas browser-boundary-lab transport-lab" data-work="transport-channels">
    <LabHeading label="Header inspection" title="Who adds the credential to the request?">
      Inspect both channels with and without their delivery condition. The packets contain fictional labels only.
    </LabHeading>
    <Switcher label="Delivery channel" options={channels} value={channel} onChange={next => { setChannel(next); setOwnerPresent(false); change() }}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={ownerPresent} onChange={event => { setOwnerPresent(event.target.checked); change() }}/>
      {header ? 'Client explicitly sets Authorization' : 'Browser finds an eligible session cookie'}</label></div>
    <div className="transport-wire" role="group" aria-label="Credential delivery">
      <div><strong>{header ? 'Request builder' : 'Browser cookie jar'}</strong><span>{header ? 'Application-controlled' : 'Browser-controlled'}</span></div>
      <ArrowRight aria-hidden="true" size={22}/>
      <div><strong>HTTPS request</strong><code>{!tested ? 'Awaiting inspection' : !ownerPresent ? 'No credential header' : header ? 'Authorization: Bearer [fixture]' : 'Cookie: session=[fixture]'}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, channel + ':' + ownerPresent])]
      setSeen(next); setTested(true); report(next.length === 4)
    }}>Inspect outbound request</button>
    {tested && <Feedback title={ownerPresent ? 'Credential attached' : 'Request has no credential'} tone={ownerPresent ? 'trusted' : 'pending'}>
      {header ? 'Storage alone does not produce an Authorization header. The resource server still validates any presented bearer value.' : 'HttpOnly limits script access to the cookie value. The browser still makes its own eligibility and delivery decisions.'}
    </Feedback>}
  </div>
}

const stores = [{ id: 'memory', label: 'In memory' }, { id: 'tab', label: 'sessionStorage' }, { id: 'origin', label: 'localStorage' }] as const
const transitions = [{ id: 'reload', label: 'Reload document' }, { id: 'new-tab', label: 'Open independent tab' }] as const
export function StorageLifecycle({ report }: Activity) {
  const [store, setStore] = useState<(typeof stores)[number]['id']>('memory')
  const [transition, setTransition] = useState<(typeof transitions)[number]['id']>()
  const [seen, setSeen] = useState<string[]>([])
  const retained = store === 'origin' || (store === 'tab' && transition === 'reload')
  return <div className="mx-canvas browser-boundary-lab transport-lab" data-work="transport-storage">
    <LabHeading label="Storage lifecycle" title="What does the next document still hold?">
      Start each event with the same stored marker. Test reload and an independent same-origin tab for all three locations. The new tab has no opener and browser storage is available.
    </LabHeading>
    <Switcher label="Marker location" options={stores} value={store} onChange={next => { setStore(next); setTransition(undefined); report() }}/>
    <div className="transport-wire" role="group" aria-label="Document lifetime">
      <div><strong>Source document</strong><span>Fixture marker available</span></div>
      <ArrowRight aria-hidden="true" size={22}/>
      <div><strong>{transition === 'reload' ? 'Reloaded document' : transition === 'new-tab' ? 'Independent tab' : 'Next document'}</strong>
        <span>{!transition ? 'Awaiting event' : retained ? 'Marker available' : 'Marker absent'}</span></div>
    </div>
    <div className="lifetime-actions">{transitions.map(event => <button className="secondary-button" type="button" key={event.id} onClick={() => {
      const next = [...new Set([...seen, store + ':' + event.id])]
      setSeen(next); setTransition(event.id); report(next.length === stores.length * transitions.length)
    }}>{event.label}</button>)}</div>
    {transition && <Feedback title={retained ? 'Marker retained' : 'Marker unavailable'} tone={retained ? 'identity' : 'pending'}>
      {store === 'memory' ? 'The document’s JavaScript state is replaced.' : store === 'tab' ? 'Session storage belongs to the origin within its top-level browsing context.' : 'Local storage belongs to the origin and can outlive individual documents.'}
    </Feedback>}
  </div>
}

const scriptStores = [
  { id: 'vault', label: 'BFF server-held token', outcome: 'Server custody', script: false },
  { id: 'cookie', label: 'HttpOnly session cookie', outcome: 'Browser-managed value', script: false },
  { id: 'web', label: 'Same-origin Web Storage', outcome: 'Script-visible value', script: true },
] as const
export function ScriptBoundary({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof scriptStores)[number]['id']>('vault')
  const [observed, setObserved] = useState<string[]>([])
  const [result, setResult] = useState<boolean | null>(null)
  const asset = scriptStores.find(item => item.id === selected)!
  return <div className="mx-canvas browser-boundary-lab transport-lab" data-work="transport-script">
    <LabHeading label="Exposure audit" title="Distinguish access to a value from use of a session">
      Predict visibility for page script at each location. Then consider what the app still needs to protect when a browser session is available.
    </LabHeading>
    <Switcher label="Credential location" options={scriptStores} value={selected} onChange={next => { setSelected(next); setResult(null); report() }}/>
    <div className="lifetime-actions">{[true, false].map(visible => <button className="secondary-button" type="button" key={String(visible)} onClick={() => {
      const correct = visible === asset.script
      const next = correct ? [...new Set([...observed, selected])] : observed
      setObserved(next); setResult(correct); report(correct && next.length === scriptStores.length)
    }}>{visible ? 'Page can read the value' : 'Value stays outside page script'}</button>)}</div>
    {result !== null && <Feedback title={result ? asset.outcome : 'Review the custody boundary'} tone={result ? 'trusted' : 'pending'}>
      {selected === 'web' ? 'Script running in the origin can read Web Storage, including sessionStorage. Shorter lifetime does not change that access.'
        : selected === 'cookie' ? 'Page script cannot read the HttpOnly value. A valid same-origin browser session can still accompany application requests.'
        : 'The OAuth token stays on the server. A BFF still needs session controls, authorization and defenses against executing untrusted script.'}
    </Feedback>}
  </div>
}

const commands = [{ id: 'read', label: 'Own report read' }, { id: 'write', label: 'Report update' }, { id: 'unlisted', label: 'Unlisted route' }] as const
export function BffTrace({ report }: Activity) {
  const [command, setCommand] = useState<(typeof commands)[number]['id']>('read')
  const [proof, setProof] = useState(false)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const allowed = command === 'read' || (command === 'write' && proof)
  function change() { setStep(0); report() }
  return <div className="mx-canvas browser-boundary-lab transport-lab" data-work="transport-bff">
    <LabHeading label="Two-hop trace" title="Keep the resource-server token behind the browser boundary">
      Trace a permitted read, a denied and approved update, and an unlisted operation. The browser has an eligible session cookie and the resource server checks authorization independently.
    </LabHeading>
    <Switcher label="Browser command" options={commands} value={command} onChange={next => { setCommand(next); change() }}/>
    {command === 'write' && <div className="boundary-controls"><label><input type="checkbox" checked={proof} onChange={event => { setProof(event.target.checked); change() }}/>
      Include valid request proof</label></div>}
    <TechnicalPath label="Browser, backend-for-frontend and resource API" nodes={[
      { id: 'ui', label: 'Browser', value: 'Session cookie on first hop', icon: AppWindow, tone: 'identity' },
      { id: 'bff', label: 'BFF', value: step > 0 ? command === 'unlisted' ? 'Route not allowed' : allowed ? 'Session and route checks passed' : 'Proof required' : 'Awaiting verification', icon: Server, tone: step === 0 ? 'quiet' : allowed ? 'trusted' : 'rejected', boundary: true },
      { id: 'api', label: 'Resource API', value: step > 1 ? allowed ? 'Explicit bearer on second hop' : 'No outbound call' : 'Awaiting BFF decision', icon: Network, tone: step === 2 && allowed ? 'trusted' : 'quiet' },
    ]}/>
    <button type="button" className="primary-button" disabled={step === 2} onClick={() => {
      const nextStep = step + 1
      const item = command === 'write' ? command + ':' + proof : command
      const next = nextStep === 2 ? [...new Set([...seen, item])] : seen
      setStep(nextStep); setSeen(next); report(next.length === 4)
    }}>Advance BFF trace</button>
    {step === 2 && <Feedback title={allowed ? 'BFF forwarded the permitted command' : 'BFF stopped before the resource API'} tone={allowed ? 'trusted' : 'rejected'}>
      {allowed ? 'The BFF forwards to an approved service with its server-held access token. The browser receives an application response.' : 'The local session is still valid. The command must also pass the route and request proof checks before an upstream call.'}
    </Feedback>}
  </div>
}

const clients = [{ id: 'browser', label: 'Browser dashboard' }, { id: 'native', label: 'Native phone app' }] as const
const designs = [{ id: 'bff', label: 'Session cookie to BFF' }, { id: 'native', label: 'Native secure store + explicit bearer' }, { id: 'shared', label: 'Shared browser Web Storage' }] as const
export function TransportRelease({ report }: Activity) {
  const [client, setClient] = useState<'browser' | 'native'>('browser')
  const [design, setDesign] = useState<(typeof designs)[number]['id']>('shared')
  const [guard, setGuard] = useState(false)
  const [tested, setTested] = useState(false)
  const [verified, setVerified] = useState<string[]>([])
  const matches = client === 'browser' ? design === 'bff' : design === 'native'
  const passed = matches && guard
  function change() { setTested(false); report() }
  return <div className="mx-canvas browser-boundary-lab transport-lab" data-work="transport-final">
    <LabHeading label="Architecture review" title="Give two clients separate delivery and retention policies">
      The dashboard must keep OAuth tokens outside JavaScript. The native client has no BFF and calls the resource API using a protected native token store. Verify both designs and their primary safeguard.
    </LabHeading>
    <Switcher label="Client architecture" options={clients} value={client} onChange={next => { setClient(next); setGuard(false); change() }}/>
    <Switcher label="Proposed delivery" options={designs} value={design} onChange={next => { setDesign(next); change() }}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={guard} onChange={event => { setGuard(event.target.checked); change() }}/>
      {client === 'browser' ? 'Verify CSRF protection on browser writes' : 'Verify secure storage, expiry and sign-out cleanup'}</label></div>
    <div className="transport-verdict"><KeyRound aria-hidden="true" size={18}/><span>{verified.length} / 2 clients reviewed</span></div>
    <button type="button" className="primary-button" onClick={() => {
      const next = passed ? [...new Set([...verified, client])] : verified.filter(item => item !== client)
      setVerified(next); setTested(true); report(next.length === 2)
    }}>Review client transport</button>
    {tested && <Feedback title={passed ? 'Client design verified' : 'Client design needs revision'} tone={passed ? 'trusted' : 'rejected'}>
      {!matches ? 'The selected storage and delivery fail this client’s stated custody or connectivity requirement.' : !guard ? 'The proposed channel needs its accompanying guard and lifecycle checks.' : 'This choice satisfies the stated constraints. Review refresh, expiry and logging independently before deployment.'}
    </Feedback>}
  </div>
}
