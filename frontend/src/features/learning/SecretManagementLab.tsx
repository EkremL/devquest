import { useState } from 'react'
import { Database, Fingerprint, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './secret-management-lab.css'

type Activity = { report: ReportActivity }
const envs = [{ id:'dev', label:'Development' }, { id:'prod', label:'Production' }] as const
const sources = [{ id:'env', label:'Local process environment' }, { id:'file', label:'Versioned configuration' }, { id:'manager', label:'Managed production reference' }] as const
export function SecretSources({ report }: Activity) {
  const [environment, setEnvironment] = useState<'dev' | 'prod'>('dev')
  const [source, setSource] = useState<(typeof sources)[number]['id']>('file')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const allowed = (environment === 'dev' && source === 'env') || (environment === 'prod' && source === 'manager')
  function change() { setChecked(false); report() }
  return <div className="mx-canvas browser-boundary-lab secrets-lab" data-work="secret-sources">
    <LabHeading label="Configuration workbench" title="One artifact, separate secret custody">
      Route the development and production configuration through their approved sources. In this fixture, tracked configuration carries references and ordinary settings only.
    </LabHeading>
    <Switcher label="Deployed environment" value={environment} options={envs} onChange={next => { setEnvironment(next); change() }}/>
    <Switcher label="Runtime source" value={source} options={sources} onChange={next => { setSource(next); change() }}/>
    <TechnicalPath label="Configuration and secret resolution" nodes={[
      { id:'template', label:'Packaged configuration', value:'Property name and reference only', icon:Database, tone:'identity' },
      { id:'provider', label:'Runtime source', value:sources.find(item => item.id === source)!.label, icon:LockKeyhole, tone:'pending', boundary:true },
      { id:'startup', label:'Application startup', value:!checked ? 'Awaiting check' : allowed ? 'Approved source' : 'Use environment policy', icon:ShieldCheck, tone:!checked ? 'quiet' : allowed ? 'trusted' : 'rejected' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const next = allowed ? [...new Set([...seen, environment])] : seen
      setSeen(next); setChecked(true); report(next.length === envs.length)
    }}>Validate runtime source</button>
    {checked && <Feedback title={allowed ? 'Source approved for this environment' : 'Source rejected by this policy'} tone={allowed ? 'trusted' : 'rejected'}>
      {source === 'file' ? 'Track the schema and placeholders. Obtain values through a protected runtime source.' : allowed
        ? 'The app receives only its environment-specific material, without printing it or placing it in the artifact.' : 'The development and production identities and sources are intentionally separate.'}
    </Feedback>}
  </div>
}

const roles = [{ id:'runtime', label:'Production signer' }, { id:'operator', label:'Rotation operator' }, { id:'dev', label:'Development identity' }] as const
const operations = [
  { id:'sign', label:'Use production signing operation', allowed:'runtime' },
  { id:'rotate', label:'Request approved rotation', allowed:'operator' },
  { id:'export', label:'Export production private key', allowed:'' },
] as const
export function SecretAccess({ report }: Activity) {
  const [role, setRole] = useState<(typeof roles)[number]['id']>('runtime')
  const [seen, setSeen] = useState<string[]>([])
  const [decision, setDecision] = useState<{ id: string; allowed: boolean }>()
  return <div className="mx-canvas browser-boundary-lab secrets-lab" data-work="secret-access">
    <LabHeading label="Permission probe" title="Give a workload the ability to sign without handing it the key">
      Test the signing and export permissions of the production workload, rotation of the operator, and production signing from development. The key is configured as non-exportable.
    </LabHeading>
    <Switcher label="Workload or operator identity" value={role} options={roles} onChange={next => { setRole(next); setDecision(undefined); report() }}/>
    <ul className="secret-permissions" aria-label="Production key operations">
      {operations.map(op => <li key={op.id}><button type="button" className="secondary-button" onClick={() => {
        const next = [...new Set([...seen, role + ':' + op.id])]
        setSeen(next); setDecision({ id:op.id, allowed:role === op.allowed })
        report(['runtime:sign','runtime:export','operator:rotate','dev:sign'].every(item => next.includes(item)))
      }}>{op.label}</button><span>{!decision || decision.id !== op.id ? 'Ready to inspect' : decision.allowed ? 'Permitted' : 'Denied'}</span></li>)}
    </ul>
    {decision && <Feedback title={decision.allowed ? 'Operation inside the role boundary' : 'Operation outside the role boundary'} tone={decision.allowed ? 'trusted' : 'rejected'}>
      {decision.id === 'export' ? 'The key service can use the private key without exporting it.' : decision.id === 'rotate'
        ? 'Rotation is a separately authorized operation with approval and audit.' : 'Only the designated production workload can use this production signer.'}
    </Feedback>}
  </div>
}

const versions = [{ id:'previous', label:'Previous signature fixture' }, { id:'next', label:'New signature fixture' }] as const
const rotationSteps = ['Known key only', 'Publish new public verification key', 'Switch signer to new key', 'Retire old verification key after drain']
export function SigningRotation({ report }: Activity) {
  const [stage, setStage] = useState(0)
  const [kind, setKind] = useState<'previous' | 'next'>('previous')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const accepts = kind === 'previous' ? stage < 3 : stage >= 1
  return <div className="mx-canvas browser-boundary-lab secrets-lab" data-work="secret-rotation">
    <LabHeading label="Version timeline" title="Publish verification material before switching signers">
      Verify the new fixture before publication, both fixtures during the signing transition, and both after the old artifacts drain. This models planned rotation with no compromise.
    </LabHeading>
    <ol className="issuer-timeline secret-rotation" aria-label="Rotation phases">{rotationSteps.map((label,index) =>
      <li key={label} data-event={stage >= index}><strong>{index + 1}</strong><span>{label}</span></li>)}</ol>
    <Switcher label="Signature verification fixture" value={kind} options={versions} onChange={next => { setKind(next); setChecked(false); report() }}/>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={stage === 3} onClick={() => {
        setStage(stage + 1); setChecked(false); report()
      }}>Advance planned rotation</button>
      <button type="button" className="secondary-button" disabled={stage === 0} onClick={() => {
        setStage(0); setChecked(false); report()
      }}>Restart rotation timeline</button>
      <button type="button" className="primary-button" onClick={() => {
        const next = [...new Set([...seen, stage + ':' + kind])]
        setSeen(next); setChecked(true); report(['0:next','2:previous','2:next','3:previous','3:next'].every(item => next.includes(item)))
      }}>Check verification key</button>
    </div>
    {checked && <Feedback title={accepts ? 'Verification key is available' : 'Verification key is unavailable'} tone={accepts ? 'trusted' : 'pending'}>
      {accepts ? 'The verifier has the public key for this hypothetical signature. Actual signatures and artifact validity still require verification.'
        : stage === 0 ? 'The new public key has yet to arrive. Do not switch signing until verifiers are ready.' : 'The old artifacts drained under this planned policy. The retired version is no longer trusted.'}
    </Feedback>}
  </div>
}

const evidence = [{ id:'local', label:'Local file only' }, { id:'history', label:'Committed fixture' }] as const
export function RepositoryBoundary({ report }: Activity) {
  const [scenario, setScenario] = useState<'local' | 'history'>('local')
  const [ignored, setIgnored] = useState(false)
  const [scan, setScan] = useState(false)
  const [contained, setContained] = useState(false)
  const [localChecked, setLocalChecked] = useState(false)
  const committed = scenario === 'history'
  return <div className="mx-canvas browser-boundary-lab secrets-lab" data-work="secret-repository">
    <LabHeading label="Repository incident" title="Distinguish a local file from committed exposure">
      Add an ignore rule and scan the two fixture histories. If the committed fixture raises an alert, contain the exposure before reviewing history cleanup.
    </LabHeading>
    <Switcher label="Repository fixture" value={scenario} options={evidence} onChange={next => {
      setScenario(next); setIgnored(false); setScan(false); setContained(false); report()
    }}/>
    <div className="lifetime-actions">
      <button className="secondary-button" type="button" disabled={ignored} onClick={() => { setIgnored(true); setScan(false); report() }}>Add ignore rule</button>
      <button className="primary-button" type="button" onClick={() => {
        setScan(true)
        const checked = localChecked || (ignored && !committed)
        setLocalChecked(checked); report(checked && contained)
      }}>Scan fictional history</button>
      {committed && scan && <button className="secondary-button" type="button" disabled={contained} onClick={() => { setContained(true); report(localChecked) }}>Revoke exposed fixture and replace it</button>}
    </div>
    <TechnicalPath label="Working directory and history boundary" nodes={[
      { id:'files', label:'Local config', value:ignored ? 'Ignore rule present' : 'No ignore rule', icon:Database, tone:ignored ? 'trusted' : 'pending' },
      { id:'history', label:'Git history', value:!scan ? 'Awaiting scan' : committed ? 'Committed marker found' : 'Marker absent from history', icon:Fingerprint, tone:!scan ? 'quiet' : committed ? 'rejected' : 'trusted', boundary:true },
      { id:'contain', label:'Credential state', value:contained ? 'Exposed fixture revoked' : 'No containment action taken', icon:KeyRound, tone:contained ? 'trusted' : 'quiet' },
    ]}/>
    {scan && <Feedback title={contained ? 'Exposure contained in the model' : committed ? 'Ignore rule cannot remove history' : 'No committed marker found'} tone={committed && !contained ? 'rejected' : 'trusted'}>
      {contained ? 'Coordinate cleanup and audit the exposure window after revocation. The finding remains in the modeled history.'
        : committed ? 'An ignore rule affects candidate untracked files. The recorded commit remains. Replace the value and revoke the old one first.'
        : 'The fixture is local only. Keep it outside Git and use secret scanning as an independent check.'}
    </Feedback>}
  </div>
}

const controls = [
  { id:'environment', label:'Separate production identity and reference', failure:'Startup resolves unapproved environment material' },
  { id:'key', label:'Restrict production key to sign-only use', failure:'Signing custody is too broad' },
  { id:'gate', label:'Block commits with a verified secret finding', failure:'No release scan gate' },
  { id:'audit', label:'Audit denied access and approved rotation', failure:'Operator actions lack evidence' },
] as const
export function SecretRelease({ report }: Activity) {
  const [enabled, setEnabled] = useState<string[]>([])
  const [tested, setTested] = useState(false)
  const missing = controls.find(item => !enabled.includes(item.id))
  return <div className="mx-canvas browser-boundary-lab secrets-lab" data-work="secret-final">
    <LabHeading label="Release control board" title="Make the key service ready for a production release">
      Set the four controls and check the deployment. The gate tests workload resolution, custody, source history and operational evidence.
    </LabHeading>
    <div className="boundary-controls">{controls.map(item => <label key={item.id}><input type="checkbox" checked={enabled.includes(item.id)} onChange={event => {
      setEnabled(event.target.checked ? [...enabled, item.id] : enabled.filter(id => id !== item.id))
      setTested(false); report()
    }}/>{item.label}</label>)}</div>
    <button type="button" className="primary-button" onClick={() => { setTested(true); report(!missing) }}>Run secret release checks</button>
    {tested && <Feedback title={missing ? missing.failure : 'Secret release checks passed'} tone={missing ? 'rejected' : 'trusted'}>
      {missing ? 'Fix this gate and rerun the review to expose the next missing control.' : 'Production resolves its own reference, the workload can sign through a restricted operation, scans gate release, and operational decisions are auditable.'}
    </Feedback>}
  </div>
}
