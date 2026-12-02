import { useState } from 'react'
import { Braces, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './spring-context-lab.css'

type Activity = { report: ReportActivity }

const identities = [
  { id:'empty', label:'Empty context', authentication:'Absent', principal:'Absent', authorities:'None' },
  { id:'mock', label:'Default mock user', authentication:'UsernamePasswordAuthenticationToken', principal:'Spring Security User', authorities:'ROLE_USER' },
  { id:'domain', label:'Workspace fixture', authentication:'UsernamePasswordAuthenticationToken', principal:'WorkspaceUser · North', authorities:'report:write' },
] as const
export function SecurityContextInspector({ report }: Activity) {
  const [active,setActive]=useState<(typeof identities)[number]['id']>('empty')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const identity=identities.find(item=>item.id===active)!
  return <div className="mx-canvas browser-boundary-lab spring-context-lab" data-work="spring-context">
    <LabHeading label="Context inspector" title="What did the test install?">
      Inspect all three contexts. The empty fixture represents the state before any anonymous filter populates the request.
    </LabHeading>
    <Switcher label="Test identity" options={identities} value={active} onChange={next=>{setActive(next);setChecked(false);report()}}/>
    <TechnicalPath label="SecurityContext and identity" nodes={[
      {id:'auth',label:'Authentication',value:checked?identity.authentication:'Awaiting inspection',icon:KeyRound,tone:checked?'identity':'quiet'},
      {id:'principal',label:'Principal',value:checked?identity.principal:'Awaiting inspection',icon:Fingerprint,tone:checked?'identity':'quiet',boundary:true},
      {id:'authority',label:'Authorities',value:checked?identity.authorities:'Awaiting inspection',icon:ShieldCheck,tone:checked?'identity':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])]
      setSeen(next);setChecked(true);report(next.length===identities.length)
    }}>Inspect security context</button>
    {checked&&<Feedback title="Test context inspected" tone="trusted">
      {active==='empty'?'There is no authentication in this context. A configured anonymous filter can supply an anonymous representation.':'The test provided this identity. No credential verifier established it.'}
    </Feedback>}
  </div>
}

const inputs=[
  {id:'role',label:'roles = EDITOR',authority:'ROLE_EDITOR'},
  {id:'plain',label:'authorities = EDITOR',authority:'EDITOR'},
  {id:'permission',label:'authorities = report:write',authority:'report:write'},
] as const
const policies=[{id:'role',label:'hasRole EDITOR',required:'ROLE_EDITOR'},{id:'permission',label:'hasAuthority report:write',required:'report:write'}] as const
export function TestAuthorityBench({ report }: Activity) {
  const [input,setInput]=useState<(typeof inputs)[number]['id']>('role')
  const [policy,setPolicy]=useState<(typeof policies)[number]['id']>('role')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const authority=inputs.find(item=>item.id===input)!.authority
  const required=policies.find(item=>item.id===policy)!.required
  const match=authority===required
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab spring-context-lab" data-work="spring-authority">
    <LabHeading label="Authority comparator" title="Read the exact string that reaches the rule">
      Compare roles and explicit authorities with the role check. Then verify the permission check using the explicit permission.
    </LabHeading>
    <Switcher label="Mock identity annotation" options={inputs} value={input} onChange={next=>{setInput(next);change()}}/>
    <Switcher label="Authorization rule" options={policies} value={policy} onChange={next=>{setPolicy(next);change()}}/>
    <div className="context-values"><code>Authority: {authority}</code><code>Required: {required}</code></div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,input+':'+policy])]
      setSeen(next);setChecked(true);report(['role:role','plain:role','permission:permission'].every(key=>next.includes(key)))
    }}>Evaluate authority rule</button>
    {checked&&<Feedback title={match?'Authority matches':'Authority differs'} tone={match?'trusted':'pending'}>
      This fixture uses the default ROLE_ prefix. Explicit authorities are supplied as written.
    </Feedback>}
  </div>
}

