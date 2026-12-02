import { useState } from 'react'
import { Database, FlaskConical, Network, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'
import './container-integration-lab.css'

type Activity = { report: ReportActivity }
const stages = [
  { id:'runner', label:'Test runner', icon:FlaskConical },
  { id:'runtime', label:'Container runtime', icon:Server },
  { id:'database', label:'PostgreSQL', icon:Database },
  { id:'spring', label:'Spring context', icon:Network },
] as const
const starts=[
  {id:'runtime',label:'Runtime unavailable',stop:2,result:'Stopped at runtime'},
  {id:'database',label:'Database still starting',stop:3,result:'Waiting for database readiness'},
  {id:'ready',label:'Ready test environment',stop:5,result:'Test context ready'},
] as const

export function IntegrationStartup({ report }: Activity) {
  const [fixture,setFixture]=useState<(typeof starts)[number]['id']>('runtime')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const row=starts.find(item=>item.id===fixture)!
  const end=Math.min(row.stop,stages.length)
  return <div className="mx-canvas browser-boundary-lab container-lab" data-work="container-start">
    <LabHeading label="Startup sequencer" title="Find the readiness boundary that has not passed">
      Trace all three fixtures. Each stage shows whether the runner reached it or stopped earlier. This workbench starts no containers.
    </LabHeading>
    <Switcher label="Startup fixture" options={starts} value={fixture} onChange={next=>{setFixture(next);setStep(0);report()}}/>
    <TechnicalPath label="Startup sequence" nodes={stages.map((stage,index)=>{
      const reached=step>=index+1
      const stopped=reached&&index+1===row.stop
      return {...stage,value:stopped?'Missing prerequisite':reached?['Suite selected','Engine reachable','JDBC ready','Migration and context ready'][index]:step===end?'Skipped':'Pending',tone:stopped?'rejected':reached?'trusted':'quiet',boundary:stage.id==='database'}
    })}/>
    <button type="button" className="primary-button" disabled={step===end} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===end?[...new Set([...seen,fixture])]:seen
      setStep(nextStep);setSeen(next);report(next.length===starts.length)
    }}>Advance startup</button>
    {step===end&&<Feedback title={row.result} tone={fixture==='ready'?'trusted':'pending'}>
      {fixture==='runtime'?'Check engine availability before loading Spring.':fixture==='database'?'A started process does not yet guarantee database connections. Use a bounded readiness check.':'After startup, execute assertions against the migrated schema and isolate data changes.'}
    </Feedback>}
  </div>
}

const bindings=[{id:'fixed',label:'Hardcoded local address'},{id:'dynamic',label:'Dynamic property suppliers'},{id:'service',label:'Boot service connection'}] as const
export function IntegrationBinding({ report }: Activity) {
  const [binding,setBinding]=useState<(typeof bindings)[number]['id']>('fixed')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas browser-boundary-lab container-lab" data-work="container-bind">
    <LabHeading label="Connection workbench" title="Bind the test context to the mapped database">
      Compare all three sources. The fixture maps PostgreSQL to host port 54281 and treats a mismatch as a setup failure before any connection.
    </LabHeading>
    <Switcher label="Connection source" options={bindings} value={binding} onChange={next=>{setBinding(next);setChecked(false);report()}}/>
    <div className="container-address"><code>Container endpoint · test-host:54281</code><code>Selected address · {binding==='fixed'?'localhost:5432':'test-host:54281'}</code></div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,binding])]
      setSeen(next);setChecked(true);report(next.length===bindings.length)
    }}>Resolve datasource fixture</button>
    {checked&&<Feedback title={binding==='fixed'?'Connection target mismatch':'Fixture endpoint resolved'} tone={binding==='fixed'?'pending':'trusted'}>
      {binding==='fixed'?'A fixed local port may address an unrelated database. Stop before opening it.':binding==='dynamic'?'Dynamic suppliers expose the running fixture as Spring properties.':'Boot derives JDBC connection details for a supported container with its test integration module.'}
    </Feedback>}
  </div>
}

