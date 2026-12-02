import { useState } from 'react'
import { AppWindow, Database, Filter, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'

type Activity = { report: ReportActivity }
type Coverage = 'real' | 'substituted' | 'outside'
const targets = [
  { id:'client', label:'Browser / transport', icon:AppWindow },
  { id:'filter', label:'Servlet filters', icon:Filter },
  { id:'service', label:'Service policy', icon:ShieldCheck },
  { id:'db', label:'Storage', icon:Database },
] as const
const scopes: { id:string; label:string; coverage:Coverage[]; detail:string }[] = [
  {id:'unit',label:'Service unit',coverage:['outside','outside','real','substituted'],detail:'The policy is called directly. A fake store makes business cases easy to exercise.'},
  {id:'slice',label:'MVC slice',coverage:['outside','outside','substituted','outside'],detail:'This fixture loads MVC routing and converters with a substituted service. Its security filters are explicitly excluded.'},
  {id:'mockmvc',label:'MockMvc with filters',coverage:['outside','real','substituted','outside'],detail:'Mock requests exercise Servlet security and MVC with the chosen filter chain. The service is substituted.'},
  {id:'integration',label:'Application + test database',coverage:['outside','real','real','real'],detail:'The configured filter, service and isolated database run together in this setup. A mock request can drive the context.'},
  {id:'e2e',label:'Browser end to end',coverage:['real','real','real','real'],detail:'A browser drives this test deployment. Its external identity provider is still a fixture.'},
]
export function SecurityTestLayers({ report }: Activity) {
  const [selected,setSelected]=useState('unit')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const scope=scopes.find(item=>item.id===selected)!
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="testing-layers">
    <LabHeading label="Coverage diagram" title="Which boundary did the test actually exercise?">
      Inspect all five fixture configurations. The labels describe this specific setup and can change when a test replaces a different collaborator.
    </LabHeading>
    <Switcher label="Test configuration" options={scopes} value={selected} onChange={next=>{setSelected(next);setChecked(false);report()}}/>
    <TechnicalPath label="Test coverage by component" nodes={targets.map((target,index)=>{
      const state=scope.coverage[index]
      return { ...target, value:!checked?'Awaiting inspection':state==='real'?'Exercised':state==='substituted'?'Substituted':'Outside this test',
        tone:!checked?'quiet':state==='real'?'trusted':state==='substituted'?'pending':'quiet',boundary:target.id==='filter' }
    })}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,selected])]
      setSeen(next);setChecked(true);report(next.length===scopes.length)
    }}>Inspect test boundary</button>
    {checked&&<Feedback title="Coverage boundary shown" tone="identity">{scope.detail}</Feedback>}
  </div>
}

const configurations=[
  {id:'unit',label:'Passing policy unit tests',evidence:'Service policy exercised · Servlet chain never invoked',detail:'Add a test that enters through the relevant security filters.'},
  {id:'mock',label:'Filter test with a seeded user',evidence:'Chain and authority check exercised · identity supplied by fixture',detail:'The test supplies a principal. It does not verify how credentials establish that principal.'},
  {id:'configured',label:'Configured authentication test',evidence:'Verifier and chain exercised · trusted fixture data only',detail:'This planned test covers the configured verifier with controlled fixtures and no external identity provider.'},
] as const
export function MissingFilterEvidence({ report }: Activity) {
  const [selection,setSelection]=useState<(typeof configurations)[number]['id']>('unit')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const option=configurations.find(item=>item.id===selection)!
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="testing-gap">
    <LabHeading label="Missing evidence" title="A passing security test can skip authentication">
      Inspect what each suite can claim. The fixtures assume the correct Servlet chain and state exactly where identity comes from.
    </LabHeading>
    <Switcher label="Test suite evidence" options={configurations} value={selection} onChange={next=>{setSelection(next);setChecked(false);report()}}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,selection])]
      setSeen(next);setChecked(true);report(next.length===configurations.length)
    }}>Review suite evidence</button>
    {checked&&<Feedback title={option.evidence} tone={selection==='configured'?'trusted':'pending'}>{option.detail}</Feedback>}
  </div>
}

