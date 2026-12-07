
import { useState, type ReactNode } from 'react'
import { ArrowRight, BookOpen, FileCode2, FileText, FlaskConical, Folder, GitCommitHorizontal, LockKeyhole, Tag } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './repository-press.css'

type Mission = { report: ReportActivity }
type FileState = 'untracked' | 'tracked · modified' | 'tracked · clean' | 'ignored' | 'staged'
const artifacts = [
  { name:'README.md', detail:'Start here: a clone, the build command and links to evidence.', kind:'doc', state:'tracked · modified', share:true },
  { name:'curriculum/ROADMAP.md', detail:'The full sequence, with work still to do visible.', kind:'doc', state:'untracked', share:true },
  { name:'docs/LESSON_TEMPLATE.md', detail:'An observation, a revision and the check that supports it.', kind:'doc', state:'untracked', share:true },
  { name:'docs/ARCHITECTURE.md', detail:'Application, database, user-facing boundary.', kind:'doc', state:'untracked', share:true },
  { name:'src/main/java/ledger/App.java', detail:'Source belongs to the reviewed candidate.', kind:'java', state:'tracked · clean', share:true },
  { name:'src/test/resources/local-fixture.sql', detail:'Deterministic, fictional test data.', kind:'test', state:'untracked', share:true },
  { name:'.env.example', detail:'Share configuration names and placeholder values.', kind:'doc', state:'untracked', share:true },
  { name:'.local/modules/00/notes.md', detail:'Personal observations never intended for the shared tree.', kind:'private', state:'untracked', share:false },
] as const
const icon = { doc:FileText, java:FileCode2, test:FlaskConical, private:LockKeyhole }

function Scene({ id, label, title, children }: { id:string; label:string; title:string; children:ReactNode }) {
  return <div className="repo-press" data-press={id}>
    <header className="rp-intro"><span>{label}</span><h3>{title}</h3></header>{children}
  </div>
}

export function IndexWorkshop({ report }: Mission) {
  const [selected, select] = useState(0)
  const [states, change] = useState<FileState[]>(()=>artifacts.map(file=>file.state))
  const [message, feedback] = useState('Inspect an artifact. Stage the public material and keep private notes out of the candidate.')
  const file = artifacts[selected]
  const staged = states.filter(state=>state==='staged').length
  function act(i:number, action:'stage'|'ignore'|'return') {
    const target = artifacts[i]
    if(!target || target.state==='tracked · clean') return
    if (action==='stage' && states[i]==='ignored') {
      feedback('The local exclusion keeps ' + target.name + ' out of normal staging.')
      report()
      return
    }
    if (action==='ignore' && target.state!=='untracked') {
      feedback(target.name + ' is tracked already. An ignore rule does not remove it from the index.')
      report()
      return
    }
    const next = states.map((state,j)=>j===i ? action==='return' ? target.state : action==='ignore' ? 'ignored' : 'staged' : state)
    change(next)
    feedback(target.name + (action==='stage' ? ' entered the candidate index.' : action==='ignore' ? ' stays local.' : ' returned to its original state.'))
    report()
  }
  function preview(){
    const unsafe = artifacts.find((item,i)=>!item.share && states[i]==='staged')
    const missing = artifacts.find((item,i)=>item.share && states[i]!=='staged' && states[i]!=='tracked · clean')
    const ignored = states.at(-1)==='ignored'
    feedback(unsafe ? unsafe.name + ' would ship. Return it from the index and keep it local.'
      : missing ? missing.name + ' is absent from the candidate or still on the previous revision.'
        : ignored ? 'A clean snapshot: reviewed artifacts are accounted for and personal notes stay local.'
          : 'The candidate has the shared files. Add a local exclusion before handoff.')
    report(!unsafe && !missing && ignored)
  }
  return <Scene id="index" label="Working tree → index" title="What would the next commit contain?">
    <p className="rp-lead">Arrange the files that a colleague can recover from the next snapshot. Drag a file to the index or use its staging button.</p>
    <div className="rp-files">
      <section aria-label="Working tree"><h4><Folder size={16}/> Working tree</h4>
        <ul>{artifacts.map((item,i)=>{
          const Icon=icon[item.kind]
          return <li key={item.name}><button type="button" draggable={states[i]!=='tracked · clean'} onDragStart={event=>event.dataTransfer.setData('text/plain',String(i))}
            className="rp-file" onClick={()=>select(i)} aria-pressed={i===selected}><Icon size={16} aria-hidden="true"/><code>{item.name}</code><small>{states[i]}</small></button></li>
        })}</ul>
      </section>
      <section className="rp-index" aria-label="Candidate index" onDragOver={event=>event.preventDefault()} onDrop={event=>{
        event.preventDefault()
        const value=event.dataTransfer.getData('text/plain')
        if(/^[0-7]$/.test(value))act(Number(value),'stage')
      }}>
        <h4><GitCommitHorizontal size={16}/> Index <small>{staged} staged</small></h4>
        <ol>{artifacts.filter((_,i)=>states[i]==='staged').map(item=><li key={item.name}><code>{item.name}</code></li>)}</ol>
        {!staged && <p>Drop a changed file here.</p>}
        <div className="rp-file-detail"><strong>{file.name}</strong><p>{file.detail}</p><div className="rp-actions">
          <button type="button" onClick={()=>act(selected,'stage')} disabled={states[selected]==='tracked · clean'||states[selected]==='staged'||states[selected]==='ignored'}>Stage selected file</button>
          {states[selected]==='untracked' && <button type="button" onClick={()=>act(selected,'ignore')}>Ignore selected file</button>}
          {(states[selected]==='staged'||states[selected]==='ignored') && <button type="button" onClick={()=>act(selected,'return')}>Return to working tree</button>}
        </div></div>
      </section>
    </div>
    <div className="rp-actions"><button type="button" className="rp-primary" onClick={preview}>Open candidate snapshot <ArrowRight size={16}/></button></div>
    <p className="rp-result" role="status">{message}</p>
  </Scene>
}

