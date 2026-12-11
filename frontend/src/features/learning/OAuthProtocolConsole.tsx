import { useEffect, useRef, useState } from 'react'
import { ArrowRight, FileKey, Globe2, KeyRound, Send } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './oauth-protocol-console.css'

type Props = { report: ReportActivity }
const acts = [
  { stage:'Initiate', lane:0, operation:'The console opens an authorization request.', route:'Browser → authorization endpoint', artifact:'Requested scope, state and PKCE challenge' },
  { stage:'Consent', lane:0, operation:'The resource owner decides whether to delegate a report read.', route:'Resource owner → authorization server', artifact:'Consent decision' },
  { stage:'Callback', lane:0, operation:'The authorization server returns a browser callback.', route:'Browser → console callback', artifact:'Authorization code and returned state' },
  { stage:'Redeem', lane:1, operation:'The console can redeem the code after checking the callback.', route:'Console → token endpoint', artifact:'Authorization code and original PKCE verifier' },
  { stage:'Access', lane:2, operation:'The console now needs to read from Reports.', route:'Console → Reports resource', artifact:'Issued scoped access token' },
] as const
type Gate = 'pending' | 'pass' | 'hold'
type Event = { step: number, state: Gate, message: string }
const lanes = [
  { name:'Browser', color:'periwinkle' },
  { name:'Token exchange', color:'violet' },
  { name:'Resource request', color:'mint' },
]
const decoys = [
  'Console → Reports resource',
  'Resource owner → token endpoint',
  'Browser → Reports resource',
  'Console → authorization endpoint',
  'Console → token endpoint',
]
const wrongArtifacts = [
  'Access token and refresh token',
  'Authorization code and verifier',
  'Scoped access token',
  'Consent and returned state',
  'Authorization code and verifier',
]

export function OAuthProtocolConsole({ report }: Props) {
  const [step, setStep] = useState(0)
  const [route, setRoute] = useState<string>()
  const [artifact, setArtifact] = useState<string>()
  const [consent, setConsent] = useState(true)
  const [stateMatches, setStateMatches] = useState(true)
  const [journal, setJournal] = useState<Event[]>([])
  const [stop, setStop] = useState(false)
  const [milestones, setMilestones] = useState({ allowed:false, withheld:false })
  const phaseHeading = useRef<HTMLHeadingElement>(null)
  const resetButton = useRef<HTMLButtonElement>(null)
  const act = acts[step]
  useEffect(() => {
    if (stop) resetButton.current?.focus()
    else if (step > 0) phaseHeading.current?.focus()
  }, [step, stop])

  function recordEvent(state: Gate, message: string) {
    setJournal([...journal.filter(entry => entry.step !== step), { step, state, message }])
  }

  function restart() {
    setStep(0)
    setRoute(undefined)
    setArtifact(undefined)
    setJournal([])
    setStop(false)
    setConsent(true)
    setStateMatches(true)
    report()
  }

  function dispatch() {
    if (!act) return
    if (route !== act.route || artifact !== act.artifact) {
      recordEvent('hold', 'Dispatch held. Check the message recipient and evidence for this stage.')
      report()
      return
    }
    const terminal = step === 1 && !consent ? 'Consent refused. No authorization code arrives.' :
      step === 2 && !stateMatches ? 'The client held the mismatched callback. The token endpoint was not reached.' : undefined
    const success = step === acts.length - 1
    const message = terminal ?? [
      'Authorization server received the scope and saved the PKCE challenge.',
      'Resource owner delegated read only.',
      'Console confirmed state. The saved code can be redeemed.',
      'Token endpoint checked verifier and code. A scoped grant was issued.',
      'Reports verified the scoped token and permitted the read.',
    ][step]
    recordEvent(terminal ? 'hold' : 'pass', message)
    setRoute(undefined)
    setArtifact(undefined)
    if (terminal || success) setStop(true)
    else setStep(step + 1)
    const next = { allowed:milestones.allowed || success, withheld:milestones.withheld || Boolean(terminal) }
    setMilestones(next)
    report(next.allowed && next.withheld)
  }

  return <Station title="Conduct the authorization exchange." variant="oauth-conductor">
    <p>Pair each message with its route. Complete a scoped read and show how a refused handoff stops issuance.</p>
    <ol className="oauth-score" aria-label="Protocol phase by channel">
      {acts.map(({ stage, lane }, index) => {
        const evidence = journal.find(entry => entry.step === index)
        return <li key={stage} data-step={evidence?.state ?? (index === step && !stop ? 'current' : 'waiting')} data-channel={lanes[lane].color}>
          <small>{lanes[lane].name}</small><strong>{stage}</strong><span>{evidence?.state === 'pass' ? 'Observed' : evidence?.state === 'hold' ? 'Held' : index > step && stop ? 'Not reached' : index === step ? 'Current' : 'Pending'}</span>
        </li>
      })}
    </ol>
    {!stop && act && <div className="oauth-console-controls">
      <h4 tabIndex={-1} ref={phaseHeading}><Globe2 size={17} aria-hidden="true" /> {act.operation}</h4>
      <div className="oauth-console-grid">
        <div role="group" aria-label="Message recipient">
          <strong><ArrowRight size={16} aria-hidden="true" /> Route</strong>
          {(step % 2 ? [act.route, decoys[step]] : [decoys[step], act.route]).map(name =>
            <button type="button" key={name} aria-pressed={route === name} onClick={() => { setRoute(name); report() }}>{name}</button>)}
        </div>
        <div role="group" aria-label="Message artifact">
          <strong><FileKey size={16} aria-hidden="true" /> Artifact</strong>
          {(step % 2 ? [wrongArtifacts[step], act.artifact] : [act.artifact, wrongArtifacts[step]]).map(name =>
            <button type="button" key={name} aria-pressed={artifact === name} onClick={() => { setArtifact(name); report() }}>{name}</button>)}
        </div>
      </div>
      <div className="ds-tools">
        {step === 1 && <button type="button" aria-pressed={consent} onClick={() => { setConsent(!consent); report() }}>Consent granted</button>}
        {step === 2 && <button type="button" aria-pressed={stateMatches} onClick={() => { setStateMatches(!stateMatches); report() }}>Callback state matches</button>}
        <button type="button" className="ds-advance" disabled={!route || !artifact} onClick={dispatch}><Send size={16} aria-hidden="true" /> Dispatch protocol message</button>
      </div>
    </div>}
    <Readout tone={journal.at(-1)?.state === 'hold' ? 'hold' : journal.at(-1)?.state === 'pass' ? 'pass' : undefined}>
      {journal.at(-1)?.message ?? 'No artifact has left the console.'} {Number(milestones.allowed) + Number(milestones.withheld)}/2 terminal outcomes.
    </Readout>
    <button type="button" className="oauth-reset" ref={resetButton} onClick={restart}>Restart authorization</button>
  </Station>
}

