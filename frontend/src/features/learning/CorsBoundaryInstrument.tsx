import { Fragment, useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './cors-boundary-instrument.css'

type Props = { report: ReportActivity }
const portal = 'https://desk.example.test'
const comparisons = [
  { name: 'Path and default port', address: 'https://desk.example.test:443/reports' },
  { name: 'Scheme', address: 'http://desk.example.test:443/reports' },
  { name: 'Sibling host', address: 'https://api.example.test/reports' },
  { name: 'Different port', address: 'https://desk.example.test:8443/reports' },
]

export function compareOrigin(left: string, right: string) {
  const a = new URL(left)
  const b = new URL(right)
  const port = (value: URL) => value.port || (value.protocol === 'https:' ? '443' : '80')
  return [
    { kind: 'Scheme', a: a.protocol.slice(0, -1), b: b.protocol.slice(0, -1) },
    { kind: 'Host', a: a.hostname, b: b.hostname },
    { kind: 'Effective port', a: port(a), b: port(b) },
  ]
}

function OriginValue({ value }: { value: string }) {
  const segments = value.split('.')
  return <code>{segments.map((segment, index) => (
    <Fragment key={index}>{index > 0 && <>.<wbr /></>}{segment}</Fragment>
  ))}</code>
}

export function OriginComparator({ report }: Props) {
  const [active, setActive] = useState(0)
  const [observed, setObserved] = useState<number[]>([])
  const [review, setReview] = useState<string>()
  const values = compareOrigin(portal, comparisons[active].address)
  const mismatch = values.find(value => value.a !== value.b)
  function mark(decision: string) {
    if (decision !== (mismatch?.kind ?? 'No difference')) {
      setReview('That choice does not match the normalized tuple. Inspect the differing field.')
      report()
      return
    }
    const next = [...new Set([...observed, active])]
    setObserved(next)
    setReview(mismatch ? mismatch.kind + ' crosses the origin boundary.' : 'All three fields match. Path and default-port spelling do not change the origin.')
    report(next.length === comparisons.length)
  }
  return (
    <section className="so origin-instrument" aria-label="Origin territory comparator">
      <header>
        <h3>Find the field that crosses the boundary.</h3>
        <p>Sample a same-origin URL and then compare each of the three changes.</p>
      </header>
      <div className="so-controls">{comparisons.map(({ name }, index) => (
        <button key={name} type="button" aria-pressed={index === active} onClick={() => { setActive(index); setReview(undefined); report() }}>{name}</button>
      ))}</div>
      <div className="origin-rulers" aria-label="Normalized origin tuples">
        <div className="origin-legends"><small>Page origin</small><small>Selected destination</small></div>
        {values.map(value => (
          <div className="origin-link" key={value.kind} data-different={value.a !== value.b}>
            <OriginValue value={value.a} /><span>{value.kind}<b>{value.a === value.b ? 'Equal' : 'Different'}</b></span><OriginValue value={value.b} />
          </div>
        ))}
      </div>
      <div className="so-controls" role="group" aria-label="Record the field that decides the boundary">
        {['No difference','Scheme','Host','Effective port'].map(decision => <button key={decision} type="button" onClick={() => mark(decision)}>{decision}</button>)}
      </div>
      <p className="so-note" role="status">{review ?? 'Record which field decides the boundary.'} {observed.length}/4 observations.</p>
    </section>
  )
}

const traceCases = [
  { name: 'Plain report', method: 'GET', preflight: false, permission: false, shared: false },
  { name: 'JSON · refused', method: 'POST', preflight: true, permission: false, shared: false },
  { name: 'JSON · shared', method: 'POST', preflight: true, permission: true, shared: true },
  { name: 'JSON · withheld', method: 'POST', preflight: true, permission: true, shared: false },
]
export function corsExchange({ preflight, permission, shared }: Pick<(typeof traceCases)[number], 'preflight' | 'permission' | 'shared'>) {
  const sent = !preflight || permission
  return { sent, exposed: sent && shared }
}

export function CorsExchangeScope({ report }: Props) {
  const [selected, setSelected] = useState(0)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<number[]>([])
  const [prediction, setPrediction] = useState<string>()
  const fixture = traceCases[selected]
  const { sent, exposed } = corsExchange(fixture)
  const reach = !sent ? 'Only OPTIONS' : exposed ? 'Server and page' : 'Server only'
  function advance() {
    setStep(step + 1)
    if (step === 2 && prediction === reach) {
      const next = [...new Set([...seen, selected])]
      setSeen(next)
      report(next.length === traceCases.length)
    } else report()
  }
  function rewind() {
    setStep(0)
    setPrediction(undefined)
    report()
  }
  return (
    <section className="so cors-scope" aria-label="Outbound request and response exposure trace">
      <h3>Watch the outward and return journeys.</h3>
      <p>Step each fixture. A refused preflight and a withheld response leave different traces.</p>
      <div className="so-controls">{traceCases.map(({ name }, index) => (
        <button key={name} type="button" aria-pressed={selected === index} onClick={() => { setSelected(index); rewind() }}>{name}</button>
      ))}</div>
      <ol className="cors-events">
        <li data-stage={step < 1 ? 'waiting' : fixture.preflight && !fixture.permission ? 'blocked' : 'passed'}>
          <b>01 · Before sending</b><span>{step < 1 ? 'Awaiting browser decision' : !fixture.preflight ? 'Direct request · safelisted' : fixture.permission ? 'OPTIONS allowed · no cookie in preflight' : 'OPTIONS refused · no cookie in preflight'}</span>
        </li>
        <li data-stage={step < 2 ? 'waiting' : sent ? 'passed' : 'blocked'}>
          <b>02 · Server observation</b><span>{step < 2 ? 'Awaiting request evidence' : sent ? fixture.method + ' reached the application · 200' : 'Actual request skipped'}</span>
        </li>
        <li data-stage={step < 3 ? 'waiting' : exposed ? 'passed' : 'blocked'}>
          <b>03 · Page observation</b><span>{step < 3 ? 'Awaiting browser result' : exposed ? 'JSON body available to page' : sent ? 'Response received · body unavailable to page' : 'No actual response'}</span>
        </li>
      </ol>
      <div className="so-controls" role="group" aria-label="Predict the final reach">
        {['Only OPTIONS','Server only','Server and page'].map(value => (
          <button key={value} type="button" aria-pressed={prediction === value} disabled={step === 3} onClick={() => { setPrediction(value); report() }}>{value}</button>
        ))}
      </div>
      <div className="so-controls"><button type="button" onClick={advance} disabled={!prediction || step === 3}>Advance trace</button>
        <button type="button" onClick={rewind}>Rewind trace</button></div>
      <p className="so-note" role="status">{step === 3 ? (prediction === reach ? 'Prediction confirmed. ' : 'Compare the prediction with the observed path. ') +
        (exposed ? 'The actual response independently passed the browser check.' : sent ? 'The server responded. The browser kept the body from the page.' : 'The browser stopped after the preflight refusal.') : 'Predict the final reach, then step through the observations.'} {seen.length}/4 verified.</p>
    </section>
  )
}

const deploymentCases = ['Production operator', 'Unlisted portal', 'Operator without report permission'] as const
const expected = ['Report shared', 'Preflight refused', 'Report authorization denied']
export function CorsDeploymentProof({ report }: Props) {
  const [source, setSource] = useState<'development' | 'production'>('development')
  const [ordered, setOrdered] = useState(false)
  const [results, setResults] = useState<Record<string, string>>({})
  function probe(name: typeof deploymentCases[number]) {
    const outcome = !ordered ? 'Authentication stopped OPTIONS' :
      source === 'development' || name === 'Unlisted portal' ? 'Preflight refused' :
        name === 'Production operator' ? 'Report shared' : 'Report authorization denied'
    const next = { ...results, [name]: outcome }
    setResults(next)
    report(deploymentCases.every((item, index) => next[item] === expected[index]))
  }
  function change(action: () => void) {
    action()
    setResults({})
    report()
  }
  return (
    <section className="so cors-release" aria-label="Scoped production CORS release proof">
      <h3>Restore the report without opening the route.</h3>
      <p>The production portal moved. Use only its exact origin and let CORS handle the cookie-free OPTIONS before the identity gate.</p>
      <div className="cors-wiring">
        <button type="button" aria-pressed={source === 'production'} onClick={() => change(() => setSource(source === 'production' ? 'development' : 'production'))}>
          <small>Origin policy · {source}</small><code>{source === 'production' ? portal : 'http://localhost:5173'}</code>
        </button>
        <button type="button" aria-pressed={ordered} onClick={() => change(() => setOrdered(!ordered))}>
          <small>Request path</small><b>{ordered ? 'CORS → Authentication → Authorization' : 'Authentication → CORS → Authorization'}</b>
        </button>
      </div>
      <ul className="cors-probes">{deploymentCases.map(name => (
        <li key={name}><button type="button" onClick={() => probe(name)}>{name}</button><span>{results[name] ?? 'Evidence pending'}</span></li>
      ))}</ul>
      <p className="so-note" role="status">{Object.keys(results).length}/3 observations on this configuration. {deploymentCases.every((item, index) => results[item] === expected[index]) ? 'The authorized report is readable, while the other portal and missing permission still fail.' : 'Changing either control invalidates these observations.'}</p>
    </section>
  )
}