export function EvidenceDiary({ report }: Mission) {
  const [revision, setRevision] = useState(1)
  const [success, setSuccess] = useState<number>()
  const [denial, setDenial] = useState<number>()
  const [observedUnexpected, sawUnexpected] = useState(false)
  const [note, setNote] = useState('')
  return <Scene id="diary" label="Plan → observed behavior" title="Can a checked topic support this claim?">
    <p className="rp-lead">The Roadmap names the boundary to learn. The current source and two observed responses determine what your note can say.</p>
    <div className="rp-journal">
      <div><span>Study objective</span><strong>Restrict an export to the approved role</strong></div>
      <div><span>Change under test</span><strong>r{revision} · {revision===1?'Public export':'Require the fixture role'}</strong>
        <button type="button" onClick={()=>{setRevision(revision+1);setNote('The source changed. Earlier results keep their revision and cannot support the new one.');report()}}>Record a protected route change</button></div>
      <div><span>Evidence log</span><div className="rp-actions">
        <button type="button" onClick={()=>{setSuccess(revision);setNote('Approved request returned 200.');report()}}>Exercise approved request</button>
        <button type="button" onClick={()=>{setDenial(revision);if(revision===1)sawUnexpected(true);setNote(revision===1?'Unexpected 200. The route admitted an anonymous request.':'Anonymous request stopped with 401.');report()}}>Exercise anonymous request</button>
      </div>
      <ul><li>{success===undefined?'Approved request pending':'Approved · 200 at r'+success+(success===revision?'':' · stale')}</li>
        <li>{denial===undefined?'Anonymous request pending':'Anonymous · '+(denial===1?'200':'401')+' at r'+denial+(denial===revision?'':' · stale')}</li></ul></div>
    </div>
    <button type="button" className="rp-primary" onClick={()=>{
      const valid=revision>1&&success===revision&&denial===revision&&observedUnexpected
      setNote(valid?'Note saved for the exercise: the corrected revision passed both checks. This evidence does not change official checklist progress.':
        'The note needs the original counterexample and both observations from the corrected revision.')
      report(valid)
    }}>Bind observations to the lesson note</button>
    <p className="rp-result" role="status">{note || 'Compare both requests before deciding what your note can claim.'}</p>
  </Scene>
}

