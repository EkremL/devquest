import { useState } from 'react'
import { Activity as Pulse, Database, FileCheck2, Network, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './defense-depth-lab.css'

type Activity = { report: ReportActivity }
const requests = [
  { id: 'accepted', label: 'Approved report write', stop: 5, detail: 'The approved owner and unique revision pass all four checks.' },
  { id: 'network', label: 'Origin link outside scope', stop: 1, detail: 'Network reachability stops the connection before application policy runs.' },
  { id: 'gateway', label: 'Request over size policy', stop: 2, detail: 'The gateway stops work that exceeds the ingress size policy.' },
  { id: 'owner', label: 'Workspace ownership denied', stop: 3, detail: 'The service rejects a write outside the verified identity’s workspace.' },
  { id: 'duplicate', label: 'Duplicate report revision', stop: 4, detail: 'The database uniqueness invariant rejects the duplicate after authorized requests compete.' },
] as const
const layers = [
  { id:'network', label:'Network', icon:Network },
  { id:'gateway', label:'Gateway', icon:Pulse },
  { id:'service', label:'Application', icon:ShieldCheck },
  { id:'database', label:'Database', icon:Database },
] as const

export function LayeredReportTrace({ report }: Activity) {
  const [fixture, setFixture] = useState<(typeof requests)[number]['id']>('accepted')
  const [step, setStep] = useState(0)
  const [observed, setObserved] = useState<string[]>([])
  const scenario = requests.find(item => item.id === fixture)!
  const end = Math.min(scenario.stop, layers.length)
  return <div className="mx-canvas browser-boundary-lab defense-lab" data-work="depth-trace">
    <LabHeading label="Report write path" title="Find the layer that owns each decision">
      Trace all five fixtures. Each stage shows whether the request reached it, passed, or stopped there.
    </LabHeading>
    <Switcher label="Report write fixture" options={requests} value={fixture} onChange={next => {
      setFixture(next)
      setStep(0)
      report()
    }}/>
    <TechnicalPath label="Layered report write" nodes={layers.map((layer, index) => {
      const rank = index + 1
      const stopped = step >= rank && scenario.stop === rank
      const passed = step >= rank && !stopped
      const skipped = rank > scenario.stop && step === end
      return { ...layer, value:stopped?'Stopped here':passed?'Passed':skipped?'Skipped':'Awaiting trace',
        tone:stopped?'rejected':passed?'trusted':'quiet', boundary:layer.id==='service' }
    })}/>
    <button type="button" className="primary-button" disabled={step===end} onClick={() => {
      const nextStep = step+1
      const next = nextStep===end ? [...new Set([...observed, fixture])] : observed
      setStep(nextStep)
      setObserved(next)
      report(next.length===requests.length)
    }}>Advance layer trace</button>
    {step===end&&<Feedback title={fixture==='accepted'?'Write committed in the model':'Write prevented in the model'} tone={fixture==='accepted'?'trusted':'pending'}>{scenario.detail}</Feedback>}
  </div>
}

const guardModes = [{id:'shared',label:'Both use cached ownership'},{id:'separate',label:'Independent current ownership check'}] as const
export function IndependentGuards({ report }: Activity) {
  const [mode, setMode] = useState<'shared'|'separate'>('shared')
  const [current, setCurrent] = useState(false)
  const [checked, setChecked] = useState(false)
  const [observed, setObserved] = useState<string[]>([])
  const allows = current || mode==='shared'
  function change() { setChecked(false); report() }
  return <div className="mx-canvas browser-boundary-lab defense-lab" data-work="depth-independent">
    <LabHeading label="Trust comparison" title="Two checks can still share one stale decision">
      The cached record says ownership is valid. Evaluate both designs after ownership changes, then verify the independent design while ownership is current.
    </LabHeading>
    <Switcher label="Service ownership input" options={guardModes} value={mode} onChange={next => { setMode(next); change() }}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={current} onChange={event => { setCurrent(event.target.checked); change() }}/>Authoritative ownership still valid</label></div>
    <div className="defense-compare" aria-label="Ownership trust sources">
      <div><strong>Gateway pre-check</strong><span>Cached ownership · permits</span></div>
      <div><strong>Service authorization</strong><span>{mode==='shared'?'Same cached ownership':current?'Current ownership · permits':'Current ownership · denies'}</span></div>
      <div><strong>Write disposition</strong><span>{!checked?'Awaiting review':allows?'Eligible to reach persistence':'Stopped by service'}</span></div>
    </div>
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...observed, mode+':'+current])]
      setObserved(next); setChecked(true)
      report(['shared:false','separate:false','separate:true'].every(item=>next.includes(item)))
    }}>Evaluate ownership controls</button>
    {checked&&<Feedback title={!allows?'Independent check stopped the write':current?'Current ownership verified':'Shared stale evidence missed the change'} tone={!allows||current?'trusted':'rejected'}>
      The fixture studies decision inputs. A uniqueness constraint would still protect its own invariant independently of this ownership decision.
    </Feedback>}
  </div>
}

