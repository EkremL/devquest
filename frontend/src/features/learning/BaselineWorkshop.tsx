import { useState } from 'react'
import { Braces, Database, Fingerprint, Globe, Hammer } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './finale-workshops.css'

type Activity = { report: ReportActivity }
const layout = [
  ['Application entry point','src/main/java/com/example/ledger/LedgerApplication.java'],
  ['Safe application configuration','src/main/resources/application.properties'],
  ['Behavior tests','src/test/java/com/example/ledger/BaselineTest.java'],
] as const

export function BootstrapLayout({ report }: Activity) {
  const [choices, setChoices] = useState<Record<string,string>>({})
  const [managed, setManaged] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const ready = managed && layout.every(([label, path]) => choices[label] === path)
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-baseline-layout">
    <LabHeading label="Project assembly" title="Place the files Maven and Spring need to find">Build a small Report Ledger project. Put the entry point above its feature packages, put shared properties on the classpath and separate behavior tests from application code.</LabHeading>
    <div className="finale-grid">{layout.map(([label]) => <label key={label}>{label}<select value={choices[label] ?? ''} onChange={event => {
      setChoices({ ...choices, [label]:event.currentTarget.value }); setReviewed(false); report()
    }}><option value="">Choose source location</option>{layout.map(([,path]) => <option key={path}>{path}</option>)}</select></label>)}</div>
    <label><input type="checkbox" checked={managed} onChange={event => { setManaged(event.currentTarget.checked); setReviewed(false); report() }}/> Use the Spring Boot 4.1.0 parent</label>
    <button type="button" className="primary-button" onClick={() => { setReviewed(true); report(ready) }}>Inspect project layout</button>
    {reviewed && <Feedback title={ready ? 'Project layout verified' : 'Project layout has missing inputs'} tone={ready ? 'trusted' : 'pending'}>
      The root entry point establishes a component scan boundary. The parent manages compatible dependencies and credentials are supplied separately.
    </Feedback>}
  </div>
}

const stages = [
  { id:'dependencies', label:'Compile and resolve', icon:Hammer },
  { id:'context', label:'Create application context', icon:Braces },
  { id:'database', label:'Initialize persistence', icon:Database },
  { id:'listen', label:'Application ready', icon:Globe },
] as const
const startups = [
  { id:'web', label:'Web MVC starter missing', stop:0, message:'Compilation blocked at controller imports' },
  { id:'database', label:'Datasource points to the wrong port', stop:2, message:'Startup blocked by persistence initialization' },
  { id:'fixed', label:'Compatible dependencies and isolated database', stop:4, message:'Application startup verified in fixture' },
] as const

export function StartupTrace({ report }: Activity) {
  const [id, setId] = useState<(typeof startups)[number]['id']>('web')
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  const fixture = startups.find(item => item.id === id)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-baseline-startup">
    <LabHeading label="Startup trace" title="Locate the first stage that prevents readiness">Compare a compile failure, a context-start failure and a ready app. This fixture requires the datasource before declaring readiness.</LabHeading>
    <Switcher label="Startup fixture" options={startups} value={id} onChange={next => { setId(next); setIndex(0); setResult(''); report() }}/>
    <TechnicalPath label="Bootstrap stages" nodes={stages.map((stage,i) => ({
      ...stage, value:result && i === fixture.stop ? 'Failed' : i < index ? 'Reached' : result ? 'Skipped' : 'Waiting',
      tone:result && i === fixture.stop ? 'rejected' : i < index ? 'trusted' : 'quiet',
    }))}/>
    <button type="button" className="primary-button" disabled={!!result} onClick={() => {
      const end = index >= fixture.stop || index === stages.length - 1
      if (index < fixture.stop) setIndex(index + 1)
      const next = end ? [...new Set([...seen,id])] : seen
      if (end) { setResult(fixture.message); setSeen(next) }
      report(next.length === startups.length)
    }}>Advance startup</button>
    {result && <Feedback title={result} tone={id === 'fixed' ? 'trusted' : 'pending'}>Locate the first unresolved prerequisite before interpreting symptoms from later stages.</Feedback>}
  </div>
}

export function ProbeBehavior({ report }: Activity) {
  const [publicHealth, setPublicHealth] = useState(false)
  const [database, setDatabase] = useState(true)
  const [result, setResult] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-baseline-probes">
    <LabHeading label="Probe routing panel" title="Trace a custom liveness route and a separate database query">This teaching service uses HTTP Basic for protected routes and a custom liveness controller. Compare an anonymous request with a dedicated database fixture query.</LabHeading>
    <label><input type="checkbox" checked={publicHealth} onChange={event => { setPublicHealth(event.currentTarget.checked); setResult(''); report() }}/> Permit anonymous GET /live explicitly</label>
    <label><input type="checkbox" checked={database} onChange={event => { setDatabase(event.currentTarget.checked); setResult(''); report() }}/> PostgreSQL query available</label>
    <TechnicalPath label="Probe boundaries" nodes={[
      { id:'request', label:'GET /live', icon:Globe, value:'Anonymous request', tone:'identity' },
      { id:'security', label:'Security filter chain', icon:Fingerprint, value:publicHealth ? 'Explicit public route' : 'Requires authentication', tone:publicHealth ? 'trusted' : 'pending' },
      { id:'query', label:'Separate SQL probe', icon:Database, value:database ? 'Queryable test database' : 'Unavailable', tone:database ? 'trusted' : 'rejected' },
    ]}/>
    <div className="mx-switcher"><button type="button" onClick={() => observe(publicHealth ? '200 · liveness response' : '401 · authentication required')}>Send anonymous liveness request</button>
      <button type="button" onClick={() => observe(database ? 'SQL · query succeeded' : 'SQL · query unavailable')}>Run database fixture query</button></div>
    {result && <Feedback title={result} tone={result.startsWith('200') || result.endsWith('succeeded') ? 'trusted' : 'pending'}>Liveness checks the running process. Database verification separately supplies evidence about the configured role and datasource.</Feedback>}
  </div>

  function observe(outcome: string) {
    const next = [...new Set([...seen,outcome])]
    setResult(outcome); setSeen(next); report(next.length === 4)
  }
}