const proofs = [
  { name:'Test report', evidence:'Revision e18 · 3 tests passed · liveness only' },
  { name:'Architecture record', evidence:'Edge: browser → application → PostgreSQL' },
  { name:'Lesson trace', evidence:'Objective → change → command → observation → next check' },
] as const
export function DocumentationProof({ report }: Mission) {
  const [examined, mark] = useState<number[]>([])
  const [applied, apply] = useState(false)
  const [message, setMessage] = useState('Open an evidence source to see which document it can support.')
  return <Scene id="publication" label="Edit the claim" title="Three passing tests. What can the README say?">
    <div className="rp-proof">
      <div className="rp-paper"><BookOpen size={23}/><h4>README.md · verification</h4>
        <div className="rp-diff"><del>− Security complete. All protected behavior verified.</del><ins>+ e18 passed three liveness tests. Access policy is still to verify.</ins></div>
        <p className="rp-document-line"><strong>Working copy</strong> · {applied ? 'e18 passed three liveness tests. Access policy is still to verify.' : 'Security complete. All protected behavior verified.'}</p>
        <button type="button" onClick={()=>{
          if (!examined.includes(0)) {setMessage('Inspect the test report before applying the hunk.');report();return}
          apply(!applied);setMessage(applied?'The old claim was restored.':'The README now matches the test report’s revision and scope.');report()
        }}>{applied?'Revert the evidence-backed line':'Apply the evidence-backed line'}</button></div>
      <div className="rp-proof-index">{proofs.map((proof,i)=><details key={proof.name} onToggle={event=>{
        if(event.currentTarget.open)mark(previous=>previous.includes(i)?previous:[...previous,i])
      }}><summary>{proof.name}</summary><p>{proof.evidence}</p></details>)}</div>
    </div>
    <button type="button" className="rp-primary" onClick={()=>{
      const valid=applied&&examined.length===proofs.length
      setMessage(valid?'The dashboard, architecture record and lesson trace now make three distinct, reviewable claims.':'Apply the bounded claim and inspect both companion documents before recording the review.')
      report(valid)
    }}>Record document review</button>
    <p className="rp-result" role="status">{message}</p>
  </Scene>
}

export function ReferenceRail({ report }: Mission) {
  const [head, setHead] = useState(0)
  const [remote, setRemote] = useState(0)
  const [tag, setTag] = useState<number>()
  const [remoteTag, setRemoteTag] = useState<number>()
  const [selected, select] = useState(0)
  const [message, setMessage] = useState('A topic is ready for review at r2. Move the references separately and inspect what the remote has.')
  const revisions = ['r0 · Bootstrap','r1 · Add roadmap','r2 · Verify baseline']
  function say(text:string) {setMessage(text);report()}
  return <Scene id="refs" label="Publication rail" title="A commit, a branch and a milestone tag">
    <div className="rp-rail" aria-label="Commit history">{revisions.slice(0,head+1).map((title,i)=><div key={title}>
      <button type="button" className="rp-commit" aria-pressed={selected===i} onClick={()=>select(i)}><GitCommitHorizontal size={18}/>{title}</button>
      <small>{[head===i?'HEAD → main':'',remote===i?'origin/main':'',tag===i?'module-00':'',remoteTag===i?'remote tag':''].filter(Boolean).join(' · ') || 'Historical commit'}</small>
    </div>)}</div>
    <p className="rp-lead"><strong>{revisions[selected]}</strong> · {selected===2?'Reviewed behavior recorded for this revision.':'This revision does not contain the reviewed baseline.'}</p>
    <div className="rp-actions">
      <button type="button" disabled={head===2} onClick={()=>{setHead(head+1);select(head+1);say('Committed locally. The remote branch did not move.')}}>Commit next change</button>
      <button type="button" onClick={()=>{setRemote(head);say('Published main. The remote tag is unchanged in this simulation.')}}>Push main</button>
      <button type="button" disabled={remoteTag!==undefined} onClick={()=>{setTag(selected);say('Local milestone label now points to r'+selected+'.')}}>Tag selected commit</button>
      <button type="button" onClick={()=>{
        if(tag!==2||remote!==2){say('Keep the tag local until it points to r2 and the branch is published.');return}
        setRemoteTag(tag);setMessage('The remote has the reviewed r2 commit and its separate milestone tag.');report(true)
      }}>Publish milestone tag</button>
    </div>
    <p className="rp-result" role="status">{message}</p>
  </Scene>
}