const signals = [
  {id:'blocked',label:'Blocked write burst',evidence:'Ingress threshold active · no service writes observed',action:'observe'},
  {id:'incident',label:'Unexpected committed action',evidence:'Protected audit reports a committed action outside the expected account scope',action:'respond'},
  {id:'missing',label:'Missing audit interval',evidence:'Collector stopped acknowledging events · state changes unknown',action:'recover'},
] as const
const responses = [{id:'observe',label:'Review service signals'},{id:'respond',label:'Start incident response'},{id:'recover',label:'Restore evidence collection'}] as const
export function LayeredOperations({ report }: Activity) {
  const [fixture,setFixture]=useState<(typeof signals)[number]['id']>('blocked')
  const [observed,setObserved]=useState<string[]>([])
  const [result,setResult]=useState<boolean>()
  const signal=signals.find(item=>item.id===fixture)!
  return <div className="mx-canvas browser-boundary-lab defense-lab" data-work="depth-ops">
    <LabHeading label="Security operations" title="Decide what the evidence supports">
      Triage all three signals. Distinguish existing prevention, a suspected incident, and a gap in detection.
    </LabHeading>
    <Switcher label="Operational evidence" options={signals} value={fixture} onChange={next=>{setFixture(next);setResult(undefined);report()}}/>
    <p className="defense-evidence">{signal.evidence}</p>
    <div className="lifetime-actions">{responses.map(action=><button className="secondary-button" type="button" key={action.id} onClick={()=>{
      const correct=signal.action===action.id
      const next=correct?[...new Set([...observed,fixture])]:observed
      setObserved(next);setResult(correct);report(correct&&next.length===signals.length)
    }}>{action.label}</button>)}</div>
    {result!==undefined&&<Feedback title={result?'Triage recorded':'Reconsider the evidence'} tone={result?'trusted':'pending'}>
      {fixture==='incident'?'Preserve relevant evidence, contain the risk, and verify recovery with the accountable owner.':fixture==='missing'?'Repair and investigate the evidence gap. Silence does not establish that all writes were safe.':'Monitor service health and legitimate-user effects. A blocked burst alone does not establish a successful incident.'}
    </Feedback>}
  </div>
}

