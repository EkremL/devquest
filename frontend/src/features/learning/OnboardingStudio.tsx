import { useState, type ReactNode } from 'react'
import { ArrowRight, Cable, CircleDot, Database, FileCode2, Layers3, Pin, PlugZap, Search, Terminal } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './onboarding-studio.css'

type Mission = { report: ReportActivity }
type Client = 'DataGrip' | 'Spring Boot'
type Profile = { port: string; database: string; role: string }
const desktop: Profile = { port: '55432', database: 'ledger', role: 'analyst' }
const initialService: Profile = { port: '5432', database: 'ledger', role: 'ledger_app' }

export function probe(profile: Profile) {
  if (profile.port !== '55432') return { stage: 1, result: 'Connection refused', detail: 'No listener answered on port ' + profile.port + '. The database and role were never checked.' }
  if (!['ledger', 'ledger_stage'].includes(profile.database)) return { stage: 2, result: 'Database unavailable', detail: 'The listener answered. This cluster has no database named ' + profile.database + '.' }
  if (!['analyst', 'ledger_app'].includes(profile.role)) return { stage: 2, result: 'Role rejected', detail: 'The server answered. The selected role has no valid login in this fixture.' }
  return { stage: 3, result: 'Query returned', detail: profile.database + ' / ' + profile.role }
}

