import { useState } from 'react'
import { AppWindow, Braces, Database, FileCheck, Filter } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './injection-boundary-lab.css'

type Activity = { report: ReportActivity }
const titles = [
  { id: 'release', label: 'Release notes', value: 'Release notes' },
  { id: 'owners', label: 'Owner’s notes', value: "Owner's notes" },
  { id: 'missing', label: 'Absent report', value: 'Absent report' },
] as const

export function QueryBindings({ report }: Activity) {
  const [title, setTitle] = useState<(typeof titles)[number]['id']>('release')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const value = titles.find(item => item.id === title)!.value
  return <div className="mx-canvas browser-boundary-lab injection-lab" data-work="injection-bind">
    <LabHeading label="Query inspection" title="Change the title while the SQL stays fixed">
      Bind and inspect all three fictional report titles. Compare the prepared statement, bound value, and exact-match outcome.
    </LabHeading>
    <Switcher label="Report title" options={titles} value={title} onChange={next => {
      setTitle(next)
      setChecked(false)
      report()
    }}/>
    <div className="injection-wire" aria-label="SQL statement and parameter">
      <div><strong>Statement structure</strong><code>SELECT id FROM reports WHERE title = ?</code></div>
      <div><strong>Parameter 1 · VARCHAR</strong><code>{checked ? value : 'Awaiting binding'}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, title])]
      setSeen(next)
      setChecked(true)
      report(next.length === titles.length)
    }}>Bind title and inspect</button>
    {checked && <Feedback title={title === 'missing' ? 'Zero matching rows' : 'One matching row'} tone={title === 'missing' ? 'quiet' : 'trusted'}>
      The fixture compares the complete title as a value. An apostrophe in a legitimate title changes the parameter and leaves the statement structure intact. No database call is made.
    </Feedback>}
  </div>
}

const sortRequests = [
  { id: 'newest', label: 'Newest first', value: 'created_at DESC' },
  { id: 'title', label: 'Alphabetic', value: 'title ASC' },
  { id: 'unknown', label: 'Unsupported preference', value: null },
] as const
const styles = [{ id: 'repo', label: 'JPA repository' }, { id: 'native', label: 'Native report query' }] as const

