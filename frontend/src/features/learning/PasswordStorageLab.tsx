import { useState } from 'react'
import { ArrowRight, Database, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'

type Activity = { report: ReportActivity }
const saltCases = [{id:'fresh',label:'Independent salts'},{id:'reused',label:'Reused salt'}] as const

export function VerifierInspector({report}:Activity) {
  const [strategy,setStrategy]=useState<'fresh'|'reused'>('reused')
  const [trials,setTrials]=useState<string[]>([])
  const [shown,setShown]=useState(false)
  const distinct=strategy==='fresh'
  return <div className="mx-canvas ir-lab ir-password" data-work="password-verifiers">
    <LabHeading label="Verifier bench" title="Same input. Should both stored records match?">
      Both accounts use the same fictional phrase. Compare the records with a reused salt and with independent salts. These values are symbolic.
    </LabHeading>
    <Switcher label="Salt strategy" options={saltCases} value={strategy} onChange={id=>{setStrategy(id);setShown(false);report()}}/>
    <div className="ir-split" aria-label="Two independent verifier derivations">
      {['Iris','Ren'].map((name,i)=><div key={name} className="ir-derivation">
        <strong>{name}</strong><span>Fixture phrase</span><ArrowRight aria-hidden="true" size={16}/>
        <code>{i===1&&distinct?'salt B':'salt A'}</code><ArrowRight aria-hidden="true" size={16}/>
        <code>{shown?(i===1&&distinct?'verifier β':'verifier α'):'Pending'}</code>
      </div>)}
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...trials,strategy])]
      setTrials(next);setShown(true);report(next.length===saltCases.length)
    }}>Derive both records</button>
    {shown && <Feedback title={distinct?'Independent verifier records':'Identical verifier records'} tone={distinct?'trusted':'rejected'}>
      {distinct?'Changing the salt separates the outputs even when the raw inputs match. Each record keeps its salt.':
        'A deterministic derivation with the same input, salt and parameters produces the same output. Use fresh random salts.'}
    </Feedback>}
  </div>
}

const families=[{id:'bcrypt',label:'BCrypt'},{id:'argon2id',label:'Argon2id'},{id:'pbkdf2',label:'PBKDF2'}] as const
type Family = typeof families[number]['id']
const budget={
  bcrypt:{base:70,memory:0,control:'Log cost +1 approximately doubles the work.'},
  argon2id:{base:90,memory:32,control:'Memory per verification and execution passes are independent controls.'},
  pbkdf2:{base:55,memory:0,control:'Doubling the iteration count roughly doubles the repeated CPU work.'},
}
export function WorkBudget({report}:Activity) {
  const [family,setFamily]=useState<Family>('bcrypt')
  const [high,setHigh]=useState(false)
  const [parallel,setParallel]=useState(4)
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const latency=budget[family].base*(high?2:1)
  const memory=budget[family].memory*parallel
  const within=latency<=160&&memory<=128
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas ir-lab ir-password" data-work="password-budget">
    <LabHeading label="Capacity console" title="A stronger work factor still needs a capacity budget">
      Model each algorithm and deliberately exceed Argon2id’s 128 MiB budget. Timings are fictional planning inputs. Production values need measurement.
    </LabHeading>
    <Switcher label="Adaptive encoder" options={families} value={family} onChange={id=>{setFamily(id);clear()}}/>
    <div className="ir-split">
      <div className="ir-controls">
        <label><input type="checkbox" checked={high} onChange={e=>{setHigh(e.target.checked);clear()}}/> Double modeled work</label>
        <label>Concurrent verifications <output>{parallel}</output><input type="range" min="1" max="8" value={parallel}
          onChange={e=>{setParallel(Number(e.target.value));clear()}}/></label>
      </div>
      <dl className="ir-display"><div><dt>Per request</dt><dd>{latency} ms / 160 ms</dd></div>
        <div><dt>Modeled dedicated memory</dt><dd>{memory?memory+' MiB / 128 MiB':'No dedicated memory knob modeled'}</dd></div>
        <div><dt>Cost control</dt><dd>{budget[family].control}</dd></div></dl>
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,family,...(memory>128?['memory-over']:[])])]
      setSeen(next);setChecked(true);report(next.length===4)
    }}>Check capacity</button>
    {checked && <Feedback title={within?'Within the modeled budget':'Capacity budget exceeded'} tone={within?'trusted':'rejected'}>
      {memory>128?'The per-operation memory multiplies by active verifications.':latency>160?
        'The chosen work profile exceeds the modeled latency target.':'Validate this estimate with real latency, memory use and peak concurrency tests.'}
    </Feedback>}
  </div>
}

