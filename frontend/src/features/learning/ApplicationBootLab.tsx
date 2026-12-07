
import { useState, type ReactNode } from 'react'
import { Activity, ArrowRight, Braces, Code2, Database, FileCode2, FlaskConical, Gauge, RadioTower } from 'lucide-react'
import { bootFixture, bootTrace, queryFor, responseFor, type Request, type StartupConfig, type TraceEvent } from './bootLabModel'
import type { ReportActivity } from './missionIds'
import './application-boot-lab.css'

type Mission = { report:ReportActivity }

function Instrument({ id,label,title,children }: {id:string;label:string;title:string;children:ReactNode}) {
  return <div className="boot-lab" data-boot={id}><header className="bl-title"><span>{label}</span><h3>{title}</h3></header>{children}</div>
}

function Result({children}: {children:ReactNode}) {
  return <p className="bl-result" role="status"><Activity size={17} aria-hidden="true"/>{children}</p>
}

export function BuildBay({report}:Mission) {
  const [file, select] = useState(0)
  const [entryRoot, moveEntry] = useState(false)
  const [managed, setManaged] = useState(false)
  const [result, message] = useState('Inspect the entry point and POM. The fixture needs a managed graph and a scan root that contains the controller.')
  const files = [
    ['pom.xml', 'Maven build', managed?'parent: spring-boot-starter-parent:4.1.0\n# security versions inherited':'parent: spring-boot-starter-parent:4.1.0\nspring-security.version=6.5.x'],
    ['LedgerApplication.java', 'Application entry point', `package ${entryRoot?'example.ledger':'example.launcher'};\n@SpringBootApplication\nclass LedgerApplication { /* main calls SpringApplication.run */ }`],
    ['LiveController.java','HTTP behavior','package example.ledger.web;\n@RestController\nclass LiveController { /* GET /live */ }'],
    ['application-local.yml','Local configuration','spring.datasource.url:\n  jdbc:postgresql://127.0.0.1:55432/ledger'],
    ['BaselineLiveTest.java','Test sources','src/test/java/example/ledger/\n# WebMvcTest fixture for HTTP behavior'],
  ]
  return <Instrument id="assembly" label="Source bench · fictional checkout" title="What can this entry point actually see?">
    <p className="bl-lead">Follow the build descriptor and source placement to the first boundary they own.</p>
    <div className="bl-blueprint">
      <div className="bl-files" role="group" aria-label="Project sources">
        {files.map(([name,kind],i)=><button key={name} type="button" aria-pressed={i===file} onClick={()=>select(i)}><FileCode2 size={16} aria-hidden="true"/><span>{name}<small>{kind}</small></span></button>)}
      </div>
      <div className="bl-source">
        <code>{files[file][2]}</code>
        {file===0&&<button type="button" onClick={()=>{setManaged(!managed);message('Dependency selection changed. Inspect the next build observation.');report()}}>{managed?'Restore incompatible override':'Use Boot-managed Security'}</button>}
        {file===1&&<button type="button" onClick={()=>{moveEntry(!entryRoot);message('The discovery root moved. Compare it with the controller package.');report()}}>{entryRoot?'Move entry point outside the project root':'Move entry point to example.ledger'}</button>}
      </div>
    </div>
    <button className="bl-primary" type="button" onClick={()=>{
      const events=bootTrace({...bootFixture,managed,scan:entryRoot})
      const live=responseFor({...bootFixture,managed,scan:entryRoot},'live')
      const valid=managed&&entryRoot
      message(!managed?events[0].detail:live==='404 · no mapped handler'?'Compile passed, but the scan root misses the liveness controller.':'The managed graph resolves, and the startup model finds the liveness handler.')
      report(valid)
    }}>Trace package and discovery <ArrowRight size={16}/></button>
    <Result>{result}</Result>
  </Instrument>
}

function Trace({events,position,onSelect}:{events:TraceEvent[];position:number;onSelect:(i:number)=>void}) {
  const max=events.reduce((sum,e)=>sum+e.ms,0)
  let offset=0
  return <ol className="bl-tracks" aria-label="Execution events">
    {events.map((e,index)=>{
      const start=offset
      offset+=e.ms
      return <li key={e.name} data-lane={e.lane} data-blocked={index<=position&&e.status==='blocked'}>
        <button type="button" aria-pressed={index===position} disabled={index>position}
          onClick={()=>onSelect(index)}>
          <span>{e.lane}</span><strong>{index<=position?e.name:'Not reached'}</strong>
          <span className="bl-range" aria-hidden="true"><svg viewBox="0 0 100 8" preserveAspectRatio="none"><rect x={start/max*100} y="1" width={Math.max(1,e.ms/max*100)} height="6" rx="1"/></svg></span>
          <small>{index<=position?`${start}–${offset} ms · ${e.status}`:'Awaiting trace'}</small>
        </button>
      </li>
    })}
  </ol>
}