const callers=[{id:'anonymous',label:'Anonymous request'},{id:'reader',label:'Signed-in reader'},{id:'writer',label:'Signed-in writer'}] as const
export function TestRequestTrace({ report }: Activity) {
  const [caller,setCaller]=useState<(typeof callers)[number]['id']>('anonymous')
  const [csrf,setCsrf]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const status=!csrf?403:caller==='anonymous'?401:caller==='reader'?403:204
  const stage=!csrf?'CSRF rejects before route authorization':caller==='anonymous'?'Authentication entry point':caller==='reader'?'Authorization rejects the reader':'Handler runs'
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab spring-context-lab" data-work="spring-request">
    <LabHeading label="Request workbench" title="The same status can come from different checks">
      Model a protected POST with a Basic entry point and CSRF enabled. Start with a writer missing proof. Then provide proof and test each caller.
    </LabHeading>
    <Switcher label="Request caller" options={callers} value={caller} onChange={next=>{setCaller(next);change()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={csrf} onChange={event=>{setCsrf(event.target.checked);change()}}/>Provide valid CSRF fixture</label></div>
    <TechnicalPath label="Configured POST request checks" nodes={[
      {id:'request',label:'Mock request',value:'POST /reports',icon:Braces,tone:'identity'},
      {id:'filter',label:'First decisive stage',value:checked?stage:'Awaiting execution',icon:ShieldCheck,tone:checked?'identity':'quiet',boundary:true},
      {id:'result',label:'Response',value:checked?'HTTP '+status:'Awaiting response',icon:KeyRound,tone:checked?status===204?'trusted':'pending':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,caller+':'+csrf])]
      setSeen(next);setChecked(true);report(['writer:false','anonymous:true','reader:true','writer:true'].every(key=>next.includes(key)))
    }}>Run protected request fixture</button>
    {checked&&<Feedback title={stage} tone={status===204?'trusted':'pending'}>This result follows from the configured security chain and fixture. Only the allowed path reaches the handler.</Feedback>}
  </div>
}

const principalModes=[{id:'default',label:'Generic mock principal'},{id:'workspace',label:'Workspace-aware principal'}] as const
export function TestPrincipalCompatibility({ report }: Activity) {
  const [current,setCurrent]=useState<'default'|'workspace'>('default')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas browser-boundary-lab spring-context-lab" data-work="spring-principal">
    <LabHeading label="Principal contract" title="Granting an authority cannot add a workspace field">
      Inspect the consumer using both principal shapes. Both fixtures carry report:write.
    </LabHeading>
    <Switcher label="Principal construction" options={principalModes} value={current} onChange={next=>{setCurrent(next);setChecked(false);report()}}/>
    <div className="context-values"><code>Consumer expects WorkspaceUser</code><code>Fixture supplies {current==='default'?'User':'WorkspaceUser(North)'}</code></div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,current])]
      setSeen(next);setChecked(true);report(next.length===principalModes.length)
    }}>Inspect principal compatibility</button>
    {checked&&<Feedback title={current==='default'?'Domain principal is missing':'Domain principal is compatible'} tone={current==='default'?'pending':'trusted'}>
      A custom security context factory can supply the shape the application consumes. Keep separate evidence for real identity conversion.
    </Feedback>}
  </div>
}

const repairs=[
  {id:'filter',label:'Connect MockMvc to the selected security filter chain',gap:'HTTP security chain still unverified'},
  {id:'principal',label:'Supply a realistic workspace principal',gap:'Principal conversion assumption still hidden'},
  {id:'denial',label:'Add anonymous, denied, and missing-CSRF cases',gap:'Negative outcomes still untested'},
] as const
export function SpringTestRepair({ report }: Activity) {
  const [selected,setSelected]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const missing=repairs.find(item=>!selected.includes(item.id))
  return <div className="mx-canvas browser-boundary-lab spring-context-lab" data-work="spring-final">
    <LabHeading label="Suite repair" title="Turn a misleading green test into defensible evidence">
      Repair the suite in three places. The final check still distinguishes test-supplied identity from actual authentication.
    </LabHeading>
    <div className="boundary-controls">{repairs.map(item=><label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>{
      setSelected(event.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id));setChecked(false);report()
    }}/>{item.label}</label>)}</div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(!missing)}}>Verify security test repair</button>
    {checked&&<Feedback title={missing?missing.gap:'Security test repair verified'} tone={missing?'pending':'trusted'}>
      {missing?'Repair this gap and run the review again.':'The configured chain, principal shape and negative cases are covered by the plan. Credential verification remains a separate test.'}
    </Feedback>}
  </div>
}
