import { useState } from 'react'
import { Braces, Database, Filter, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'

type Activity = { report: ReportActivity }
const routes = [{ id:'public', label:'GET /health' }, { id:'private', label:'POST /reports' }] as const
const callers = [{ id:'anonymous', label:'Anonymous' }, { id:'reader', label:'Report reader' }, { id:'writer', label:'Report writer' }] as const
export function EndpointPathTest({ report }: Activity) {
  const [route,setRoute]=useState<'public'|'private'>('public')
  const [caller,setCaller]=useState<(typeof callers)[number]['id']>('anonymous')
  const [result,setResult]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const status=route==='public'?200:caller==='anonymous'?401:caller==='reader'?403:204
  const handler=status===200||status===204
  function change(){setResult(false);report()}
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="endpoint-path">
    <LabHeading label="Request path" title="Does the controller ever see this request?">
      Check anonymous health, then all three callers on the protected write. The fixture uses a Basic entry point and valid CSRF proof on every POST.
    </LabHeading>
    <Switcher label="Endpoint contract" value={route} options={routes} onChange={next=>{setRoute(next);change()}}/>
    <Switcher label="Caller fixture" value={caller} options={callers} onChange={next=>{setCaller(next);change()}}/>
    <TechnicalPath label="MockMvc request and result" nodes={[
      {id:'request',label:'Mock request',value:routes.find(item=>item.id===route)!.label,icon:Braces,tone:'identity'},
      {id:'chain',label:'Decisive filter result',value:!result?'Awaiting test':status===401?'Authentication entry point':status===403?'Authority denied':'Dispatch permitted',icon:Filter,tone:result&&handler?'trusted':'quiet',boundary:true},
      {id:'handler',label:'Controller',value:!result?'Awaiting dispatch':handler?'Reached':'Skipped',icon:ShieldCheck,tone:result&&handler?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,route+':'+caller])]
      setResult(true);setSeen(next);report(['public:anonymous','private:anonymous','private:reader','private:writer'].every(key=>next.includes(key)))
    }}>Run endpoint fixture</button>
    {result&&<Feedback title={'HTTP '+status} tone={handler?'trusted':'pending'}>{handler?'The configured chain dispatched the request.':'Assert that the controller and its protected writes were not reached.'}</Feedback>}
  </div>
}