export function StartupTheater({report}:Mission){
  const [config,configure]=useState<StartupConfig>({...bootFixture,eagerDatabase:true,databaseOnline:false})
  const [observed, advance]=useState(-1)
  const [selected,select]=useState<number|null>(null)
  const [blocked,sawBlock]=useState(false)
  const events=bootTrace(config)
  const active=events[selected??observed]
  function change(){
    configure({...config,databaseOnline:!config.databaseOnline})
    advance(-1);select(null);report()
  }
  return <Instrument id="startup" label="Boot trace · schematic elapsed time" title="Find the first stage that cannot finish">
    <p className="bl-lead">This fixture requires SQL during startup. Its timing bars model one declared launch sequence.</p>
    <div className="bl-toolbar">
      <button type="button" aria-pressed={config.databaseOnline} onClick={change}>{config.databaseOnline?'Disconnect fixture database':'Restore fixture database'}</button>
      <button className="bl-primary" type="button" onClick={()=>{
        const next=observed===events.length-1?-1:observed+1
        advance(next);select(null)
        if(events[next]?.status==='blocked')sawBlock(true)
        report(blocked&&events[next]?.name==='Listen')
      }}>{observed===events.length-1?'Replay execution trace':'Advance execution trace'} <ArrowRight size={16}/></button>
    </div>
    <Trace events={events} position={observed} onSelect={index=>select(index)}/>
    <div className="bl-frame">{active?<><strong>{active.name} · {active.status}</strong><code>{active.artifact}</code><p>{active.detail}</p></>:<p>The next launch starts from dependency resolution.</p>}</div>
    <Result>{observed===events.length-1&&events[observed].status==='blocked'?'Startup stopped at its database validator. There is no HTTP listener in this trace.':
      observed===events.length-1&&blocked?'The new trace reached the HTTP listener after the prerequisite was restored.':
      'Changing a prerequisite starts a fresh trace. Inspect reached events before making a readiness claim.'}</Result>
  </Instrument>
}

export function ProbeStation({report}:Mission){
  const [online,setOnline]=useState(false)
  const [live,setLive]=useState('')
  const [query,setQuery]=useState('')
  const [seenDown,recordDown]=useState(false)
  const config={...bootFixture,databaseOnline:online}
  return <Instrument id="probes" label="Lazy database use · independent probes" title="A process can be alive during a database outage">
    <p className="bl-lead">This profile starts without opening SQL. Send each probe to the component that owns its answer.</p>
    <div className="bl-probes">
      <div><RadioTower aria-hidden="true"/><h4>HTTP response</h4><code>{live||'No current request'}</code><button type="button" onClick={()=>{
        const result=responseFor(config,'live');setLive(result);if(!online&&query.startsWith('SQL unavailable'))recordDown(true)
        report(seenDown&&online&&query.startsWith('SQL returned'))
      }}>Send anonymous GET /live</button></div>
      <div><Database aria-hidden="true"/><h4>SQL response</h4><code>{query||'No current query'}</code><button type="button" onClick={()=>{
        const result=queryFor(config);setQuery(result);if(!online&&live==='200 · alive')recordDown(true)
        report(seenDown&&online&&live==='200 · alive')
      }}>Query database and role</button></div>
    </div>
    <button type="button" aria-pressed={online} onClick={()=>{setOnline(!online);setLive('');setQuery('');report()}}>{online?'Simulate database outage':'Restore database service'}</button>
    <Result>{seenDown&&online&&live&&query?'Comparison complete. HTTP and SQL each have a current observation.':
      seenDown?'You reproduced a live process with unavailable SQL. Restore the dependency, then repeat both probes.':
      'Show the liveness response and SQL result while the server is unavailable.'}</Result>
  </Instrument>
}

export function TestTrace({report}:Mission){
  const [enabled,allow]=useState(false)
  const [selected,select]=useState<Request>('live')
  const [rows,write]=useState<Partial<Record<Request,string>>>({})
  const [failed,sawFailure]=useState(false)
  const expected=selected==='live'?'200 · alive':'401 · WWW-Authenticate'
  const current=rows[selected]
  const done=failed&&rows.live==='200 · alive'&&rows.private==='401 · WWW-Authenticate'
  function run(){
    const result=responseFor({...bootFixture,publicLive:enabled},selected)
    const next={...rows,[selected]:result}
    if(selected==='live'&&result!==expected)sawFailure(true)
    write(next);report(failed&&next.live==='200 · alive'&&next.private==='401 · WWW-Authenticate')
  }
  return <Instrument id="tests" label="MockMvc · scoped application contract" title="Replay the assertion against the security rule">
    <div className="bl-assertions" role="group" aria-label="Choose an assertion">
      <button type="button" aria-pressed={selected==='live'} onClick={()=>select('live')}><FlaskConical size={17}/> Anonymous liveness</button>
      <button type="button" aria-pressed={selected==='private'} onClick={()=>select('private')}><FlaskConical size={17}/> Protected route</button>
    </div>
    <div className="bl-code"><span>SecurityFilterChain</span><code>{enabled?'.requestMatchers(GET, "/live").permitAll()\n.anyRequest().authenticated()':'.anyRequest().authenticated()'}</code>
      <button type="button" onClick={()=>{allow(!enabled);write({});report()}}>{enabled?'Remove the GET /live exception':'Permit anonymous GET /live only'}</button></div>
    <div className="bl-compare"><div><span>Expected</span><strong>{expected}</strong></div><div><span>Actual</span><strong>{current??'Not run'}</strong></div></div>
    <button type="button" className="bl-primary" onClick={run}>Replay selected assertion <ArrowRight size={16}/></button>
    <Result>{done?'Both assertions distinguish the authorized liveness route and protected endpoint.':
      current===undefined?'Replay this request against the current policy. Changing the policy clears its former results.':
      current!==expected?'Security challenged the request before the controller responded. Scope the fix to GET /live.':
      'This assertion passed. Replay the other request before accepting the policy.'}</Result>
  </Instrument>
}