const checks = [
  { id:'context', label:'Context loads', output:'Spring assembled the configured beans.' },
  { id:'live', label:'Anonymous liveness returns 200', output:'The anonymous route follows the intended policy.' },
  { id:'db', label:'Authenticated PostgreSQL query', output:'A real query reached the dedicated database.' },
] as const
export function FirstTestBench({ report }: Activity) {
  const [id, setId] = useState<(typeof checks)[number]['id']>('context')
  const [repair, setRepair] = useState(false)
  const [result, setResult] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  const row = checks.find(check => check.id === id)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-baseline-tests">
    <LabHeading label="First test workbench" title="Distinguish a passing context from a passing endpoint">Start with a context that loads but protects the liveness route. Reproduce the failed HTTP assertion, apply the explicit rule and run it again. The database is outside this MVC fixture.</LabHeading>
    <Switcher label="Test case" options={checks} value={id} onChange={next => { setId(next); setResult(''); report() }}/>
    <label><input type="checkbox" checked={repair} onChange={event => { setRepair(event.currentTarget.checked); setResult(''); report() }}/> Configure GET /live as public</label>
    <button type="button" className="primary-button" onClick={() => {
      const outcome = id === 'context' ? 'Context check passed' : id === 'db' ? 'Dedicated database check not run' : repair ? 'HTTP check passed' : 'HTTP check failed · expected 200, got 401'
      const next = [...new Set([...seen,outcome])]
      setResult(outcome); setSeen(next); report(next.length === 4)
    }}>Run selected test fixture</button>
    {result && <Feedback title={result} tone={result.endsWith('passed') ? 'trusted' : 'pending'}>{
      id === 'db' ? 'Run a separately configured PostgreSQL integration test for this evidence.'
        : id === 'live' && !repair ? 'Authentication is still required. Add the explicit GET rule, then execute the HTTP test again.' : row.output
    }</Feedback>}
  </div>
}
const candidates = [
  { id:'partial', label:'Compilation only', note:'A jar was compiled. No startup, request or authenticated database evidence was collected.', decision:'Collect startup and boundary evidence' },
  { id:'wrong', label:'Startup and SQL recorded for the wrong database', note:'Startup passed. SQL ran against a different database and the liveness check is absent.', decision:'Verify the intended connection and liveness' },
  { id:'ready', label:'Reproducible project baseline', note:'The versions, startup, dedicated SQL query, liveness and denied-route check match r1.', decision:'Record the baseline and begin authentication study' },
] as const
export function BaselineReview({ report }: Activity) {
  const [id, setId] = useState<(typeof candidates)[number]['id']>('partial')
  const [decision, setDecision] = useState('')
  const [result, setResult] = useState<boolean>()
  const [reviewed, setReviewed] = useState<string[]>([])
  const candidate = candidates.find(item => item.id === id)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-baseline-final">
    <LabHeading label="Baseline review" title="Establish a starting point for Module 1">Read the evidence from each candidate. Record the exact Java, Maven, Boot, managed Security and PostgreSQL versions once the required checks refer to the intended environment.</LabHeading>
    <Switcher label="Baseline candidate" options={candidates} value={id} onChange={next => { setId(next); setDecision(''); setResult(undefined); report() }}/>
    <pre className="finale-code">{candidate.note}</pre>
    <div className="finale-grid">
      <label>Next action <select value={decision} onChange={event => { setDecision(event.currentTarget.value); setResult(undefined); report() }}>
        <option value="">Choose evidence-based action</option>{candidates.map(row => <option key={row.id}>{row.decision}</option>)}
      </select></label>
    </div>
    <button type="button" className="primary-button" onClick={() => {
      const correct = candidate.decision === decision
      const next = correct ? [...new Set([...reviewed,id])] : reviewed
      setResult(correct); setReviewed(next); report(correct && next.length === candidates.length)
    }}>Evaluate baseline</button>
    {result !== undefined && <Feedback title={result ? id === 'ready' ? 'Baseline ready for Module 1' : 'Required evidence identified' : 'Baseline evidence does not support that action'} tone={result ? 'trusted' : 'pending'}>
      {candidate.decision}. The baseline demonstrates its startup and selected boundaries. Module 1 begins the authentication and authorization vocabulary.
    </Feedback>}
  </div>
}
