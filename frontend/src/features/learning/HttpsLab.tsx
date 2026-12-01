import { useState } from 'react'
import { AppWindow, LockKeyhole, Network, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './https-lab.css'

type Activity = { report: ReportActivity }
const hops = [{ id: 'private', label: 'HTTP on isolated link' }, { id: 'tls', label: 'TLS to origin' }] as const
export function EdgeTransport({ report }: Activity) {
  const [hop, setHop] = useState<'private' | 'tls'>('private')
  const [metadata, setMetadata] = useState(false)
  const [inspected, setInspected] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function change() { setInspected(false); report() }
  return <div className="mx-canvas browser-boundary-lab https-lab" data-work="https-edge">
    <LabHeading label="Transport diagram" title="Which connection does the certificate protect?">
      Inspect both origin links. For the isolated HTTP link, compare the app’s scheme before and after enabling trusted edge metadata.
    </LabHeading>
    <Switcher label="Edge to application link" options={hops} value={hop} onChange={next => { setHop(next); change() }}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={metadata} onChange={event => { setMetadata(event.target.checked); change() }}/>Use forwarding metadata from the trusted edge</label></div>
    <TechnicalPath label="Independent transport hops" nodes={[
      { id:'browser', label:'Browser', value:'HTTPS to edge', icon:AppWindow, tone:'trusted' },
      { id:'edge', label:'Reverse proxy', value:'Valid public certificate · TLS terminates here', icon:LockKeyhole, tone:'trusted', boundary:true },
      { id:'origin', label:'Application', value:!inspected ? 'Inspect effective scheme' : (hop === 'tls' || metadata) ? 'Effective scheme HTTPS' : 'Effective scheme HTTP', icon:Server, tone:inspected ? hop === 'tls' ? 'trusted' : 'pending' : 'quiet' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, hop === 'tls' ? 'tls' : String(metadata)])]
      setSeen(next); setInspected(true); report(next.length === 3)
    }}>Inspect transport hops</button>
    {inspected && <Feedback title={hop === 'tls' ? 'Both links use TLS' : metadata ? 'Public scheme recovered' : 'The origin link still uses HTTP'} tone={hop === 'tls' ? 'trusted' : 'pending'}>
      {hop === 'tls' ? 'The proxy validates the origin certificate for the independent TLS hop.' : metadata ? 'The trusted edge sets the public scheme. Metadata does not encrypt the origin link.' : 'The application sees its local transport. Confirm isolation and correct public URL handling.'}
    </Feedback>}
  </div>
}

const clock = [{ id: '0', label: 'Minute 0' }, { id: '4', label: 'Minute 4' }, { id: '5', label: 'Minute 5' }] as const
export function HstsTimeline({ report }: Activity) {
  const [time, setTime] = useState<(typeof clock)[number]['id']>('0')
  const [learned, setLearned] = useState(false)
  const [tested, setTested] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const force = learned && Number(time) < 5
  return <div className="mx-canvas browser-boundary-lab https-lab" data-work="https-hsts">
    <LabHeading label="Browser policy clock" title="Before, during, and after a remembered HTTPS policy">
      Compare a fresh browser with a browser that learned a five-minute policy over HTTPS. Check just before and exactly at its modeled expiry. No preload entry exists.
    </LabHeading>
    <ol className="issuer-timeline https-timeline" aria-label="HSTS lifecycle">
      <li data-event={learned}><strong>Minute 0</strong><span>{learned ? 'HTTPS response recorded max-age=300' : 'No HTTPS policy stored'}</span></li>
      <li data-event={force}><strong>Minute 4</strong><span>Inside the policy window</span></li>
      <li><strong>Minute 5</strong><span>Policy expires</span></li>
    </ol>
    <Switcher label="Browser clock" options={clock} value={time} onChange={next => { setTime(next); setTested(false); report() }}/>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={learned || time !== '0'} onClick={() => { setLearned(true); setTested(false); report() }}>Record HTTPS response</button>
      <button type="button" className="primary-button" onClick={() => {
        const next = [...new Set([...seen, time + ':' + learned])]
        setSeen(next); setTested(true); report(['0:false','4:true','5:true'].every(item => next.includes(item)))
      }}>Evaluate browser upgrade</button>
    </div>
    {tested && <Feedback title={force ? 'Browser upgrades before sending' : 'No stored upgrade applies'} tone={force ? 'trusted' : 'pending'}>
      {force ? 'This host has a current HSTS entry. The browser uses HTTPS before a plaintext request could be sent.' : 'This fixture has no applicable HSTS policy at the selected time. Other browser upgrade behavior is outside the model.'}
    </Feedback>}
  </div>
}