const formats=[{id:'legacy',label:'{legacy}'},{id:'current',label:'{current}'},{id:'unknown',label:'Unknown ID'}] as const
type Format=typeof formats[number]['id']
const proofs=[{id:'match',label:'Matching fixture'},{id:'wrong',label:'Wrong fixture'}] as const
export function UpgradeTrace({report}:Activity) {
  const [format,setFormat]=useState<Format>('legacy')
  const [proof,setProof]=useState<'match'|'wrong'>('match')
  const [reset,setReset]=useState(false)
  const [step,setStep]=useState(-1)
  const [seen,setSeen]=useState<string[]>([])
  const accepted=format!=='unknown'&&proof==='match'
  const upgrade=accepted&&format==='legacy'
  const resolution=!accepted?'No write':!upgrade?'Already current':reset?'Reset record preserved':'Conditional upgrade committed'
  const path = [
    {id:'record',label:'Read prefix',icon:Database,value:'{'+format+'}',tone:'identity'},
    {id:'verify',label:'Verify evidence',icon:Fingerprint,value:format==='unknown'?'Unknown reader':accepted?'Matches':'Mismatch',tone:accepted?'trusted':'rejected'},
    {id:'write',label:'Apply result',icon:ShieldCheck,value:resolution,tone:upgrade&&!reset?'trusted':'quiet'},
  ] as const
  function clear(){setStep(-1);report()}
  return <div className="mx-canvas ir-lab ir-password" data-work="password-upgrade">
    <LabHeading label="Upgrade trace" title="Which verifier should win after a concurrent reset?">
      Trace a legacy success, a failed comparison or unknown reader, and a verified legacy record replaced by a reset.
    </LabHeading>
    <Switcher label="Stored format" options={formats} value={format} onChange={id=>{setFormat(id);clear()}}/>
    <Switcher label="Fixture evidence" options={proofs} value={proof} onChange={id=>{setProof(id);clear()}}/>
    <label><input type="checkbox" checked={reset} onChange={e=>{setReset(e.target.checked);clear()}}/> Reset wins before the upgrade write</label>
    <TechnicalPath label="Read → verify → apply" nodes={path.map((node,i)=>i<=step?node:{...node,value:'Waiting',tone:'quiet'})}/>
    <button type="button" className="primary-button" disabled={step===2} onClick={()=>{
      const nextStep=step+1
      setStep(nextStep)
      const next=nextStep===2?[...new Set([...seen,resolution])]:seen
      setSeen(next);report(['No write','Conditional upgrade committed','Reset record preserved'].every(result=>next.includes(result)))
    }}>Advance verification</button>
    {step===2 && <Feedback title={resolution} tone={accepted?'trusted':'rejected'}>
      {!accepted?'The reader could not establish a valid match, so it never proposed a new record.':
        !upgrade?'The active encoder already writes this format.':reset?'The stored record no longer matches the verified version.':
          'The row still contains the record that was verified. The current encoder can replace it.'}
    </Feedback>}
  </div>
}

const channels=[{id:'match',label:'matches(raw, stored)'},{id:'encode',label:'Re-encode and compare'}] as const
export function VerificationBench({report}:Activity) {
  const [method,setMethod]=useState<'match'|'encode'>('encode')
  const [rawLog,setRawLog]=useState(true)
  const [tested,setTested]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas ir-lab ir-password" data-work="password-evidence">
    <LabHeading label="Diagnostic inspection" title="Fix a false rejection without exposing evidence">
      The fixed fixture password is correct. Compare both methods, then confirm successful verification with allowlisted telemetry.
    </LabHeading>
    <Switcher label="Comparison method" options={channels} value={method} onChange={id=>{setMethod(id);clear()}}/>
    <label><input type="checkbox" checked={rawLog} onChange={e=>{setRawLog(e.target.checked);clear()}}/> Include request body in tracing</label>
    <pre className="ir-code" aria-label="Fictional diagnostic preview">{rawLog?
      'trace=lab-07\nbody.password=[fixture secret crosses boundary]' :
      'trace=lab-07\ncategory=password-verification'}</pre>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...tested,method==='match'&&!rawLog?'safe':method])]
      setTested(next);setChecked(true);report(next.includes('encode')&&next.includes('safe'))
    }}>Run comparison</button>
    {checked && <Feedback title={method==='match'?'Fixture password verified':'Valid fixture rejected'} tone={method==='match'&&!rawLog?'trusted':'rejected'}>
      {method==='match'?'The stored salt and parameters drive verification.':'A newly generated salt changes the derived value.'}{' '}
      {rawLog?'The trace would expose a raw credential. Exclude the request body.':'The trace records only the correlation ID and category.'}
    </Feedback>}
  </div>
}

export function PasswordRollout({report}:Activity) {
  const [format,setFormat]=useState('bounded')
  const [rules,setRules]=useState('classes')
  const [migration,setMigration]=useState('rewrite')
  const [checked,setChecked]=useState(false)
  const failures = [
    format==='full'?'':'The long Unicode fixture exceeds the legacy byte limit.',
    rules==='length'?'':'The blocklisted fixture can pass a character-class rule.',
    migration==='verified'?'':'A bulk rewrite has no verified raw input and cannot preserve password compatibility.',
  ].filter(Boolean)
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas ir-lab ir-password" data-work="password-rollout">
    <LabHeading label="Release verification" title="Approve long Unicode passwords during migration">
      Repair the input boundary, acceptance policy and rollout path. The new format is tested against the full supported representation.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label>New verifier input<select value={format} onChange={e=>{setFormat(e.target.value);clear()}}>
        <option value="bounded">Legacy byte-limited format</option><option value="full">Tested full-input format</option>
      </select></label>
      <label>Acceptance policy<select value={rules} onChange={e=>{setRules(e.target.value);clear()}}>
        <option value="classes">Require character classes</option><option value="length">Length and blocklist</option>
      </select></label>
      <label>Migration strategy<select value={migration} onChange={e=>{setMigration(e.target.value);clear()}}>
        <option value="rewrite">Rewrite encoded values in bulk</option><option value="verified">Conditional upgrade on successful match</option>
      </select></label>
    </div><dl className="ir-display">
      <div><dt>Fictional long-password sample</dt><dd>48 code points · 96 UTF-8 bytes</dd></div>
      <div><dt>Legacy BCrypt input boundary</dt><dd>72 bytes</dd></div>
      <div><dt>Existing accounts</dt><dd>Old reader remains during migration</dd></div>
    </dl></div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(!failures.length)}}>Run rollout checks</button>
    {checked && <Feedback title={failures.length?'Rollout blocked':'Password rollout verified'} tone={failures.length?'rejected':'trusted'}>
      {failures.length?failures.join(' '):'Full input passes, the blocklisted fixture is rejected, and an older record upgrades only after a valid match.'}
    </Feedback>}
  </div>
}
