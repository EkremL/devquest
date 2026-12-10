import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './configuration-revision-bench.css'

type Props={report:ReportActivity}
const changes=[
  {label:'Place narrow report rule first',baseline:'Broad API rule selected first',candidate:'Report policy selected'},
  {label:'Use the exact capability',baseline:'Role name used for a capability',candidate:'report:write required'},
  {label:'Keep explicit deny fallback',baseline:'Unclassified routes lack a known decision',candidate:'Unclassified routes denied'},
] as const
const expected=['Approved writer','Reader without write','Unclassified route'] as const
export function ConfigurationRevisionBench({report}:Props){
  const [staged,setStaged]=useState<string[]>([])
  const [notes,setNotes]=useState<Record<string,string>>({})
  function toggle(label:string){
    setStaged(staged.includes(label)?staged.filter(item=>item!==label):[...staged,label])
    setNotes({})
    report()
  }
  function verify(index:number){
    const note=index===0?staged.includes(changes[0].label)&&staged.includes(changes[1].label)?'Intended writer permitted':'Fixed writer still withheld':
      index===1?staged.includes(changes[1].label)?'Read-only identity refused':'Independent write capability unverified':
      staged.includes(changes[2].label)?'Unclassified route refused':'Explicit fallback evidence missing'
    const next={...notes,[expected[index]]:note}
    setNotes(next)
    report(staged.length===3&&expected.every(name=>name in next))
  }
  return <section className="engr config-revision" aria-label="Baseline and proposed rule revision">
    <h3>Review the repair as an explicit candidate.</h3>
    <p>Keep the inspected baseline in view. Stage the smallest corrections and verify both permitted and refused routes.</p>
    <div className="configuration-diff" aria-label="Baseline and candidate decision evidence">
      {changes.map(item=><div key={item.label}><small>{item.baseline}</small><button type="button" aria-pressed={staged.includes(item.label)}
        onClick={()=>toggle(item.label)}>{item.label}</button><strong>{staged.includes(item.label)?item.candidate:'Candidate unchanged'}</strong></div>)}
    </div>
    <div className="engr-controls">{expected.map((name,index)=><button type="button" key={name} onClick={()=>verify(index)}>{name}</button>)}</div>
    <dl className="configuration-observations">{expected.map(name=><div key={name}><dt>{name}</dt><dd>{notes[name]??'Awaiting candidate evidence'}</dd></div>)}</dl>
    <p className="engr-result" role="status">{Object.keys(notes).length}/3 current candidate checks.</p>
  </section>
}
const requirements=[
  {name:'Protected browser write', necessary:'Keep intent proof', positive:'Intended write succeeds', counter:'Missing proof refused'},
  {name:'Verified API request', necessary:'Use validated context', positive:'Verified principal accepted', counter:'Unverified evidence refused'},
  {name:'Trusted portal read', necessary:'Scope origin explicitly', positive:'Intended portal can read', counter:'Unlisted origin refused'},
] as const
export function ReleaseDecisionWorkbench({report}:Props){
  const [active,setActive]=useState(0)
  const [prepared,setPrepared]=useState<string[]>([])
  const [proofs,setProofs]=useState<string[]>([])
  const [feedback,setFeedback]=useState<string>()
  const request=requirements[active]
  function record(){
    if(!prepared.includes(request.necessary)){setFeedback('Hold this boundary. Its required control has no observed defense.');report();return}
    const next=[...new Set([...proofs,request.name])]
    setProofs(next)
    setFeedback(request.positive+' · '+request.counter+'.')
    report(next.length===requirements.length)
  }
  return <section className="engr release-decision" aria-label="Protected release verification">
    <h3>Require a counterexample before approving the repair.</h3>
    <p>Install the retained controls for each boundary. Record the ordinary path and its negative check together.</p>
    <div className="engr-controls">{requirements.map(({name},index)=><button key={name} type="button" aria-pressed={active===index}
      onClick={()=>{setActive(index);setFeedback(undefined);report()}}>{name}</button>)}</div>
    <div className="engr-sheet"><small>Required control</small><div className="engr-controls"><button type="button" aria-pressed={prepared.includes(request.necessary)}
      onClick={()=>{setPrepared(prepared.includes(request.necessary)?prepared.filter(name=>name!==request.necessary):[...prepared,request.necessary]);
        setProofs(proofs.filter(name=>name!==request.name));setFeedback(undefined);report()}}>{request.necessary}</button>
      <button type="button" onClick={record}>Compare both outcomes</button></div></div>
    <p className="engr-result" role="status">{feedback??'Choose a boundary and get direct evidence for its required behavior.'} {proofs.length}/3 verified.</p>
  </section>
}