const protections = [
  { id:'type', label:'Require declared script types', field:'X-Content-Type-Options: nosniff', effect:'Correct media types remain necessary. Script and style loads can be rejected for type mismatch.' },
  { id:'sources', label:'Allow same-origin script sources', field:"Content-Security-Policy: script-src 'self'", effect:'The browser enforces the configured script sources on a supporting page.' },
  { id:'frames', label:'Deny embedding of the dashboard', field:'X-Frame-Options: DENY', effect:'The dashboard declines embedding. CSP frame-ancestors is the modern policy for finer control.' },
  { id:'referrer', label:'Send only the origin on cross-origin links', field:'Referrer-Policy: strict-origin-when-cross-origin', effect:'A cross-origin navigation without a downgrade sends the origin. A HTTPS-to-HTTP downgrade omits the referrer.' },
] as const
export function ResponsePolicy({ report }: Activity) {
  const [enabled, setEnabled] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  return <div className="mx-canvas browser-boundary-lab https-lab" data-work="https-policy">
    <LabHeading label="Response contract" title="Compose a policy for a private dashboard">
      Require declared script types, constrain script sources and framing, and minimize cross-origin referrer detail. Inspect the resulting wire headers and test the contract.
    </LabHeading>
    <ul className="https-policies" aria-label="Dashboard response header plan">{protections.map(rule => <li key={rule.id}>
      <label><input type="checkbox" checked={enabled.includes(rule.id)} onChange={event => {
        setEnabled(event.target.checked ? [...enabled, rule.id] : enabled.filter(id => id !== rule.id))
        setChecked(false); report()
      }}/>{rule.label}</label>
      <code>{enabled.includes(rule.id) ? rule.field : 'Header absent'}</code>
      {checked && enabled.includes(rule.id) && <span>{rule.effect}</span>}
    </li>)}</ul>
    <button className="primary-button" type="button" onClick={() => { setChecked(true); report(enabled.length === protections.length) }}>Test response contract</button>
    {checked && <Feedback title={enabled.length === protections.length ? 'Response contract satisfied' : 'Browser policy incomplete'} tone={enabled.length === protections.length ? 'trusted' : 'pending'}>
      {enabled.length === protections.length ? 'Each header supplies its own browser behavior. Keep resource authorization and output handling in the app.' : 'Inspect which expected response headers are absent and compare their effects.'}
    </Feedback>}
  </div>
}

const cacheModes=[{ id:'private', label:'Private' }, { id:'no-store', label:'No store' }] as const
const links=[{ id:'https', label:'HTTPS request' }, { id:'http', label:'HTTP request' }] as const
export function CacheCookie({ report }: Activity) {
  const [cache, setCache] = useState<'private' | 'no-store'>('private')
  const [link, setLink] = useState<'https' | 'http'>('https')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function change() { setChecked(false); report() }
  return <div className="mx-canvas browser-boundary-lab https-lab" data-work="https-cache">
    <LabHeading label="Delivery matrix" title="The response cache and the cookie travel independently">
      Compare both cache settings over HTTPS, then hold No store and change only the request scheme. The cookie uses Secure and is otherwise eligible.
    </LabHeading>
    <Switcher label="Response Cache-Control" options={cacheModes} value={cache} onChange={next => { setCache(next); change() }}/>
    <Switcher label="Cookie request transport" options={links} value={link} onChange={next => { setLink(next); change() }}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, cache + ':' + link])]
      setSeen(next); setChecked(true); report(['private:https','no-store:https','no-store:http'].every(item => next.includes(item)))
    }}>Evaluate cache and cookie</button>
    {checked && <div role="status" className="https-cache-results">
      <p><strong>{cache === 'private' ? 'Private caches may store the response' : 'Caches must not store the response'}</strong><br/>This result uses the selected Cache-Control directive.</p>
      <p><strong>{link === 'https' ? 'Secure cookie can be sent' : 'Secure cookie withheld'}</strong><br/>The lab uses an ordinary production host and assumes the rest of the cookie policy permits delivery.</p>
    </div>}
  </div>
}

const deployment = [
  { id:'edge', label:'Edge-to-origin network', detail:'The shared origin network requires validated TLS on the origin link.', fix:'Validate TLS to origin' },
  { id:'scheme', label:'Public scheme evidence', detail:'Public URLs must use metadata supplied by the trusted edge.', fix:'Normalize scheme at trusted edge' },
  { id:'cache', label:'Sensitive report response', detail:'The report is personal and must not remain in browser or proxy caches.', fix:'Add Cache-Control no-store' },
] as const
export function EdgeRelease({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof deployment)[number]['id']>('edge')
  const [fixed, setFixed] = useState<string[]>([])
  const [tested, setTested] = useState(false)
  const item = deployment.find(row => row.id === selected)!
  const passed = fixed.length === deployment.length
  return <div className="mx-canvas browser-boundary-lab https-lab" data-work="https-final">
    <LabHeading label="Edge deployment review" title="Repair three independent failures before release">
      Inspect each evidence source, apply its targeted repair, then check the end-to-end contract.
    </LabHeading>
    <Switcher label="Deployment evidence" options={deployment} value={selected} onChange={next => { setSelected(next); setTested(false); report() }}/>
    <p className="https-evidence">{item.detail}</p>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={fixed.includes(selected)} onClick={() => {
        setFixed([...fixed, selected]); setTested(false); report()
      }}>{item.fix}</button>
      <button type="button" className="primary-button" onClick={() => { setTested(true); report(passed) }}>Run deployment checks</button>
    </div>
    <TechnicalPath label="Edge release gates" nodes={deployment.map(row => ({
      id:row.id, label:row.label, value:fixed.includes(row.id) ? 'Repair applied' : 'Needs review', icon:Network,
      tone:fixed.includes(row.id) ? 'trusted' : 'pending',
    }))}/>
    {tested && <Feedback title={passed ? 'Deployment checks passed' : 'Deployment has unresolved gates'} tone={passed ? 'trusted' : 'rejected'}>
      {passed ? 'Two TLS hops protect transport, trusted metadata restores the public scheme, and the sensitive response carries no-store.' : 'Follow each unresolved gate to its own owner. A response header cannot repair an unencrypted network hop.'}
    </Feedback>}
  </div>
}
