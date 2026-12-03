import { useState } from 'react'
import { BookOpen, Braces, FileCheck2, GitBranch, TestTube2 } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './finale-workshops.css'

type Activity = { report: ReportActivity }
const zones = ['Tracked source', 'Tracked documentation', 'Private local storage']
const files = [
  ['src/test/java', zones[0], 'Reproducible checks belong alongside source.'],
  ['docs/modules/01/summary.md', zones[1], 'Track the sanitized summary and its stated evidence.'],
  ['.env.local', zones[2], 'Keep credentials outside tracked history.'],
  ['Private debugging notes', zones[2], 'Store personal observations separately from shared explanations.'],
] as const

export function RepositoryExplorer({ report }: Activity) {
  const [placements, setPlacements] = useState<Record<string,string>>({})
  const [reviewed, setReviewed] = useState(false)
  const correct = files.every(([name, target]) => placements[name] === target)
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-repo-tree">
    <LabHeading label="Repository workbench" title="Place each artifact before sharing Report Ledger">
      A teammate must reproduce the project without receiving private notes or local credentials. Assign each artifact to a destination, then inspect the result.
    </LabHeading>
    <div className="finale-grid">{files.map(([name, target, why]) => <label key={name}>{name}
      <select value={placements[name] ?? ''} onChange={event => {
        setPlacements({ ...placements, [name]: event.currentTarget.value }); setReviewed(false); report()
      }}><option value="">Choose a destination</option>{zones.map(zone => <option key={zone}>{zone}</option>)}</select>
      {reviewed && <small>{placements[name] === target ? 'Correct. ' : 'Review. '}{why}</small>}
    </label>)}</div>
    <button type="button" className="primary-button" onClick={() => { setReviewed(true); report(correct) }}>Inspect file placement</button>
    {reviewed && <Feedback title={correct ? 'Repository boundaries verified' : 'Review the artifact boundaries'} tone={correct ? 'trusted' : 'pending'}>
      Tracked artifacts describe the project. Private local inputs and raw notes have a separate storage boundary.
    </Feedback>}
  </div>
}

const workflow = [
  { id:'study', label:'Study the behavior', icon:BookOpen, evidence:'Expected behavior and security boundary' },
  { id:'code', label:'Implement a small change', icon:Braces, evidence:'Reviewable source diff' },
  { id:'debug', label:'Debug a failing case', icon:GitBranch, evidence:'Observed cause and corrected hypothesis' },
  { id:'test', label:'Run the targeted tests', icon:TestTube2, evidence:'Passing positive and negative cases' },
  { id:'review', label:'Document and review', icon:FileCheck2, evidence:'Updated claims tied to test results' },
]
export function LearningSequence({ report }: Activity) {
  const [path, setPath] = useState<string[]>([])
  const [hint, setHint] = useState('')
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-repo-sequence">
    <LabHeading label="Evidence sequence" title="Build a reviewable learning loop">
      Start from an unfamiliar endpoint with a known failing test fixture. Assemble the handoff in the order that supplies each next step with evidence.
    </LabHeading>
    <TechnicalPath label="Learning loop" nodes={workflow.map((step, index) => ({
      ...step, value:path.includes(step.id) ? step.evidence : index === path.length ? 'Awaiting action' : 'Pending',
      tone:path.includes(step.id) ? 'trusted' : 'quiet',
    }))}/>
    <div className="mx-switcher" role="group" aria-label="Workflow actions">{workflow.map(step =>
      <button key={step.id} type="button" disabled={path.includes(step.id)} onClick={() => {
        if(step.id !== workflow[path.length]?.id) { setHint('First supply ' + workflow[path.length].label.toLowerCase() + ' evidence.'); report(false); return }
        const next = [...path, step.id]
        setPath(next); setHint(step.evidence); report(next.length === workflow.length)
      }}>{step.label}</button>)}</div>
    {hint && <Feedback title={path.length === workflow.length ? 'Learning loop assembled' : 'Workflow evidence'} tone={path.length === workflow.length ? 'trusted' : 'pending'}>{hint}</Feedback>}
    <button type="button" className="secondary-button" onClick={() => { setPath([]); setHint(''); report() }}>Clear sequence</button>
  </div>
}

const records = [
  { id:'readme', label:'README claim', claim:'Authentication is production ready.', fact:'The project starts locally. Authentication remains planned.', why:'A startup result supports setup instructions only.' },
  { id:'template', label:'Lesson template', claim:'JWT chapter done.', fact:'Record a prediction, test command, observed result and open question.', why:'A reusable template gives future conclusions a reproducible basis.' },
  { id:'architecture', label:'Architecture record', claim:'All external calls are protected.', fact:'Document components, trust boundaries and planned verification separately.', why:'Record runtime evidence separately from planned behavior.' },
] as const
export function DocumentationClaims({ report }: Activity) {
  const [id, setId] = useState<(typeof records)[number]['id']>('readme')
  const [replacement, setReplacement] = useState('')
  const [result, setResult] = useState<boolean>()
  const [checked, setChecked] = useState<string[]>([])
  const row = records.find(record => record.id === id)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-repo-docs">
    <LabHeading label="Evidence editor" title="Revise a claim to fit the evidence">Compare the draft claim with the available local evidence. Repair each of the three documents.</LabHeading>
    <Switcher label="Document to review" options={records} value={id} onChange={next => { setId(next); setReplacement(''); setResult(undefined); report() }}/>
    <p><strong>Draft:</strong> {row.claim}</p>
    <div className="finale-grid">
      <label>Evidence-backed revision <select value={replacement} onChange={event => {
        setReplacement(event.currentTarget.value); setResult(undefined); report()
      }}><option value="">Choose a revision</option><option>{row.claim}</option>
        {records.map(record => <option key={record.id}>{record.fact}</option>)}</select></label>
    </div>
    <button type="button" className="primary-button" onClick={() => {
      const correct = replacement === row.fact
      const next = correct ? [...new Set([...checked, id])] : checked
      setChecked(next); setResult(correct); report(correct && next.length === records.length)
    }}>Verify revised claim</button>
    {result !== undefined && <Feedback title={result ? 'Claim grounded in evidence' : 'The revision needs stronger evidence'} tone={result ? 'trusted' : 'pending'}>{row.why}</Feedback>}
  </div>
}

