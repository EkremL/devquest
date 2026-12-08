import { useState } from 'react'
import { ArrowDownRight, Braces, GitFork } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './identity-join-studio.css'

type Props = { report: ReportActivity }
const defaults = [true,true,true,false]
const memberships = ['Iris → Support','Iris → Observer','Ren → Support','Ren → Observer']
const membershipPaths = ['M18 21H27Q36 21 36 31T49 37','M18 21H25Q32 21 34 49T49 63','M18 79H24Q32 79 35 51T49 37','M18 79H27Q35 79 36 69T49 63']

export function JoinPathWorkshop({ report }: Props) {
  const [links,setLinks] = useState(defaults)
  const [evidence,setEvidence] = useState<string[]>([])
  const iris = +links[0] + +links[1]
  const ren = +links[2] + +links[3]
  function change(index:number) {
    const updated = links.map((on, i) => i === index ? !on : on)
    setLinks(updated)
    const reach = +updated[0] + +updated[1]
    const next = [...new Set([...evidence, ...(reach === 1 ? ['redundant'] :
      reach === 0 && (updated[2] || updated[3]) ? ['isolated'] : [])])]
    setEvidence(next)
    report(next.length === 2)
  }
  return <section className="als jl-map" aria-label="Permission reachability map">
    <h3><GitFork className="als-workbench-icon" aria-hidden="true"/> Cut a membership. Watch the grant.</h3>
    <div className="jl-links" role="group" aria-label="Account-role links">
      {memberships.map((edge,index) => <button type="button" key={edge} aria-pressed={links[index]} onClick={() => change(index)}>
        <strong>{edge}</strong><span>{links[index] ? 'Linked' : 'Removed'}</span>
      </button>)}
    </div>
    <div className="jl-grid">
      <span>Account rows</span><span>Role rows</span><span>Permission rows</span>
      <div className="jl-node jl-iris"><strong>Iris</strong><code>A-071</code></div>
      <div className="jl-node jl-ren"><strong>Ren</strong><code>A-088</code></div>
      <div className="jl-node jl-support"><strong>Support</strong></div>
      <div className="jl-node jl-observer"><strong>Observer</strong></div>
      <div className="jl-node jl-read"><code>ticket:read</code></div>
      <div className="jl-node jl-reply"><code>ticket:reply</code></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {membershipPaths.map((line,index) => <path key={line} d={line} data-live={links[index]}/>)}
        <path d="M52 37H58Q67 37 68 26T83 21M52 37H57Q66 37 67 57T83 79M52 63H56Q65 63 68 39T83 21" data-live="true" className="jl-role-path"/>
      </svg>
    </div>
    <div className="jl-reach" aria-live="polite">
      <div><strong>Iris</strong><span>{iris} {iris === 1 ? 'path' : 'paths'} to <code>ticket:read</code></span></div>
      <div><strong>Ren</strong><span>{ren} {ren === 1 ? 'path' : 'paths'} to <code>ticket:read</code></span></div>
    </div>
    <p role="status">{evidence.length === 2 ? 'The last link removed Iris’s grant. Ren’s path survived.' :
      'First leave Iris one path to read. Then remove her last path while Ren can still read.'}</p>
  </section>
}

const profileFields = ['id','displayName','verifier','locked','recoveryRef'] as const
type Field = typeof profileFields[number]
const values: Record<Field,string | boolean> = { id:'A-071',displayName:'Iris',verifier:'[protected]',locked:true,recoveryRef:'[internal]' }

export function ProjectionPrism({ report }: Props) {
  const [schema, evolve] = useState(false)
  const [keys,setKeys] = useState<Field[]>()
  const [unsafe,seenUnsafe] = useState(false)
  const [stable,seenStable] = useState(false)
  const available = schema ? [...profileFields] : profileFields.slice(0,4)
  const output = keys?.filter(field => available.includes(field)) ?? available
  const clean = output.length === 2 && output.includes('id') && output.includes('displayName')
  function schemaChange() {
    const next = !schema
    evolve(next)
    seenUnsafe(unsafe || next && keys === undefined)
    const passed = clean && unsafe
    seenStable(stable || passed)
    report(passed)
  }
  return <section className="als jl-prism" aria-label="Public profile projection">
    <h3><Braces className="als-workbench-icon" aria-hidden="true"/> Keep the public profile stable.</h3>
    <p>Add a storage field, find where it lands, then seal the response against another schema change.</p>
    <div className="als-controls">
      <button type="button" aria-pressed={schema} onClick={schemaChange}>{schema ? 'Remove recoveryRef from schema' : 'Add recoveryRef to schema'}</button>
      <button type="button" aria-pressed={keys !== undefined} onClick={() => {setKeys(keys ? undefined : []);report()}}>
        {keys ? 'Return entity directly' : 'Build explicit profile'}
      </button>
    </div>
    <div className="jl-transfer">
      <div><h4>Storage fields</h4>{available.map(field => <button key={field} type="button" disabled={keys === undefined}
        aria-pressed={output.includes(field)} onClick={() => {
          if(!keys) return
          setKeys(keys.includes(field) ? keys.filter(item => item !== field) : [...keys,field])
          report()
        }}><code>{field}</code> <span>{output.includes(field) ? 'Crosses' : 'Held'}</span></button>)}</div>
      <ArrowDownRight aria-hidden="true"/>
      <div><h4>HTTP profile</h4><pre aria-label="Response body">{JSON.stringify(Object.fromEntries(output.map(key => [key,values[key]])),null,2)}</pre>
        <span>{clean ? 'Public fields only' : output.length ? 'Contract differs from Profile' : 'Empty projection'}</span></div>
    </div>
    <p role="status">{stable && clean ? 'The allowlist survived a schema change.' : schema && output.includes('recoveryRef') ?
      'A storage-only field reached the output.' : 'Preserve id and displayName across a storage change.'}</p>
  </section>
}