export function ReceivingDesk({ report }: Mission) {
  const [privacy, keepLocal] = useState(false)
  const [runbook, addRunbook] = useState(false)
  const [claim, editClaim] = useState(false)
  const [version, setVersion] = useState(0)
  const [remote, publish] = useState<number>()
  const [tag, placeTag] = useState<number>()
  const [compared, compare] = useState(false)
  const [message, setMessage] = useState('A reviewer was sent module-00. Open the remote handoff to see what they actually receive.')
  function dirty(update:()=>void) {update();setMessage('Working tree changed. The remote snapshot is unchanged.');report()}
  return <Scene id="receiving" label="Remote receiver · new repository" title="Open the handoff as the next engineer">
    <div className="rp-shipping">
      <div className="rp-card"><span>Author workspace</span><h4>Prepare a candidate</h4>
        <button type="button" aria-pressed={privacy} onClick={()=>dirty(()=>keepLocal(!privacy))}><LockKeyhole size={17}/> {privacy?'Local notes excluded':'Exclude local notes'}</button>
        <button type="button" aria-pressed={runbook} onClick={()=>dirty(()=>addRunbook(!runbook))}><FileText size={17}/> {runbook?'Runbook staged':'Include missing runbook'}</button>
        <button type="button" aria-pressed={claim} onClick={()=>dirty(()=>editClaim(!claim))}><BookOpen size={17}/> {claim?'Claim limited to verified scope':'Replace unsupported README claim'}</button>
      </div>
      <div className="rp-card rp-remote"><span>Reviewer sees</span><h4>Remote refs</h4><code>main → {remote ? 'candidate-'+remote : 'draft-0'}</code><code>module-00-rc1 → prior-baseline</code><code>module-00 → {tag ? 'candidate-'+tag : 'not published'}</code>
        <p>{remote ? 'RUNBOOK.md included · README limits the claim · local notes absent' : 'RUNBOOK.md missing · README claims full verification · local note included in this fictional sample'}</p>
        <button type="button" onClick={()=>{
          compare(true)
          const valid=remote!==undefined&&tag===remote
          setMessage(valid?'Clone reproduced. Main and the module tag point to the same reviewed snapshot, with safe artifacts and bounded claims.':
            'The received milestone still resolves to a different revision. Inspect the remote refs and publish the corrected candidate and tag.')
          report(valid)
        }}>Open remote handoff <ArrowRight size={16}/></button>
      </div>
    </div>
    <div className="rp-actions"><button type="button" onClick={()=>{
      if(!privacy||!runbook||!claim){setMessage('Candidate held. The clone would be missing a runbook, expose local notes or overstate results.');report();return}
      const next=version+1
      setVersion(next);publish(next);setMessage('The reviewed candidate is on main. The milestone pointer still needs review.');report()
    }}>Publish corrected snapshot</button>
    <button type="button" onClick={()=>{
      if(!compared||!remote){setMessage('Inspect the remote handoff and publish a reviewed snapshot before proposing a replacement milestone.');report();return}
      placeTag(remote);setMessage('Published the verified milestone separately. The old release-candidate tag is still available. Open the handoff again.');report()
    }}><Tag size={16}/> Publish corrected milestone</button></div>
    <p className="rp-result" role="status">{message}</p>
  </Scene>
}