export function GitMilestone({ report }: Activity) {
  const [refs, setRefs] = useState({ local:'r1', remote:'r1', tag:'Unassigned' })
  const [tested, setTested] = useState(false)
  const [message, setMessage] = useState('')
  const [denied, setDenied] = useState(false)
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-repo-git">
    <LabHeading label="Reference simulator" title="Publish and tag the verified commit">A specific commit message documents a reproducible change. Inspect how the local branch, remote branch and tag move. All references are fictional.</LabHeading>
    <label>Commit message <select value={message} onChange={event => { setMessage(event.currentTarget.value); report() }}>
      <option value="">Choose a message</option><option>updates</option><option>test: cover missing credentials</option>
    </select></label>
    <TechnicalPath label="Git references" nodes={[
      { id:'local', label:'Local branch', value:refs.local, icon:Braces, tone:'identity' },
      { id:'remote', label:'Remote branch', value:refs.remote, icon:GitBranch, tone:'identity' },
      { id:'tag', label:'Module tag', value:refs.tag, icon:FileCheck2, tone:refs.tag === 'r2' ? 'trusted' : 'quiet' },
    ]}/>
    <div className="mx-switcher" role="group" aria-label="Simulated Git operations">
      <button type="button" disabled={refs.local === 'r2'} onClick={() => {
        if(message === 'test: cover missing credentials') { setRefs({ ...refs, local:'r2' }); setDenied(false) } else setDenied(true)
        report(false)
      }}>Create local commit</button>
      <button type="button" disabled={refs.local !== 'r2' || tested} onClick={() => { setTested(true); setDenied(false); report() }}>Inspect test evidence for r2</button>
      <button type="button" disabled={refs.remote === refs.local} onClick={() => { setRefs({ ...refs, remote:refs.local }); setDenied(false); report(tested && refs.tag === 'r2') }}>Push branch</button>
      <button type="button" onClick={() => {
        if(!tested) { setDenied(true); report(false); return }
        setRefs({ ...refs, tag:refs.local }); setDenied(false); report(refs.remote === 'r2')
      }}>Tag verified module locally</button>
    </div>
    {denied && <Feedback title="Reference unchanged" tone="pending">Choose a meaningful commit message and inspect evidence for r2 before tagging.</Feedback>}
    {!denied && tested && <Feedback title={refs.remote === 'r2' && refs.tag === 'r2' ? 'Verified branch and local tag recorded' : 'Test evidence covers r2'} tone="trusted">The branch push and local tag update different references. Publishing a tag would require a separate decision.</Feedback>}
  </div>
}

const scenarios = [
  { id:'private', label:'Raw notes contain local configuration', action:'Extract a sanitized reproduction', reason:'Private inputs stay local while the shared documentation remains reproducible.' },
  { id:'missing', label:'The repository has no negative tests', action:'Run and record a denied case', reason:'A passing negative case supplies evidence for the claimed boundary.' },
  { id:'ready', label:'All required checks passed for r2', action:'Record the tested revision', reason:'The handoff ties claims to the exact revision verified.' },
] as const
const handoffActions = scenarios.map(row => row.action)
export function RepositoryHandoff({ report }: Activity) {
  const [id, setId] = useState<(typeof scenarios)[number]['id']>('private')
  const [action, setAction] = useState('')
  const [result, setResult] = useState<boolean>()
  const [solved, setSolved] = useState<string[]>([])
  const row = scenarios.find(item => item.id === id)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-repo-final">
    <LabHeading label="Repository handoff" title="Approve a reproducible learning repository">Resolve a privacy problem, a missing test and a revision handoff. Each needs its own decision.</LabHeading>
    <Switcher label="Review case" options={scenarios} value={id} onChange={next => { setId(next); setAction(''); setResult(undefined); report() }}/>
    <label>Handoff decision <select value={action} onChange={event => { setAction(event.currentTarget.value); setResult(undefined); report() }}>
      <option value="">Choose the next action</option>{handoffActions.map(value => <option key={value}>{value}</option>)}</select></label>
    <button type="button" className="primary-button" onClick={() => {
      const correct = action === row.action
      const next = correct ? [...new Set([...solved, id])] : solved
      setResult(correct); setSolved(next); report(correct && next.length === scenarios.length)
    }}>Review handoff</button>
    {result !== undefined && <Feedback title={result ? 'Handoff decision verified' : 'Handoff needs a different action'} tone={result ? 'trusted' : 'pending'}>{row.reason}</Feedback>}
  </div>
}
