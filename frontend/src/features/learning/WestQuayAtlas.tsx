
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, Database, Hexagon, Monitor, Terminal } from 'lucide-react'
import { beginInvestigation, describeReceipt, evaluateHandoff, investigate, type Action, type Client } from './westQuayModel'
import type { ReportActivity } from './missionIds'
import './west-quay-atlas.css'

const names = { desktop: 'DataGrip', service: 'Spring Boot', listener: 'PostgreSQL', ledger: 'ledger', ledger_stage: 'ledger_stage' }
type Node = keyof typeof names
type Route = { from: Node; to: Node; kind: string; pulse?: number }
const icons = { desktop: Monitor, service: Terminal, listener: Hexagon, ledger: Database, ledger_stage: Database }
const stageNames = ['Awaiting probe', 'Socket accepted', 'Catalog opened', 'SQL returned']
const nextLabels = ['Probe listener', 'Trace catalog and role', 'Execute identity query', 'Replay this trace']

function Wires({ routes }: { routes: Route[] }) {
  const svg = useRef<SVGSVGElement>(null)
  const [geometry, setGeometry] = useState<{ width: number; height: number; down: boolean; boxes: Record<Node, DOMRect> }>()
  useLayoutEffect(() => {
    const scene = svg.current?.parentElement
    if (!scene) return
    function measure() {
      if (!scene) return
      const bounds = scene.getBoundingClientRect()
      const boxes = Object.fromEntries([...scene.querySelectorAll<HTMLElement>('[data-node]')].map(node => {
        const box = node.getBoundingClientRect()
        return [node.dataset.node, new DOMRect(box.left - bounds.left, box.top - bounds.top, box.width, box.height)]
      })) as Record<Node, DOMRect>
      setGeometry({ width: bounds.width, height: bounds.height, down: getComputedStyle(scene).getPropertyValue('--wq-down').trim() === '1', boxes })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(scene)
    return () => observer.disconnect()
  }, [])

  function shape(from: Node, to: Node) {
    if (!geometry) return ''
    const { boxes, down } = geometry
    const a = boxes[from], b = boxes[to]
    const x1 = down ? a.left + a.width / 2 : a.right
    const y1 = down ? a.bottom : a.top + a.height / 2
    const x2 = down ? b.left + b.width / 2 : b.left
    const y2 = down ? b.top : b.top + b.height / 2
    const mid = down ? (y1 + y2) / 2 : (x1 + x2) / 2
    return down
      ? `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`
      : `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
  }
  return <svg ref={svg} className="wq-wires" aria-hidden="true" viewBox={geometry ? `0 0 ${geometry.width} ${geometry.height}` : undefined}>
    {geometry && routes.map((route, index) =>
      <path key={route.from + route.to + index + '-' + (route.pulse ?? 0)}
        d={shape(route.from, route.to)} className={route.kind}
        data-pulse={route.pulse || undefined} pathLength={route.pulse ? 1 : undefined}/>)}
  </svg>
}

export function WestQuayAtlas({ report }: { report: ReportActivity }) {
  const [state, change] = useState(beginInvestigation)
  const [selected, select] = useState<Node>('service')
  const [wiring, setWiring] = useState(false)
  const [announcement, announce] = useState('')
  const [pulse, setPulse] = useState(0)
  const id = useId()
  const wireAction = useRef<HTMLButtonElement>(null)
  const advance = useRef<HTMLButtonElement>(null)
  const catalogControls = useRef<Partial<Record<Node,HTMLButtonElement | null>>>({})
  const desktop = selected === 'desktop'
  const client: Client | null = selected === 'desktop' || selected === 'service' ? selected : null
  const target = desktop ? 'ledger' : state.catalog
  const role = desktop ? 'analyst' : 'ledger_app'
  const stage = client ? state.stages[client] : 0
  const serviceStage = state.stages.service
  const verdict = evaluateHandoff(state)

  useLayoutEffect(() => {
    if (wiring) catalogControls.current[state.catalog]?.focus()
  }, [wiring, state.catalog])

  function act(action: Action) {
    const next = investigate(state, action)
    if (next !== state) {
      change(next)
      report(evaluateHandoff(next).tone === 'ready')
    }
  }

  function focusTrace() {
    requestAnimationFrame(() => advance.current?.focus())
  }

  function chooseNode(node: Node) {
    setPulse(0)
    if (wiring && (node === 'ledger' || node === 'ledger_stage')) {
      setWiring(false)
      if (node !== state.catalog) {
        act({ kind: 'bind', catalog: node })
        select('service')
        announce('Spring now points to ' + node + '. Verify the new binding.')
        focusTrace()
      } else {
        announce('Spring already points to ' + node + '.')
        wireAction.current?.focus()
      }
      return
    }
    select(node)
  }

  function step(direction: 1 | -1) {
    if (!client) return
    const next = investigate(state, { kind: 'step', client, direction }).stages[client]
    setPulse(client === 'service' && next > stage && !matchMedia('(prefers-reduced-motion: reduce)').matches ? next : 0)
    act({ kind: 'step', client, direction })
    announce(stageNames[next])
    if (next === 0 && direction < 0) focusTrace()
  }

  function cancel(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !wiring) return
    event.preventDefault()
    setWiring(false)
    wireAction.current?.focus()
    announce('Binding selection canceled.')
  }

  const routes: Route[] = [
    { from: 'desktop', to: 'listener', kind: 'desk' },
    { from: 'service', to: 'listener', kind: 'app' + (serviceStage === 0 ? ' configured' : ''), pulse: pulse === 1 ? pulse : undefined },
    { from: 'listener', to: 'ledger', kind: 'desk' },
  ]
  if (state.catalog === 'ledger_stage') {
    routes.push({ from: 'listener', to: 'ledger_stage', kind: serviceStage < 2 ? 'app configured' : 'staging', pulse: pulse > 1 ? pulse : undefined })
  } else {
    routes.push({ from: 'listener', to: 'ledger_stage', kind: 'idle configured' })
    routes.push({ from: 'listener', to: 'ledger', kind: serviceStage < 2 ? 'app configured' : 'app', pulse: pulse > 1 ? pulse : undefined })
  }

  const observation = [
    'Run a fresh trace against this client’s configured endpoint.',
    'The shared listener answered. The socket observation identifies neither the catalog nor the role.',
    `PostgreSQL opened ${target} and authenticated ${role}. Run the identity query to observe both values.`,
    desktop ? 'This row proves what DataGrip reached.' : target === 'ledger_stage'
      ? 'The row is valid. Its catalog does not meet the handoff contract.'
      : 'This row matches the required service database and role.',
  ][stage]

  return <div className="west-quay" onKeyDown={cancel}>
    <header className="wq-intro">
      <div><p className="wq-kicker">Connection investigation · W17</p><h3>Two clients. <em>One listener.</em></h3>
        <p>A teammate left a green connection. Can W17 move to the native baseline?</p></div>
      <div className="wq-contract"><span className="wq-kicker">Handoff contract</span><strong>Build W17. Query <code>ledger</code> as <code>ledger_app</code>.</strong>
        <span>Report container verification separately.</span></div>
    </header>
    <div className="wq-grid">
      <section className="wq-atlas" aria-label="Connection atlas">
        <header className="wq-head"><span className="wq-kicker">Connection atlas</span><span className="wq-chip">Fictional local simulation</span></header>
        <div className="wq-scene" data-wiring={wiring} role="group" aria-label="Clients, listener and catalogs">
          <Wires routes={routes}/>
          {(Object.keys(names) as Node[]).map(node => {
            const Icon = icons[node]
            const isCatalog = node === 'ledger' || node === 'ledger_stage'
            const subtitle = node === 'desktop' ? 'SQL recorded' : node === 'service' ? stageNames[serviceStage]
              : node === 'listener' ? '127.0.0.1:55432' : node === state.catalog ? 'Spring binding'
                : node === 'ledger' ? 'Required target' : 'Staging copy'
            return <button key={node} ref={el=>{catalogControls.current[node]=el}} type="button" className="wq-node" data-node={node} data-catalog={isCatalog}
              aria-pressed={node === selected} onClick={()=>chooseNode(node)}
              aria-label={(isCatalog && wiring ? 'Bind Spring datasource to ' : 'Inspect ') + names[node]} aria-describedby={id + '-' + node}>
              <Icon aria-hidden="true"/><span><strong>{names[node]}</strong><small id={id + '-' + node}>{subtitle}</small></span>
            </button>
          })}
        </div>
        <div className="wq-map-foot"><span className="wq-legend"><i/>Observed <i/>Configured</span>
          <button ref={wireAction} type="button" className="wq-rewire" aria-pressed={wiring}
            onClick={()=>{
              setWiring(!wiring)
              announce(wiring ? 'Binding selection canceled.' : 'Choose a database node. Press Escape to cancel.')
            }}><ArrowDownRight size={16} aria-hidden="true"/>{wiring ? 'Choose a catalog' : 'Rewire Spring datasource'}</button>
        </div>
      </section>
      <section className="wq-inspector" aria-labelledby={id + '-inspector'}>
        <header className="wq-head"><div><p className="wq-kicker">Signal inspector</p><h4 id={id + '-inspector'}>{names[selected]}</h4></div></header>
        {client ? <>
          <div className="wq-config"><code>{desktop ? 'DataGrip data source' : 'application-local.yml'}<br/>
            <b>jdbc:postgresql://<wbr/>127.0.0.1:55432/<wbr/>{target}</b><br/><span>user = {role}</span></code></div>
          <div className="wq-trace">
            <div className="wq-trace-label"><span>Query execution</span><output>{stage} / 3</output></div>
            <ol className="wq-steps" aria-label="Trace stages">{['Socket','Catalog & role','SQL row'].map((label,index)=>
              <li key={label} data-reached={stage > index} aria-current={stage === index + 1 ? 'step' : undefined}>{label}</li>)}</ol>
            <code className="wq-query">SELECT current_database(), current_user</code>
            <div className="wq-observation"><strong>{stageNames[stage]}</strong>
              {stage === 3 && <code data-mismatch={!desktop && target === 'ledger_stage'}>{target} / {role}</code>}
              <span>{observation}</span></div>
            <div className="wq-actions">
              <button type="button" className="wq-button" disabled={stage === 0} onClick={()=>step(-1)} aria-label="Previous trace step"><ArrowLeft size={16} aria-hidden="true"/></button>
              <button ref={advance} type="button" className="wq-button wq-primary" onClick={()=>step(1)}>{nextLabels[stage]}<ArrowRight size={16} aria-hidden="true"/></button>
            </div>
          </div>
        </> : <div className="wq-detail">{selected === 'listener'
          ? 'The same listener accepts both clients. The socket proves reachability. Catalog selection and role verification happen later.'
          : selected === 'ledger'
            ? 'W17’s required database. DataGrip’s analyst receipt is independent of Spring’s service role.'
            : 'A staging copy that can answer the same query. Success here proves that staging was reached.'}</div>}
      </section>
    </div>
    <section className="wq-evidence" aria-labelledby={id + '-evidence'}>
      <header className="wq-head"><div><p className="wq-kicker">Recorded runs</p><h4 id={id + '-evidence'}>Evidence bench</h4></div>
        <div className="wq-actions">
          <button type="button" className="wq-button" onClick={()=>{act({kind:'probe',probe:'build'});announce('W17 packaged. Three unit tests passed.')}}>Run clean package</button>
          <button type="button" className="wq-button" onClick={()=>{act({kind:'probe',probe:'runtime'});announce('Engine unavailable. Zero container cases ran.')}}>Probe container runtime</button>
        </div>
      </header>
      <ol className="wq-receipts">{state.receipts.map((receipt,index)=>{
        const { client, value, detail, tone } = describeReceipt(receipt, state.binding)
        const attached = state.attached.includes(receipt.id)
        return <li key={receipt.id} data-tone={tone}><small>{String(index + 1).padStart(2, '0')}</small><strong>{client}</strong>
          <code>{value}</code><small className="wq-receipt-meta">{detail}</small>
          <button type="button" className="wq-button" aria-label={(attached ? 'Detach ' : 'Attach ') + client + ' ' + value}
            aria-pressed={attached} onClick={()=>act({kind:'attach',id:receipt.id})}>{attached ? 'Attached ✓' : 'Attach'}</button></li>
      })}</ol>
    </section>
    <section className="wq-handoff" aria-labelledby={id + '-handoff'}>
      <header className="wq-head"><div><p className="wq-kicker">Revision W17</p><h4 id={id + '-handoff'}>The handoff</h4></div>
        <span className="wq-chip">{verdict.tone === 'ready' ? 'Native baseline ready' : verdict.tone === 'limit' ? 'Evidence gap' : 'Decision pending'}</span></header>
      <p>Attach the evidence you can defend. Then test the scope of your recommendation.</p>
      <div className="wq-actions" role="group" aria-label="Handoff recommendation">
        <button type="button" className="wq-button" aria-pressed={state.recommendation === 'native'} onClick={()=>act({kind:'recommend',scope:'native'})}>Proceed with native baseline</button>
        <button type="button" className="wq-button" aria-pressed={state.recommendation === 'all'} onClick={()=>act({kind:'recommend',scope:'all'})}>Include container integration</button>
      </div>
      <p className="wq-verdict" role="status" data-tone={verdict.tone}>{verdict.message}</p>
    </section>
    <span className="sr-only" role="status">{announcement}</span>
  </div>
}
