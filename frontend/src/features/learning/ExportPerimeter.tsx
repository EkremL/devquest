import { useState } from 'react'
import { Archive, ArrowDownToLine, Boxes, FileText, LockKeyhole, RadioTower, ShieldCheck, Unplug } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './export-perimeter.css'

type Mission = { report: ReportActivity }
const assets = [
  { name:'North job status', detail:'Private metadata', required:true, icon:FileText },
  { name:'North export file', detail:'Private task bytes', required:true, icon:ArrowDownToLine },
  { name:'South export file', detail:'Other workspace', required:false, icon:Archive },
  { name:'Public share link', detail:'Outside the job contract', required:false, icon:RadioTower },
] as const

export function ExportReach({ report }: Mission) {
  const [grants, setGrants] = useState([true, true, true, true])
  const [sawExposure, markExposure] = useState(false)
  const missing = assets.filter((asset, i) => asset.required && !grants[i])
  const exposure = assets.filter((asset, i) => !asset.required && grants[i])
  const revised = !missing.length && !exposure.length

  function toggle(index: number) {
    const next = grants.map((enabled, i) => i === index ? !enabled : enabled)
    setGrants(next)
    const checkedExposure = sawExposure || (!assets[index].required && !next[index])
    markExposure(checkedExposure)
    report(checkedExposure && assets.every((asset, i) => asset.required === next[i]))
  }

  return <div className="export-perimeter" data-export="reach">
    <header className="ep-heading"><p>Scheduled North exporter</p><h3>Remove the doors this job never needs.</h3>
      <p>The job reads its status and downloads its file. Each enabled grant connects this worker to a surface. Toggle the connection to change what it can reach.</p></header>
    <div className="ep-reach">
      <div className="ep-worker"><Boxes size={33} aria-hidden="true"/><strong>Worker</strong><code>export-north</code></div>
      <div className="ep-outlets" role="group" aria-label="Export grants">
        {assets.map(({ name, detail, required, icon: Icon }, index) => <div className="ep-outlet" key={name}
          data-outcome={grants[index] ? required ? 'expected' : 'exposed' : 'closed'}>
          <span className="ep-wire" aria-hidden="true"/>
          <button type="button" aria-pressed={grants[index]} onClick={() => toggle(index)}>
            <Icon size={23} aria-hidden="true"/><span><strong>{name}</strong><small>{detail}</small></span>
            <small>{grants[index] ? 'Reachable' : 'Closed'}</small>
          </button>
        </div>)}
      </div>
    </div>
    <p className="ep-feedback" role="status">{revised ? 'Minimum access confirmed. Both North operations work and the other routes are closed.'
      : <>{missing.length > 0 && <>The job has lost access to {missing.map(asset => asset.name).join(' and ')}. </>}
        {exposure.length > 0 && <>The worker can still reach {exposure.map(asset => asset.name).join(' and ')}.</>}</>}</p>
  </div>
}

type Layers = { scope: boolean; defaults: boolean; outage: boolean; storage: boolean }
const layers = [
  { key:'scope', label:'Compare stored tenant', effect:'Service compares current membership to the stored file.', icon:ShieldCheck },
  { key:'defaults', label:'Deny unmatched actions', effect:'A download rule gives no implicit publish permission.', icon:LockKeyhole },
  { key:'outage', label:'Close on lookup failure', effect:'No current permit means no storage call.', icon:Unplug },
  { key:'storage', label:'Scope storage independently', effect:'Storage uses an independent tenant constraint.', icon:Archive },
] as const
const probes = [
  { id:'north', label:'North download', icon:ArrowDownToLine },
  { id:'south', label:'South download', icon:FileText },
  { id:'publish', label:'Unmatched publish', icon:RadioTower },
  { id:'outage', label:'Membership timeout', icon:Unplug },
  { id:'storage', label:'Storage-only isolation check', icon:Archive },
] as const
type Probe = typeof probes[number]['id']
type Receipt = { stage: string; result: string; expected: boolean }

export function evaluateExport(probe: Probe, config: Layers): Receipt {
  switch (probe) {
    case 'north':
      return {stage:'Storage',result:'200 · North file opened',expected:true}
    case 'south':
      if (config.scope) return {stage:'Service',result:'403 · refused before storage opened',expected:true}
      return config.storage ? {stage:'Storage',result:'Refused late · service guard reached storage',expected:false}
        : {stage:'Service',result:'200 · South file opened',expected:false}
    case 'publish':
      return config.defaults ? {stage:'Action rule',result:'403 · unmatched action refused',expected:true}
        : {stage:'Fallback',result:'200 · share link issued',expected:false}
    case 'outage':
      return config.outage ? {stage:'Membership',result:'503 · file stream stayed closed',expected:true}
        : {stage:'Fallback',result:'200 · North stream opened with no current membership',expected:false}
    case 'storage':
      return config.storage ? {stage:'Storage',result:'Refused · cross-tenant read stayed closed',expected:true}
        : {stage:'Storage',result:'Opened · service-layer rule was outside this test',expected:false}
  }
}

const noLayers = { scope:false, defaults:false, outage:false, storage:false }

export function ExportRehearsal({ report }: Mission) {
  const [config, configure] = useState<Layers>(noLayers)
  const [receipts, collect] = useState<Partial<Record<Probe,Receipt>>>({})
  const [last, select] = useState<Probe>()
  const [observedFailure, observeFailure] = useState(false)
  const passed = probes.filter(probe => receipts[probe.id]?.expected).length

  function toggle(key: keyof Layers) {
    configure({...config,[key]:!config[key]})
    collect({})
    select(undefined)
    report()
  }

  function exercise(id: Probe) {
    const receipt = evaluateExport(id,config)
    const next = {...receipts,[id]:receipt}
    const comparison = observedFailure || !receipt.expected
    collect(next)
    select(id)
    observeFailure(comparison)
    report(comparison && probes.every(probe => next[probe.id]?.expected))
  }

  return <div className="export-perimeter" data-export="rehearsal">
    <header className="ep-heading"><p>Export release rehearsal</p><h3>Open North. Keep every other boundary closed.</h3>
      <p>These fixtures assume verified callers. The storage partition checks tenant scope and has no membership lookup of its own. Observe one unsafe result, change the boundaries, then collect all five receipts on the revised design.</p></header>
    <div className="ep-cutaway">
      <ul className="ep-switches" aria-label="Defense layers">
        {layers.map(({key,label,effect,icon:Icon}) => <li key={key}>
          <button type="button" aria-pressed={config[key]} onClick={() => toggle(key)}>
            <Icon size={22} aria-hidden="true"/><span><strong>{label}</strong><small>{effect}</small></span>
            <small>{config[key] ? 'On' : 'Off'}</small>
          </button>
        </li>)}
      </ul>
      <div className="ep-receipts" role="group" aria-label="Release probes">
        {probes.map(({id, label, icon:Icon}) => <button type="button" key={id} aria-pressed={last===id} onClick={() => exercise(id)}
          data-result={receipts[id] ? receipts[id].expected ? 'pass' : 'fail' : undefined}>
          <Icon size={19} aria-hidden="true"/><span><strong>{label}</strong><small>{receipts[id]?.result ?? 'Run probe'}</small></span>
        </button>)}
      </div>
    </div>
    <p className="ep-feedback" role="status">{last ? <>{receipts[last]?.stage}: {receipts[last]?.result}. </> : <>Collect fresh receipts after each configuration change. </>}
      <strong>{passed} of {probes.length} guarantees verified.</strong>{passed===probes.length && !observedFailure && ' Reproduce an unsafe outcome to complete the comparison.'}</p>
  </div>
}