const schemaCases=[
  {id:'unmigrated',label:'Schema missing',value:'Query cannot find the fixture table'},
  {id:'new',label:'Migrated schema, new account',value:'One committed row'},
  {id:'duplicate',label:'Migrated schema, duplicate account',value:'Unique constraint rejected the write'},
] as const
export function RepositoryEvidence({ report }: Activity) {
  const [active,setActive]=useState<(typeof schemaCases)[number]['id']>('unmigrated')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const fixture=schemaCases.find(item=>item.id===active)!
  return <div className="mx-canvas browser-boundary-lab container-lab" data-work="container-schema">
    <LabHeading label="Schema inspection" title="Observe what the database actually enforces">
      Test missing schema, valid insert, and duplicate rejection. The schema adds a unique account identifier.
    </LabHeading>
    <Switcher label="Repository fixture" options={schemaCases} value={active} onChange={next=>{setActive(next);setChecked(false);report()}}/>
    <TechnicalPath label="Schema and write outcome" nodes={[
      {id:'schema',label:'Flyway state',value:active==='unmigrated'?'Migration absent':'Migration applied',icon:Database,tone:'identity'},
      {id:'write',label:'Repository outcome',value:checked?fixture.value:'Awaiting test',icon:Server,tone:checked&&active==='new'?'trusted':'quiet',boundary:true},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])]
      setSeen(next);setChecked(true);report(next.length===schemaCases.length)
    }}>Inspect repository outcome</button>
    {checked&&<Feedback title={fixture.value} tone={active==='new'?'trusted':'pending'}>Migration history shows schema setup. Stored rows and actual constraint errors provide separate evidence.</Feedback>}
  </div>
}

const journey=[
  {id:'register',label:'Registration',positive:'201 · account stored',negative:'409 · duplicate leaves one account'},
  {id:'login',label:'Login',positive:'200 · grant created',negative:'401 · no grant created'},
  {id:'endpoint',label:'Protected request',positive:'200 · authorized read',negative:'403 · report state unchanged'},
  {id:'refresh',label:'Refresh',positive:'200 · successor committed',negative:'401 · no successor on rejection'},
] as const
export function AuthenticationIntegrationJourney({ report }: Activity) {
  const [stage,setStage]=useState<(typeof journey)[number]['id']>('register')
  const [negative,setNegative]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=journey.find(row=>row.id===stage)!
  return <div className="mx-canvas browser-boundary-lab container-lab" data-work="container-journey">
    <LabHeading label="Integration results" title="Pair each public outcome with stored evidence">
      Run both accepted and rejected cases at every stage. Each rejection starts from the appropriate isolated fixture, independent of the previous case.
    </LabHeading>
    <Switcher label="Authentication stage" options={journey} value={stage} onChange={next=>{setStage(next);setChecked(false);report()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={negative} onChange={event=>{setNegative(event.target.checked);setChecked(false);report()}}/>Run the rejection fixture</label></div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,stage+':'+negative])]
      setSeen(next);setChecked(true);report(next.length===journey.length*2)
    }}>Inspect journey evidence</button>
    {checked&&<Feedback title={negative?item.negative:item.positive} tone={negative?'pending':'trusted'}>
      The expected status belongs to this application. Compare stored effects independently of the HTTP response.
    </Feedback>}
  </div>
}

const safeguards=[
  {id:'target',label:'Require the disposable datasource before tests',result:'Test target verified'},
  {id:'isolation',label:'Reset fixture data between methods',result:'Test-order dependency removed'},
  {id:'ci',label:'Require a reachable runtime and report unavailable suites',result:'CI infrastructure gaps remain visible'},
  {id:'regression',label:'Assert one committed successor after competing refreshes',result:'Duplicate-successor regression exposed'},
] as const
export function IntegrationCiReview({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=selected.length===safeguards.length
  return <div className="mx-canvas browser-boundary-lab container-lab" data-work="container-final">
    <LabHeading label="CI regression review" title="Remove false confidence from a passing unit suite">
      Repair the target, lifecycle and evidence gaps. A fresh database per test class can still carry records across methods.
    </LabHeading>
    <ul className="strategy-matrix">{safeguards.map(item=><li key={item.id}>
      <label><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
        setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label><span>{checked&&selected.includes(item.id)?item.result:'Evidence pending'}</span>
    </li>)}</ul>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Run integration review</button>
    {checked&&<Feedback title={complete?'Integration regression exposed':'Integration evidence incomplete'} tone={complete?'trusted':'pending'}>A mocked repository cannot establish the actual transaction result.</Feedback>}
  </div>
}