type Redemption = 'valid' | 'proof' | 'expired' | 'reused'
const verdicts: Record<Redemption, string> = {
  valid:'The token endpoint checked the derived challenge and consumed this code once.',
  proof:'The derived S256 challenge differs from the stored challenge. No grant issued.',
  expired:'The code lifetime ended before the exchange. No grant issued.',
  reused:'The code had already been redeemed. No second grant issued.',
}

export function OAuthRedemptionDocket({ report }: Props) {
  const [proof, setProof] = useState<'A' | 'B'>('A')
  const [time, setTime] = useState<15 | 30>(15)
  const [redeemed, setRedeemed] = useState(false)
  const [checks, setChecks] = useState<Redemption[]>([])
  const [result, setResult] = useState<Redemption>()
  function redeem() {
    const validation: Redemption = redeemed ? 'reused' : time >= 30 ? 'expired' : proof !== 'A' ? 'proof' : 'valid'
    setResult(validation)
    if (validation === 'valid') setRedeemed(true)
    const next = [...new Set([...checks, validation])]
    setChecks(next)
    report(next.length === Object.keys(verdicts).length)
  }
  function reset() {
    setProof('A')
    setTime(15)
    setRedeemed(false)
    setResult(undefined)
    report()
  }
  return <Station title="Match the verifier, lifetime and one-use code." variant="oauth-redemption-docket">
    <p>The authorization server stored the symbolic challenge for transaction A. Compare a different transaction, the expiry boundary and a second attempt with a consumed code.</p>
    <div className="oauth-redemption-grid">
      <div>
        <strong><FileKey size={17} aria-hidden="true" /> Stored grant</strong>
        <dl><dt>Challenge</dt><dd>S256(A)</dd><dt>Expires</dt><dd>30 s</dd><dt>Code state</dt><dd>{redeemed ? 'Consumed' : time >= 30 ? 'Expired' : 'Ready'}</dd></dl>
      </div>
      <div>
        <strong><KeyRound size={17} aria-hidden="true" /> Candidate redemption</strong>
        <div className="ds-tools" role="group" aria-label="Verifier fixture">{(['A','B'] as const).map(value =>
          <button key={value} type="button" aria-pressed={proof === value} onClick={() => { setProof(value); setResult(undefined); report() }}>Verifier {value}</button>)}</div>
        <div className="ds-tools" role="group" aria-label="Code age">{([15,30] as const).map(value =>
          <button key={value} type="button" aria-pressed={time === value} onClick={() => { setTime(value); setResult(undefined); report() }}>At {value} s</button>)}</div>
        <small>Derived challenge: S256({proof})</small>
      </div>
    </div>
    <div className="ds-tools">
      <button type="button" className="ds-advance" onClick={redeem}>Evaluate redemption</button>
      <button type="button" onClick={reset}>Reset issued fixture</button>
    </div>
    <Readout tone={result ? result === 'valid' ? 'pass' : 'hold' : undefined}>
      {result ? verdicts[result] : 'No token is issued until the token endpoint verifies the grant.'} {checks.length}/4 checks witnessed.
    </Readout>
    <small>Time and challenge outcomes are modeled. Each reset loads a fresh fictional transaction. Client registration and redirect checks are already satisfied.</small>
  </Station>
}