const scenarios=[
  {id:'allowed',label:'Authorized write',status:204,state:'One update',detail:'Empty body after a permitted update.'},
  {id:'anonymous',label:'Missing credential',status:401,state:'No write',detail:'Check the authentication challenge.'},
  {id:'denied',label:'Wrong workspace',status:403,state:'No write',detail:'Check the generic denial and no workspace disclosure.'},
  {id:'invalid',label:'Invalid report title',status:400,state:'No write',detail:'Check the approved field error after identity and scope are verified.'},
  {id:'repeated',label:'Duplicate revision',status:409,state:'No additional write',detail:'Check the stable conflict code and confirm the storage invariant.'},
] as const
export function SecurityScenarioMatrix({ report }: Activity) {
  const [included,setIncluded]=useState<string[]>([])
  const [stateAssertion,setStateAssertion]=useState(false)
  const [responseAssertion,setResponseAssertion]=useState(false)
  const [checked,setChecked]=useState(false)
  const done=included.length===scenarios.length&&stateAssertion&&responseAssertion
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="testing-matrix">
    <LabHeading label="Scenario matrix" title="Assert both the response and the protected state">
      Cover all five cases. Include the expected response details and confirm whether the protected state changes.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Feature security scenarios">{scenarios.map(row=><li key={row.id}>
      <label><input type="checkbox" checked={included.includes(row.id)} onChange={event=>{
        setIncluded(event.target.checked?[...included,row.id]:included.filter(id=>id!==row.id));setChecked(false);report()
      }}/>{row.label}</label>
      <span>{included.includes(row.id)?'HTTP '+row.status:'Status case missing'}</span>
      <strong>{included.includes(row.id)&&stateAssertion?row.state:'State unverified'}</strong>
      {checked&&responseAssertion&&included.includes(row.id)&&<small>{row.detail}</small>}
    </li>)}</ul>
    <div className="boundary-controls">
      <label><input type="checkbox" checked={stateAssertion} onChange={event=>{setStateAssertion(event.target.checked);setChecked(false);report()}}/>Assert protected state for each case</label>
      <label><input type="checkbox" checked={responseAssertion} onChange={event=>{setResponseAssertion(event.target.checked);setChecked(false);report()}}/>Assert approved response details</label>
    </div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(done)}}>Verify scenario coverage</button>
    {checked&&<Feedback title={done?'Scenario coverage verified':'Scenario evidence is incomplete'} tone={done?'trusted':'pending'}>
      {done?'The plan observes status, safe response details and the durable effect of each request.':'Check the scenario selection and both kinds of assertions. A status alone cannot establish the complete response or durable effects.'}
    </Feedback>}
  </div>
}

const findings=[
  {id:'data',label:'Copied account fixture',description:'This fixture was copied from a live export.',repair:'Replace with synthetic records'},
  {id:'runtime',label:'Shared database target',description:'The test process points to a database used by the application owner.',repair:'Use an isolated test database'},
  {id:'diagnostics',label:'Verbose test diagnostics',description:'The runner is configured to dump request authentication fields.',repair:'Keep diagnostic output redacted'},
] as const
export function SecurityFixtureReview({ report }: Activity) {
  const [active,setActive]=useState<(typeof findings)[number]['id']>('data')
  const [resolved,setResolved]=useState<string[]>([])
  const item=findings.find(finding=>finding.id===active)!
  const repaired=resolved.includes(active)
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="testing-data">
    <LabHeading label="Fixture review" title="Make the suite safe to repeat">
      Inspect each fictional finding and apply its repair. No real values are present in this workbench.
    </LabHeading>
    <Switcher label="Test environment finding" options={findings} value={active} onChange={next=>{setActive(next);report()}}/>
    <p className="strategy-finding">{item.description}</p>
    <button type="button" className="primary-button" disabled={repaired} onClick={()=>{
      const next=[...resolved,active]
      setResolved(next);report(next.length===findings.length)
    }}>{item.repair}</button>
    {repaired&&<Feedback title="Fixture repair applied" tone="trusted">The suite is designed for deterministic synthetic data, isolation, and redacted evidence.</Feedback>}
  </div>
}

const checks=[
  {id:'policy',label:'Unit-check action and ownership policy',result:'Domain decision evidence'},
  {id:'filter',label:'Test the active filter chain with and without identity',result:'HTTP boundary evidence'},
  {id:'store',label:'Verify atomic state and duplicate handling in an isolated database',result:'Transaction evidence'},
  {id:'client',label:'Verify the deployed browser exchange on a test environment',result:'Client and deployment evidence'},
] as const
export function SecurityEvidenceRelease({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const missing=checks.find(item=>!selected.includes(item.id))
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="testing-final">
    <LabHeading label="Engineering handoff" title="Build evidence for a browser report write">
      This release needs proof of application authorization, the Servlet boundary, database effects and browser behavior. Select each required test and verify the plan.
    </LabHeading>
    <div className="boundary-controls">{checks.map(item=><label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
      setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
    }}/>{item.label}</label>)}</div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(!missing)}}>Verify the test plan</button>
    {checked&&<Feedback title={missing?missing.result+' still needed':'Security test plan verified'} tone={missing?'pending':'trusted'}>
      {missing?'Add the layer that exercises this boundary. A green result at another layer cannot supply this missing evidence.':'The plan supports each specified claim. It still assumes a controlled identity fixture. External provider behavior needs separate evidence.'}
    </Feedback>}
  </div>
}
