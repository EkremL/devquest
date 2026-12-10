import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './data-boundary-table.css'

type Props = { report: ReportActivity }
const searchValues = ['Field notes','R&D summary','Quarterly report'] as const
const query = 'SELECT title FROM reports WHERE title = ?'
export function BoundQueryTable({ report }: Props) {
  const [selected,setSelected] = useState(0)
  const [bound,setBound] = useState(false)
  const [runs,setRuns] = useState<number[]>([])
  function verify() {
    if(!bound){report();return}
    const next=[...new Set([...runs,selected])]
    setRuns(next)
    report(next.length===searchValues.length)
  }
  return (
    <section className="so bound-query" aria-label="Typed query parameter boundary">
      <h3>Replace the value and keep the query structure fixed.</h3>
      <p>Use benign report titles. Compare the bound data channel while the SQL stays in the code-owned channel.</p>
      <div className="so-controls">{searchValues.map((name,index)=><button key={name} type="button" aria-pressed={selected===index}
        onClick={()=>{setSelected(index);setBound(false);report()}}>{name}</button>)}</div>
      <div className="query-rail">
        <span>Code-owned template</span><code>{query}</code>
        <span>Parameter 1 · text</span><code data-bound={bound}>{bound?JSON.stringify(searchValues[selected]):'Awaiting bound value'}</code>
      </div>
      <div className="so-controls">
        <button type="button" aria-pressed={bound} onClick={()=>{setBound(true);report()}}>Bind the selected value</button>
        <button type="button" disabled={!bound} onClick={verify}>Verify template and parameter</button>
      </div>
      <p className="so-note" role="status">{runs.includes(selected)&&bound?'The template is unchanged. Its parameter contains the title only.':'The template owns structure. Select and bind text before verifying.'} {runs.length}/3 observations.</p>
      <small>Statement and parameter labels only. This illustration does not open a database connection.</small>
    </section>
  )
}

const surfaces=[
  { name:'Report API', safe:'JSON response encoder', observed:'JSON string preserves the literal value' },
  { name:'Report page', safe:'Text node', observed:'The page represents the note as text' },
  { name:'Pending attachment', safe:'Quarantine gate', observed:'Download held for verified content and authorization' },
] as const
const renderControls=['JSON response encoder','Text node','Quarantine gate'] as const
export function StoredDataCutaway({ report }: Props) {
  const [surface,setSurface]=useState(0)
  const [choices,setChoices]=useState<Record<number,string>>({})
  const [verified,setVerified]=useState<number[]>([])
  const [message,setMessage]=useState<string>()
  function assign(control:string) {
    setChoices({...choices,[surface]:control})
    setVerified(verified.filter(index=>index!==surface))
    setMessage(undefined)
    report()
  }
  function probe() {
    if(choices[surface]!==surfaces[surface].safe){
      setMessage('The selected control belongs to another boundary. This path is held for review.')
      report()
      return
    }
    const next=[...new Set([...verified,surface])]
    setVerified(next)
    setMessage(surfaces[surface].observed+'.')
    report(next.length===surfaces.length)
  }
  return (
    <section className="so stored-data-cutaway" aria-label="Stored literal data and safe consumer boundaries">
      <h3>Keep the same stored note safe at each consumer.</h3>
      <p>Choose a consumer, place the correct boundary control and verify its resulting representation.</p>
      <div className="stored-note"><small>Stored source · untrusted text</small><code>{'Review <draft> & check totals'}</code></div>
      <div className="stored-ports">{surfaces.map(({name},index)=><button key={name} type="button" aria-pressed={surface===index}
        onClick={()=>{setSurface(index);setMessage(undefined);report()}}><strong>{name}</strong><small>{choices[index]??'Control unassigned'}</small></button>)}</div>
      <div className="so-controls" role="group" aria-label="Assign a consumer control">{renderControls.map(control=><button
        key={control} type="button" onClick={()=>assign(control)}>{control}</button>)}</div>
      <button type="button" onClick={probe}>Check consumer boundary</button>
      <p className="so-note" role="status">{message??'The note stays literal in this exercise. Its consumer determines the required control.'} {verified.length}/3 verified.</p>
    </section>
  )
}