export function BaselineInvestigation({report}:Mission){
  const [scan,move]=useState(false)
  const [launch,setLaunch]=useState(0)
  const [context,setContext]=useState(false)
  const [seenMissing,recordMissing]=useState(false)
  const [http,setHttp]=useState('')
  const [sql,setSql]=useState('')
  const [test,setTest]=useState('')
  const [versions,setVersions]=useState(false)
  const [message,setMessage]=useState('The handoff says the context loaded. Reproduce what that launch actually served.')
  const config={...bootFixture,scan}
  function record(){
    const valid=seenMissing&&scan&&context&&http==='200 · alive'&&sql.startsWith('SQL returned · ledger /')&&test==='Two HTTP assertions passed'&&versions
    setMessage(valid?'Baseline ready. The repaired revision has an observed listener, a live route, dedicated SQL evidence, two HTTP assertions and version provenance.':
      !seenMissing?'First reproduce the missing route behind the green context result.':
      !http||http!=='200 · alive'?'Relaunch the corrected revision and verify its liveness endpoint.':
      !sql?'Record the SQL result separately.':
      !test?'Run the scoped positive and negative HTTP assertions.':'Record the resolved version set from this revision.')
    report(valid)
  }
  return <Instrument id="final" label="Baseline incident · new fictional revision" title="The context is green. Why is /live missing?">
    <p className="bl-lead">The entry point scans example.ledger. The liveness controller is in example.diagnostics. Treat the package map and execution evidence as separate observations.</p>
    <div className="bl-incident">
      <div className="bl-package"><Code2 aria-hidden="true"/><code>scan root: example.ledger<br/>{scan?'example.ledger.web.LiveController':'example.diagnostics.LiveController'}</code>
        <button type="button" disabled={scan||!seenMissing} onClick={()=>{move(true);setContext(false);setHttp('');setSql('');setTest('');setVersions(false);setMessage('Controller moved below the discovery root. Evidence from the previous launch is stale.');report()}}>Move controller beneath scan root</button></div>
      <div className="bl-log">
        <div><Gauge size={18}/><button type="button" onClick={()=>{setLaunch(launch+1);setContext(true);setHttp('');setSql('');setTest('');setVersions(false);setMessage('Context loaded and HTTP listener opened. A route still needs a request.');report()}}>Launch candidate</button><code>{context?'Launch '+launch+' · context loaded':'No current launch'}</code></div>
        <div><RadioTower size={18}/><button type="button" disabled={!context} onClick={()=>{const result=responseFor(config,'live');setHttp(result);if(result.startsWith('404'))recordMissing(true);setMessage(result);report()}}>Probe /live</button><code>{http||'HTTP not observed'}</code></div>
        <div><Database size={18}/><button type="button" disabled={!context} onClick={()=>{const result=queryFor(config);setSql(result);setMessage(result);report()}}>Probe dedicated SQL</button><code>{sql||'SQL not observed'}</code></div>
        <div><FlaskConical size={18}/><button type="button" disabled={!context} onClick={()=>{
          const passes=responseFor(config,'live')==='200 · alive'&&responseFor(config,'private')==='401 · WWW-Authenticate'
          const result=passes?'Two HTTP assertions passed':'Liveness assertion failed: expected 200, got 404'
          setTest(result);setMessage(result);report()
        }}>Run two HTTP assertions</button><code>{test||'Tests not run'}</code></div>
        <div><Braces size={18}/><button type="button" disabled={!context} onClick={()=>{setVersions(true);setMessage('Recorded toolchain and resolved dependencies for the current launch.');report()}}>Record resolved versions</button>
          <code>{versions?'Java 25.0.3 · Maven 3.9.16 · Boot 4.1.0 · Security 7.1.0 · PostgreSQL 18.7 fixture':'Versions not recorded'}</code></div>
      </div>
    </div>
    <button type="button" className="bl-primary" onClick={record}>Record baseline handoff <ArrowRight size={16}/></button>
    <Result>{message}</Result>
  </Instrument>
}