export function SortContracts({ report }: Activity) {
  const [style, setStyle] = useState<'repo'|'native'>('repo')
  const [selection, setSelection] = useState<(typeof sortRequests)[number]['id']>('newest')
  const [seen, setSeen] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const option = sortRequests.find(item => item.id === selection)!
  function change() { setChecked(false); report() }
  return <div className="mx-canvas browser-boundary-lab injection-lab" data-work="injection-sort">
    <LabHeading label="Repository contract" title="Resolve a sort preference to code-owned structure">
      Try each allowed preference and the unsupported case with both query paths. Filter values remain bound parameters.
    </LabHeading>
    <Switcher label="Query path" options={styles} value={style} onChange={next => { setStyle(next); change() }}/>
    <Switcher label="Sort preference" options={sortRequests} value={selection} onChange={next => { setSelection(next); change() }}/>
    <TechnicalPath label="Sort policy to query selection" nodes={[
      { id:'choice', label:'Public preference', value:option.label, icon:Filter, tone:'identity' },
      { id:'policy', label:'Allowlisted mapping', value:!checked ? 'Awaiting check' : option.value ? 'Recognized enum' : 'Rejected', icon:Braces, tone:!checked?'quiet':option.value?'trusted':'rejected', boundary:true },
      { id:'query', label:'Code-owned target', value:!checked ? 'Awaiting mapping' : option.value ? style === 'repo' ? selection === 'newest' ? 'CreatedAt descending' : 'Title ascending' : option.value : 'No query selected', icon:Database, tone:checked&&option.value?'trusted':'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, style + ':' + selection])]
      setSeen(next)
      setChecked(true)
      report(next.length === styles.length * sortRequests.length)
    }}>Resolve sort contract</button>
    {checked && <Feedback title={option.value ? 'Fixed query choice resolved' : 'Unsupported preference rejected'} tone={option.value ? 'trusted' : 'pending'}>
      {style==='repo'?'The repository selects typed, predeclared properties.':'The native path selects a code-owned SQL fragment. Parameter slots are for data values.'}
    </Feedback>}
  </div>
}

const renderers = [{ id:'json', label:'JSON response' }, { id:'ui', label:'Browser text node' }, { id:'html', label:'Server HTML text' }] as const
const note = '<Draft> & review'
export function StoredTextTrace({ report }: Activity) {
  const [sink, setSink] = useState<(typeof renderers)[number]['id']>('json')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const representation = sink==='json' ? '{"note":"'+note+'"}' : sink==='html' ? '&lt;Draft&gt; &amp; review' : note
  return <div className="mx-canvas browser-boundary-lab injection-lab" data-work="injection-render">
    <LabHeading label="Output trace" title="One stored note, three consumers">
      Follow the same ordinary note into JSON, a browser text node, and server-rendered HTML text. Compare the representation with the consumer’s interpretation.
    </LabHeading>
    <Switcher label="Output destination" options={renderers} value={sink} onChange={next => {
      setSink(next)
      setStep(0)
      report()
    }}/>
    <TechnicalPath label="Storage, serializer, and output destination" nodes={[
      {id:'db',label:'Stored note',value:note,icon:Database,tone:'identity'},
      {id:'output',label:'Representation',value:step>0?representation:'Awaiting output',icon:Braces,tone:step>0?'identity':'quiet',boundary:true},
      {id:'consumer',label:'Consumer',value:step===2 ? sink==='json' ? 'Structured string value' : 'Literal text displayed' : 'Awaiting consumer',icon:AppWindow,tone:step===2?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" disabled={step===2} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===2?[...new Set([...seen,sink])]:seen
      setStep(nextStep)
      setSeen(next)
      report(next.length===renderers.length)
    }}>Advance output trace</button>
    {step===2&&<Feedback title="Output boundary verified" tone="trusted">
      {sink==='json'?'JSON parsing returns a string. A later consumer must still choose the right rendering context.':sink==='ui'?'A text node treats the value as text. The UI renders it without an HTML interpretation step.':'Encode for HTML text when generating HTML. Other contexts need their own rules.'}
    </Feedback>}
  </div>
}

const uploads=[
  {id:'clean',label:'Approved document',outcome:'Release after checks',step:'All modeled checks passed'},
  {id:'large',label:'Over size limit',outcome:'Reject before processing',step:'Size limit exceeded'},
  {id:'pending',label:'Scan unavailable',outcome:'Keep in quarantine',step:'No trusted scan result'},
  {id:'type',label:'Media type mismatch',outcome:'Reject before processing',step:'Unsupported content type'},
] as const
export function UploadAdmission({ report }: Activity) {
  const [fixture,setFixture]=useState<(typeof uploads)[number]['id']>('clean')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=uploads.find(item=>item.id===fixture)!
  return <div className="mx-canvas browser-boundary-lab injection-lab" data-work="injection-upload">
    <LabHeading label="Quarantine gate" title="Release only an approved file">
      Run all four metadata fixtures. The app checks limits and permitted content before release and requires a positive scan result.
    </LabHeading>
    <Switcher label="Upload fixture" options={uploads} value={fixture} onChange={next=>{setFixture(next);setChecked(false);report()}}/>
    <TechnicalPath label="Upload admission and release" nodes={[
      {id:'entry',label:'Upload intake',value:row.label,icon:FileCheck,tone:'identity'},
      {id:'check',label:'Policy result',value:checked?row.step:'Awaiting evaluation',icon:Filter,tone:checked?fixture==='clean'?'trusted':'pending':'quiet',boundary:true},
      {id:'result',label:'Disposition',value:checked?row.outcome:'Quarantine until confirmed',icon:Database,tone:checked&&fixture==='clean'?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,fixture])]
      setSeen(next);setChecked(true);report(next.length===uploads.length)
    }}>Evaluate upload policy</button>
    {checked&&<Feedback title={row.outcome} tone={fixture==='clean'?'trusted':'pending'}>
      Use generated storage IDs, restricted storage, and authorized serving. Release only after all required checks have a trusted result.
    </Feedback>}
  </div>
}

const gates=[
  {id:'query',label:'Bind search values and allowlist structural choices'},
  {id:'render',label:'Render stored notes as text at every consumer'},
  {id:'upload',label:'Keep unverified attachments in quarantine'},
] as const
export function InjectionRelease({ report }: Activity) {
  const [enabled,setEnabled]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const passed=enabled.length===gates.length
  return <div className="mx-canvas browser-boundary-lab injection-lab" data-work="injection-final">
    <LabHeading label="Report release review" title="Protect the same feature across three boundaries">
      Set the persistence, browser and attachment contracts. The review only accepts a complete set of controls.
    </LabHeading>
    <div className="boundary-controls">{gates.map(item=><label key={item.id}><input type="checkbox" checked={enabled.includes(item.id)} onChange={event=>{
      setEnabled(event.target.checked?[...enabled,item.id]:enabled.filter(id=>id!==item.id))
      setChecked(false)
      report()
    }}/>{item.label}</label>)}</div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(passed)}}>Verify report boundaries</button>
    {checked&&<Feedback title={passed?'All report boundaries verified':'Report boundaries need review'} tone={passed?'trusted':'pending'}>
      {passed?'Search structure, text rendering, and upload release are independently enforced.':'Check the query review, the rendering destination, and the quarantine policy.'}
    </Feedback>}
  </div>
}