const authorityTests=[
  {id:'role-pass',label:'ROLE_EDITOR for the editor route',evidence:'Allowed · role guard'},
  {id:'role-fail',label:'Literal EDITOR for the editor route',evidence:'Denied · role prefix differs'},
  {id:'permission-pass',label:'report:write for report POST',evidence:'Allowed · exact authority'},
  {id:'permission-fail',label:'ROLE_EDITOR alone for report POST',evidence:'Denied · permission absent'},
] as const
export function EndpointAuthorityMatrix({ report }: Activity) {
  const [rows,setRows]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=rows.length===authorityTests.length
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="endpoint-matrix">
    <LabHeading label="Authority coverage" title="Separate role membership from a write permission">
      Build coverage for each positive and negative pair. The editor route uses the default role prefix and the report route requires the exact authority.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Role and permission scenarios">{authorityTests.map(item=><li key={item.id}>
      <label><input type="checkbox" checked={rows.includes(item.id)} onChange={event=>{
        setRows(event.target.checked?[...rows,item.id]:rows.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label><span>{checked&&rows.includes(item.id)?item.evidence:'Evidence missing'}</span>
    </li>)}</ul>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Check authority coverage</button>
    {checked&&<Feedback title={complete?'Authority pairs covered':'Authority cases missing'} tone={complete?'trusted':'pending'}>Assert the exact authorized or denied outcome under the selected rule.</Feedback>}
  </div>
}

const scopes=[{id:'member',label:'Editor'},{id:'manager',label:'Manager'},{id:'admin',label:'Administrator'}] as const
export function EndpointScopeTest({ report }: Activity) {
  const [role,setRole]=useState<(typeof scopes)[number]['id']>('member')
  const [within,setWithin]=useState(true)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const allowed=role==='admin'||within
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="endpoint-scope">
    <LabHeading label="Stored scope" title="Vary stored relationships without changing the permission">
      All callers have report:write. Evaluate owned and unowned targets for the editor, assigned and unrelated teams for the manager, and an unrelated target for the explicitly authorized administrator.
    </LabHeading>
    <Switcher label="Organization fixture" value={role} options={scopes} onChange={next=>{setRole(next);change()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={within} onChange={event=>{setWithin(event.target.checked);change()}}/>Stored relationship matches owner or assigned team</label></div>
    <TechnicalPath label="Permission, relationship and write" nodes={[
      {id:'permission',label:'Route permission',value:'report:write',icon:ShieldCheck,tone:'trusted'},
      {id:'scope',label:'Domain scope',value:!checked?'Awaiting decision':role==='admin'?'Explicit override':within?'In scope':'Out of scope',icon:Filter,tone:checked&&allowed?'trusted':'quiet',boundary:true},
      {id:'write',label:'Persistence effect',value:!checked?'Awaiting decision':allowed?'One write':'No write',icon:Database,tone:checked&&allowed?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,role+':'+within])]
      setSeen(next);setChecked(true);report(['member:true','member:false','manager:true','manager:false','admin:false'].every(key=>next.includes(key)))
    }}>Run stored-scope fixture</button>
    {checked&&<Feedback title={allowed?'Domain write allowed':'Domain write denied'} tone={allowed?'trusted':'pending'}>This policy belongs to the service. A mocked policy would only prove that the endpoint handles its result.</Feedback>}
  </div>
}

const assertions=[
  {id:'status',label:'Assert HTTP 401',value:'401 matches'},
  {id:'challenge',label:'Assert the Basic challenge',value:'WWW-Authenticate matches'},
  {id:'type',label:'Assert application/problem+json',value:'Media type matches'},
  {id:'body',label:'Assert approved JSON and exclude internal fields',value:'Internal exception field detected'},
] as const
export function EndpointErrorAssertions({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [fixed,setFixed]=useState(false)
  const [checked,setChecked]=useState(false)
  const [caught,setCaught]=useState(false)
  const all=selected.length===assertions.length
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="endpoint-error">
    <LabHeading label="Response assertions" title="A correct status can hide an unsafe response">
      Inspect this application's 401 contract. Select every assertion, expose the unexpected internal field, and verify the approved response after correction.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Error assertions">{assertions.map(item=><li key={item.id}>
      <label><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
        setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label>
      <span>{checked&&selected.includes(item.id)?item.id==='body'&&fixed?'Safe JSON matches':item.value:'Awaiting assertion'}</span>
    </li>)}</ul>
    <div className="lifetime-actions">
      <button type="button" className="primary-button" onClick={()=>{
        if (selected.includes('body')&&!fixed) setCaught(true)
        setChecked(true);report(all&&fixed&&caught)
      }}>Run error assertions</button>
      {caught&&<button type="button" className="secondary-button" disabled={fixed} onClick={()=>{setFixed(true);setChecked(false);report()}}>Use approved public error</button>}
    </div>
    {checked&&<Feedback title={!all?'Error contract incomplete':fixed?'Error contract verified':'Body assertion catches disclosure'} tone={all&&fixed?'trusted':'pending'}>
      Verify what clients receive, including which fields are deliberately absent.
    </Feedback>}
  </div>
}

const gaps=[
  {id:'identity',label:'Add anonymous protected request',result:'Entry-point behavior checked'},
  {id:'scope',label:'Add manager outside assigned team',result:'Unexpected write detected'},
  {id:'storage',label:'Assert unchanged state on denial',result:'Persistence side-effect assertion added'},
] as const
export function EndpointRegressionReview({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=selected.length===gaps.length
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="endpoint-final">
    <LabHeading label="Regression review" title="Expose an unintended write in a green suite">
      The existing suite verifies an authorized owner. Add a missing identity case, a scope denial, and the state assertion that detects the regression.
    </LabHeading>
    <ul className="strategy-matrix">{gaps.map(item=><li key={item.id}>
      <label><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
        setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label><span>{checked&&selected.includes(item.id)?item.result:'Evidence pending'}</span>
    </li>)}</ul>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Run endpoint regression review</button>
    {checked&&<Feedback title={complete?'Endpoint regression exposed':'Endpoint evidence incomplete'} tone={complete?'trusted':'pending'}>Keep the live domain policy in the test that claims to verify organizational scope.</Feedback>}
  </div>
}