const components = [
  {id:'runtime',label:'Runtime parser',evidence:'Affected version confirmed · deployed processing path · supported fix',decision:'prioritize'},
  {id:'tool',label:'Build utility',evidence:'Advisory match · utility used in CI only · applicability review pending',decision:'assess'},
  {id:'resolved',label:'Updated dependency',evidence:'Fixed version deployed · runtime smoke checks still pending',decision:'verify'},
] as const
const plans=[{id:'prioritize',label:'Prioritize supported fix'},{id:'assess',label:'Assess scope and build impact'},{id:'verify',label:'Verify deployed fix'}] as const
export function DependencyReview({ report }: Activity) {
  const [selected,setSelected]=useState<(typeof components)[number]['id']>('runtime')
  const [seen,setSeen]=useState<string[]>([])
  const [result,setResult]=useState<boolean>()
  const item=components.find(component=>component.id===selected)!
  return <div className="mx-canvas browser-boundary-lab defense-lab" data-work="depth-dependencies">
    <LabHeading label="Dependency review" title="Turn an advisory into a verified remediation">
      Inspect version, deployment, and verification evidence. Assign the current next action to each finding.
    </LabHeading>
    <Switcher label="Reviewed component" options={components} value={selected} onChange={next=>{setSelected(next);setResult(undefined);report()}}/>
    <p className="defense-evidence">{item.evidence}</p>
    <div className="lifetime-actions">{plans.map(plan=><button type="button" className="secondary-button" key={plan.id} onClick={()=>{
      const correct=plan.id===item.decision
      const next=correct?[...new Set([...seen,selected])]:seen
      setSeen(next);setResult(correct);report(correct&&next.length===components.length)
    }}>{plan.label}</button>)}</div>
    {result!==undefined&&<Feedback title={result?'Review action recorded':'Match the action to current evidence'} tone={result?'trusted':'pending'}>
      {selected==='runtime'?'Confirm the fix, run targeted regressions and verify the installed runtime version.':selected==='tool'?'Assess CI credentials, inputs and artifacts. A component omitted from runtime can still affect the build.':'A version change needs verification. Confirm deployment and run the relevant checks before closing.'}
    </Feedback>}
  </div>
}

const releaseControls = [
  {id:'edge',label:'Constrain ingress and default new routes to deny',detail:'Gateway limits and a deny-by-default route policy'},
  {id:'authority',label:'Verify workspace ownership at the service',detail:'Data access bound to current authoritative scope'},
  {id:'storage',label:'Enforce unique revisions in the database',detail:'Storage integrity across concurrent writers'},
  {id:'operations',label:'Verify audit signals and assign response ownership',detail:'Detect and review outcomes using protected evidence'},
] as const
export function LayeredRelease({ report }: Activity) {
  const [selected,setSelected]=useState<(typeof releaseControls)[number]['id']>('edge')
  const [enabled,setEnabled]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const item=releaseControls.find(control=>control.id===selected)!
  const missing=releaseControls.find(control=>!enabled.includes(control.id))
  return <div className="mx-canvas browser-boundary-lab defense-lab" data-work="depth-final">
    <LabHeading label="Release gate" title="Turn findings into independent release checks">
      Inspect each review finding, apply its targeted control, then rerun the release review. The controls serve different responsibilities.
    </LabHeading>
    <Switcher label="Current release finding" options={releaseControls.map(({id}, index)=>({id,label:['Ingress','Ownership','Revision storage','Audit operations'][index]}))} value={selected} onChange={next=>{setSelected(next);setChecked(false);report()}}/>
    <p className="defense-evidence">{item.detail}</p>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={enabled.includes(item.id)} onClick={()=>{
        setEnabled([...enabled,item.id]);setChecked(false);report()
      }}>{item.label}</button>
      <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(!missing)}}>Run layered release review</button>
    </div>
    <TechnicalPath label="Release review disposition" nodes={releaseControls.map((control,index)=>({
      id:control.id,label:['Ingress','Ownership','Storage','Evidence'][index],value:enabled.includes(control.id)?'Covered':'Unresolved',
      icon:[Network,ShieldCheck,Database,FileCheck2][index],tone:enabled.includes(control.id)?'trusted':'pending',
    }))}/>
    {checked&&<Feedback title={missing?'Release evidence incomplete':'Layered release verified'} tone={missing?'pending':'trusted'}>
      {missing?missing.detail:'The fixture exercises independent ingress, domain, persistence and detection controls. Turn each claim into a test in the next module.'}
    </Feedback>}
  </div>
}
