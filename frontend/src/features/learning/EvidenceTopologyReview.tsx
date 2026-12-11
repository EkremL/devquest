import { useState } from 'react'
import { ArrowRight, Cloud, FileSearch, GitPullRequest, KeyRound, ShieldCheck } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './evidence-topology-review.css'

type Props={report:ReportActivity}
const records=[
  {name:'R17 · Browser receipt',note:'Console sign-in redirects to the employee identity layer. The receipt includes no grant issuance event.',claim:'External entry'},
  {name:'R21 · Issuance receipt',note:'An audience-bound Reports grant was created by the configured authentication service.',claim:'Grant issuer'},
  {name:'R23 · Routing receipt',note:'The edge relayed the protected request. The trace omits the filter’s verification result.',claim:'Validation unknown'},
] as const
export function ArchitectureEvidenceLedger({report}:Props){
  const [selected,setSelected]=useState(0)
  const [opened,setOpened]=useState(false)
  const [claims,setClaims]=useState<string[]>([])
  const [note,setNote]=useState<string>()
  const record=records[selected]
  function pin(claim:string){
    if(!opened||claim!==record.claim){
      setNote(opened?'That claim goes beyond this record. Check the named actor and what the receipt omits.':'Read the selected receipt first.');report();return
    }
    const next=[...new Set([...claims,claim])]
    setClaims(next);setNote('Supported: '+claim+'.');report(next.length===records.length)
  }
  return <Station title="Decide what each observed record can prove." variant="architecture-ledger">
    <p>Reconstruct the fictional system from scoped evidence. A forwarding observation leaves the validation location open.</p>
    <div className="architecture-ledger-tabs" aria-label="Sanitized receipts">{records.map(({name},index)=><button type="button" key={name} aria-pressed={selected===index}
      onClick={()=>{setSelected(index);setOpened(false);setNote(undefined);report()}}><FileSearch size={17} aria-hidden="true"/> {name}</button>)}</div>
    <div className="architecture-slip"><small>{record.name}</small><strong>{opened?record.note:'Receipt folded'}</strong>
      <button type="button" onClick={()=>{setOpened(true);setNote(undefined);report()}}>Open receipt</button></div>
    <div className="ds-tools" aria-label="Claim to pin">{records.map(({claim})=><button type="button" key={claim} onClick={()=>pin(claim)}>{claim}</button>)}</div>
    <Readout>{note??'Inspect the record before pinning a conclusion.'} {claims.length}/3 evidence claims.</Readout>
  </Station>
}

const actors=[
  {id:'entry',label:'Identity layer',short:'Identity',x:17,y:24,icon:Cloud},
  {id:'auth',label:'Grant issuer',short:'Issuer',x:52,y:20,icon:KeyRound},
  {id:'edge',label:'Gateway',short:'Gateway',x:27,y:73,icon:GitPullRequest},
  {id:'service',label:'Reports service',short:'Reports',x:74,y:73,icon:ShieldCheck},
] as const
type Actor=typeof actors[number]['id']
const initial=['entry:auth','edge:service','edge:edge'] as const
export function RevisableArchitectureMap({report}:Props){
  const [opening,setOpening]=useState<Actor>()
  const [edges,setEdges]=useState<string[]>([])
  const [later,setLater]=useState(false)
  const [before,setBefore]=useState(false)
  const [decision,setDecision]=useState<string>()
  function choose(actor:Actor){
    if(opening===undefined){setOpening(actor);report();return}
    const line=opening+':'+actor
    setEdges(edges.includes(line)?edges.filter(item=>item!==line):[...edges,line])
    setOpening(undefined);setDecision(undefined);report()
  }
  function validate(){
    const expected=later?['entry:auth','edge:service','service:service']:initial
    const matches=edges.length===expected.length&&expected.every(item=>edges.includes(item))
    setDecision(matches?(later?'Revised model supported. Secret custody remains unknown.':'First model matches the available records. Open the later receipt.'):'One or more actor relationships are missing or lack evidence.')
    if(matches&&!later)setBefore(true)
    report(matches&&later&&before)
  }
  return <Station title="Publish a map that can change when evidence does." variant="architecture-revision">
    <p>Select two actors to add or remove an edge. Select the same actor twice to place a credential verification loop.</p>
    <div className="architecture-records">
      <span><b>R17</b> Identity layer supplies verified identity to issuer.</span>
      <span><b>R23</b> Gateway relays to Reports. Reports decides record access.</span>
      <span><b>{later?'R37':'R31'}</b> {later?'The current deployment’s correlated receipt identifies Reports as the verifier. The earlier receipt covers the retired deployment.':'Initial filter evidence supports credential verification at the gateway.'}</span>
      <span><b>Unresolved</b> Key custody details and transport failure policy remain unavailable.</span>
    </div>
    <div className="architecture-map" aria-label="Fictional architecture actors and evidence-backed edges">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {edges.map(edge=>{
          const [from,to]=edge.split(':')
          const a=actors.find(node=>node.id===from)!
          const b=actors.find(node=>node.id===to)!
          const d=a===b?`M ${a.x} ${a.y} c -23 30 26 35 9 -4`:`M ${a.x} ${a.y} Q ${(a.x+b.x)/2} ${(a.y+b.y)/2-18} ${b.x} ${b.y}`
          return <path key={edge} d={d}/>
        })}
      </svg>
      {actors.map(({id,label,short,icon:Icon,x,y})=><button type="button" key={id} aria-label={label} aria-pressed={opening===id} style={{left:x+'%',top:y+'%'}} onClick={()=>choose(id)}><Icon size={18} aria-hidden="true"/>{short}</button>)}
    </div>
    <ul className="architecture-edges" aria-label="Editable map relationships">{edges.map(edge=>{
      const [from,to]=edge.split(':')
      const source=actors.find(node=>node.id===from)!.label
      const target=actors.find(node=>node.id===to)!.label
      return <li key={edge}>{source}{from===to?' · local verification':<><ArrowRight aria-hidden="true" size={14}/>{target}</>}</li>
    })}</ul>
    <div className="ds-tools"><button type="button" className="ds-advance" onClick={validate}>Review map against receipts</button>
      <button type="button" disabled={!before||later} onClick={()=>{setLater(true);setOpening(undefined);setDecision(undefined);report()}}>Open the later receipt</button>
      <button type="button" onClick={()=>{setEdges([]);setOpening(undefined);setDecision(undefined);setBefore(false);setLater(false);report()}}>Start map again</button></div>
    <Readout>{decision??(opening?'Choose the destination or the same actor for local verification.':'Map supported paths and keep unresolved facts outside the diagram.')}</Readout>
  </Station>
}