function Bench({ name, title, children, note }: { name: string; title: string; children: ReactNode; note: string }) {
  return <div className="mx-canvas dq-bench" data-bench={name}><header className="dq-head"><span>{note}</span><h3>{title}</h3></header>{children}</div>
}
function Notice({ children }: { children: ReactNode }) {
  return <p className="dq-notice" role="status"><CircleDot size={16} aria-hidden="true"/><span>{children}</span></p>
}
function Run({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button className="dq-run" type="button" onClick={onClick}>{children}<ArrowRight size={16} aria-hidden="true"/></button>
}

export function ClientPaths({ report }: Mission) {
  const [active, setActive] = useState<Client>('Spring Boot')
  const [profile, setProfile] = useState(initialService)
  const [observed, setObserved] = useState<Profile | null>(initialService)
  const [pinned, setPinned] = useState<Partial<Record<Client, Profile>>>({})
  const [control, setControl] = useState(false)
  const current = active === 'DataGrip' ? desktop : profile
  const evidence = active === 'DataGrip' ? desktop : observed
  const serviceResult = observed && probe(observed)
  const refused = pinned['Spring Boot']
  const proof = pinned.DataGrip && refused && probe(refused).stage === 1 &&
    refused.database === profile.database && refused.role === profile.role
  const ready = serviceResult?.stage === 3 && observed?.database === 'ledger' && observed.role === 'ledger_app'
  function update(key: keyof Profile, value: string) {
    setProfile({ ...profile, [key]: value })
    setObserved(null)
    setControl(false)
    report()
  }
  return <Bench name="paths" note="Connection investigation · local fixture" title="Where do the two paths diverge?">
    <p className="dq-lead">Both clients name the same machine. Inspect each recorded path and pin the evidence before changing the service binding.</p>
    <div className="dq-map" aria-label="Recorded client connection paths">
      <div className="dq-map-legend"><span>Client</span><span>Loopback listener</span><span>SQL observation</span></div>
      {(['DataGrip', 'Spring Boot'] as const).map(client => {
        const read = client === 'DataGrip' ? desktop : observed
        const result = read && probe(read)
        return <button type="button" className="dq-lane" key={client} aria-label={'Inspect ' + client} aria-pressed={active === client}
          data-state={!result ? 'pending' : result.stage === 3 ? 'pass' : 'stop'} onClick={() => { setActive(client); report() }}>
          <span className="dq-source">{client === 'DataGrip' ? <Database/> : <PlugZap/>}{client}</span>
          <span className="dq-hop"><i/><code>{read ? ':' + read.port : 'unprobed'}</code><i/></span>
          <span className="dq-signal">{result?.result ?? 'Awaiting probe'}</span>
        </button>
      })}
    </div>
    <div className="dq-panes"><section><h4>{active} profile</h4><code className="dq-literal">127.0.0.1 · {active === 'DataGrip' ? 'data source' : 'application-local'}</code>
      {active === 'DataGrip' ? <dl><dt>Port / database</dt><dd>55432 / ledger</dd><dt>Database role</dt><dd>analyst</dd></dl> :
        <div className="dq-fields">{(['port', 'database', 'role'] as const).map((key, i) =>
          <label key={key}>Service {key}<select value={current[key]} onChange={e => update(key, e.target.value)}>
            {[['5432','55432'],['ledger','ledger_stage','ledger_archive'],['ledger_app','retired_app']][i].map(value => <option key={value}>{value}</option>)}
          </select></label>)}</div>}
      {active === 'Spring Boot' && <Run onClick={() => { setObserved({...profile}); setControl(false); report() }}>Probe service</Run>}
    </section><section><h4>Last observation</h4><output className="dq-readout">{evidence ? probe(evidence).detail : 'The binding changed. Probe the service to observe its new path.'}</output>
      <button type="button" className="dq-tool" disabled={!evidence} onClick={() => {
        if (evidence) { setPinned({...pinned,[active]:{...evidence}}); setControl(false); report() }
      }}><Pin size={15}/>Pin {active} observation</button>
    </section></div>
    <div className="dq-receipts">{(['DataGrip','Spring Boot'] as const).map(client => <span key={client}><Pin size={13}/>{client} · {pinned[client] ? probe(pinned[client]).result + ' at :' + pinned[client].port : 'unpaired'}</span>)}</div>
    <button className="dq-tool" type="button" disabled={!proof || !ready} onClick={() => { setControl(true); report(true) }}>Retest the pinned service binding</button>
    <Notice>{control && pinned['Spring Boot'] ? 'Control reproduced: ' + probe(pinned['Spring Boot']).detail + ' The repaired service independently returned ledger / ledger_app.' :
      ready ? 'The service reached its intended database as its own role. Compare it with the pinned refused binding to isolate the port change.' :
      'Pin the successful desktop query and the refused service path. Establish the intended service database and role, then reproduce the original refusal.'}</Notice>
  </Bench>
}

const processes = ['Terminal','Maven launcher','IDE module'] as const
type Process = typeof processes[number]
export function CompilerBinding({ report }: Mission) {
  const [selected, select] = useState<Process>('Terminal')
  const [inspected, inspect] = useState<Process[]>([])
  const [uses25, bind] = useState(false)
  const [module25, setModule] = useState(true)
  const [failed, sawFailure] = useState(false)
  const [result, setResult] = useState('Which process supplies the compiler for this Maven invocation? Inspect its binding, then reproduce the failure.')
  const jdk = selected === 'Terminal' ? 25 : selected === 'Maven launcher' ? (uses25 ? 25 : 21) : module25 ? 25 : 21
  return <Bench name="compiler" note="Process inspector" title="One machine. Three Java selections.">
    <p className="dq-lead">The shell reports Java 25. Maven stops at release 25. This fixture uses the launcher JDK’s compiler, with no separate compiler toolchain.</p>
    <div className="dq-stack">{processes.map((p,i) => <button key={p} aria-pressed={p === selected} onClick={() => { select(p); inspect([...new Set([...inspected,p])]); report() }}>
      <span>{['PATH','LAUNCHER','MODULE'][i]}</span>{p}<ArrowRight size={15}/></button>)}</div>
    <div className="dq-inspection"><Terminal aria-hidden="true"/><div><code>{selected === 'Terminal' ? 'java -version' : selected === 'Maven launcher' ? 'mvn -version' : 'Project Structure / Module SDK'}</code>
      <strong>{selected === 'Maven launcher' ? 'Maven 3.9.16 · ' : ''}JDK {jdk}</strong></div>
      {selected !== 'Terminal' && <button className="dq-tool" onClick={() => {
        if(selected === 'Maven launcher') bind(!uses25); else setModule(!module25)
        setResult('Binding changed. Compile again to obtain fresh evidence.'); report()
      }}>Bind {selected} to JDK {jdk === 21 ? 25 : 21}</button>}</div>
    <Run onClick={() => {
      if (!uses25) { sawFailure(true); setResult('Maven compiler (JDK 21) → release 25 unsupported. The terminal result still stands.'); report(); return }
      const done = failed && inspected.includes('Maven launcher') && inspected.includes('Terminal')
      setResult(done ? 'Compile passed on JDK 25. Comparing both process records isolates the launcher binding.' : 'Compile passed. Reproduce the failing Maven binding and inspect both terminal and launcher records to explain the change.')
      report(done)
    }}>Compile release 25</Run><Notice>{result}</Notice>
  </Bench>
}

const layers = [
  ['Web authorization', 'spring-boot-starter-security', 'managed'], ['Entity repository', 'spring-boot-starter-data-jpa', 'managed'],
  ['JDBC transport', 'postgresql', 'runtime'], ['Input constraints', 'spring-boot-starter-validation', 'compile'],
  ['Generated accessors', 'lombok', 'processor'], ['JUnit and Spring tests', 'spring-boot-starter-test', 'test'],
] as const

export function ManagedGraph({ report }: Mission) {
  const [selected, select] = useState(0)
  const [override, setOverride] = useState(true)
  const [validation, setValidation] = useState(false)
  const [audit, setAudit] = useState('')
  const [found, setFound] = useState<number[]>([])
  const [purpose,artifact,scope] = layers[selected]
  const lines = layers.map(([,name],i) => i === 0 ? (override ? 'explicit override' : 'managed') : i === 3 && !validation ? 'missing' : name === 'lombok' ? 'API + processor' : layers[i][2])
  function change() {
    if(selected===0) setOverride(!override)
    if(selected===3) setValidation(!validation)
    setAudit('Graph changed. Resolve the candidate again.'); report()
  }
  return <Bench name="graph" note="Maven · dependency provenance" title="Which edge explains the build?">
    <p className="dq-lead">The Boot 4.1.0 parent is present. The compile classpath lacks Jakarta Validation, and the effective Security graph differs from the supported baseline.</p>
    <div className="dq-deps"><div className="dq-root"><Layers3 size={23}/><strong>Boot 4.1.0</strong><small>managed baseline</small></div>
      <div className="dq-branches">{layers.map(([name],i)=><button key={name} aria-pressed={i===selected} onClick={()=>{
        select(i);setFound([...new Set([...found,i])]);report()
      }}><span>{name}</span><code>{lines[i]}</code></button>)}</div></div>
    <section className="dq-strip"><h4>{purpose}</h4><code>{artifact}</code><p>{[
      override ? 'A local spring-security.version property replaces the parent’s version selection.' : 'The effective Security version now comes from the Boot parent.',
      'Repositories use JPA support. A separate runtime driver supplies PostgreSQL transport.',
      'This fixture can compile against JDBC interfaces before it ever loads the PostgreSQL driver.',
      'Boot management supplies a version only after the validation starter is declared.',
      'Accessors are generated during compilation. Resolving the annotation type alone cannot generate them.',
      'Test scope makes JUnit available to test compilation and execution.'
    ][selected]}</p>
    {(selected===0 || selected===3) ? <button className="dq-tool" onClick={change}>{selected===0 ? override?'Remove local version override':'Restore local override' : validation?'Remove validation starter':'Declare validation starter'}</button> : <small>Declared role · {scope}</small>}</section>
    <Run onClick={()=>{
      const done=!override && validation && found.includes(0) && found.includes(3)
      setAudit(override || !validation ? [override?'Security still follows the local override.':'Security follows the parent.', validation?'Validation resolves.':'Validation types are absent.'].join(' ') : done?'Resolution verified: validation is on the compile path and Security follows Boot management. Runtime behavior still needs a test.':'Inspect the origins of both repaired edges to verify their provenance.')
      report(done)
    }}>Resolve candidate graph</Run>{audit && <Notice>{audit}</Notice>}
  </Bench>
}

export function AccessorTrace({ report }: Mission) {
  const [enabled, configure] = useState(false)
  const [observations, setObservations] = useState({ maven:false, ide:false })
  const [failed, sawFailure] = useState(false)
  const [result, setResult] = useState('Collect a clean build from each path before changing the Java source.')
  function build(ide: boolean) {
    const next = {...observations,[ide?'ide':'maven']:true}
    setObservations(next)
    if(ide && !enabled) sawFailure(true)
    const done=ide && enabled && next.maven && failed
    setResult(!ide?'Maven compiled Note.getTitle() with its declared Lombok processor.':
      enabled ? done?'IDE compile passed. The same source now produces the same accessor on both paths.':'IDE compile passed. Capture the missing-accessor failure and compare it with a clean Maven build.':
      'IDE compile failed at note.getTitle(): cannot find symbol. The annotation type itself resolved.')
    report(done)
  }
  return <Bench name="accessor" note="Build differential" title="Why does only the editor mark this call red?">
    <p className="dq-lead">This IDE builds with its own compiler. Both builders read the same source revision. Compare their outputs before modifying a shared dependency.</p>
    <div className="dq-source-code"><FileCode2/><code>@Getter class Note {'{'} private String title; {'}'}<br/><b>note.getTitle()</b></code></div>
    <div className="dq-panes">{['Maven','IDE'].map((name,i)=><section key={name}><h4>{name} build path</h4><p>{i ? 'Annotation processing · '+(enabled?'enabled':'disabled') : 'Compiler processor path · lombok'}</p>
      <button className="dq-tool" onClick={()=>build(Boolean(i))}>Clean {name} build</button>
      {i===1 && <button className="dq-tool" onClick={()=>{configure(!enabled);setObservations({...observations,ide:false});setResult('IDE setting changed. Its previous output is stale.');report()}}>{enabled?'Disable':'Enable'} IDE processing</button>}
      <small>{(i ? observations.ide : observations.maven) ? (i&&!enabled?'Build failed':'Build passed') : 'No current build'}</small></section>)}</div>
    <Notice>{result}</Notice>
  </Bench>
}

type Receipt = 'build' | 'sql' | 'containers'
const probes: Record<Receipt,string> = {build:'Run clean package',sql:'Query as the service',containers:'Check container runtime'}
export function Handoff({ report }: Mission) {
  const [target, setTarget] = useState('ledger_stage')
  const [receipts, setReceipts] = useState<Partial<Record<Receipt,string>>>({})
  const [wrongTarget, sawWrong] = useState(false)
  const [citation, cite] = useState<Receipt | null>(null)
  const [decision, decide] = useState('')
  const [note,setNote] = useState('Establish the core build and intended database. File a bounded recommendation with the evidence that limits it.')
  function collect(type:Receipt) {
    const fact=type==='build'?'Revision W17 · package passed, 3 unit tests ran':type==='containers'?'Engine unavailable · container suite did not run':'Query returned '+target+' / ledger_app'
    if(type==='sql' && target==='ledger_stage') sawWrong(true)
    setReceipts({...receipts,[type]:fact});setNote(fact);report()
  }
  return <Bench name="handoff" note="Independent case · West Quay / W17" title="Can the next engineer begin the baseline?">
    <p className="dq-lead">A teammate left a green connection badge. The handoff requires a reproducible package and service-role SQL against <code>ledger</code>. Container integration belongs to a later gate.</p>
    <div className="dq-ticket"><span><Cable/>Service target</span><label>Database binding<select value={target} onChange={e=>{setTarget(e.target.value);setReceipts({...receipts,sql:undefined});cite(null);setNote('The SQL receipt is now stale. Query the new target.');report()}}>
      <option>ledger_stage</option><option>ledger</option></select></label><code>127.0.0.1:55432</code></div>
    <div className="dq-evidence">{(Object.keys(probes) as Receipt[]).map(type=><section key={type}><button className="dq-tool" onClick={()=>collect(type)}><Search size={15}/>{probes[type]}</button>
      <p>{receipts[type]??'No observation recorded'}</p>{receipts[type] && <button className="dq-cite" aria-pressed={citation===type} onClick={()=>{cite(type);setNote('Receipt attached. Choose the scope of the handoff.');report()}}><Pin size={13}/>Cite {type} receipt</button>}</section>)}</div>
    <label className="dq-verdict">Handoff recommendation<select value={decision} onChange={e=>{decide(e.target.value);setNote('Recommendation edited. Re-evaluate it against the recorded receipts.');report()}}>
      <option value="">Choose a decision</option><option value="hold">Hold all baseline work</option><option value="core">Proceed with native baseline only</option><option value="all">Approve core and container integration</option></select></label>
    <Run onClick={()=>{
      const problem=!receipts.build?'The build has no recorded execution.':!receipts.sql?'The effective service binding has no current SQL receipt.':target!=='ledger'?'SQL succeeded in staging. It did not exercise the required ledger database.':!wrongTarget?'Reconstruct what the original green connection reached, then confirm the corrected target.':!receipts.containers?'The container runtime has not been probed.':decision!=='core'?'The native build and target SQL passed. Container execution is still unsupported.':citation!=='containers'?'Attach the receipt that limits the integration claim.':''
      setNote(problem||'Handoff accepted. Revision W17 can begin native baseline work. The container suite remains unexecuted, with its missing prerequisite recorded.');report(!problem)
    }}>File evidence-backed handoff</Run><Notice>{note}</Notice>
  </Bench>
}

