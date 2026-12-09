import { useEffect, useState } from 'react'
import { ArrowDownRight, CircleCheck, GitMerge, Timer, Waves } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { inspectValidationSpecimen, strictTokenWindow, validationSpecimens } from './tokenLaboratoryBytes'
import './token-laboratory.css'
import './token-validation-instrument.css'

type Props = { report: ReportActivity }
type Verified = Awaited<ReturnType<typeof inspectValidationSpecimen>>
const barrierLabels = ['Compact shape','Integrity','Recipient policy']
const phaseText = { shape:'Compact shape stops this specimen.', integrity:'The changed payload is readable. Its detached MAC fails.',
  audience:'The MAC is valid. Billing is outside the configured support audience.', accepted:'The support specimen passes this configured policy.' }

export function VerificationSpectrum({report}:Props) {
  const [index,setIndex] = useState(0)
  const [lens,setLens] = useState(1)
  const [results,setResults] = useState<Verified[]>()
  const [unavailable,setUnavailable] = useState(false)
  const [evidence,setEvidence] = useState<number[]>([])
  useEffect(() => {
    let present = true
    Promise.all(validationSpecimens.map((_,i) => inspectValidationSpecimen(i))).then(
      samples => { if(present) setResults(samples) },
      () => { if(present) setUnavailable(true) },
    )
    return () => { present = false }
  },[])
  const specimen = validationSpecimens[index]
  const item = results?.[index]
  const reached = item?.phase === 'shape' ? 0 : item?.phase === 'integrity' ? 1 : 2
  const parts = specimen.compact.split('.')
  function pin() {
    if (!item) return
    const next = [...new Set([...evidence,index])]
    setEvidence(next)
    report(next.length===validationSpecimens.length)
  }
  return <section className="ti tv-spectrum" aria-label="Token verification spectrum">
    <header><Waves aria-hidden="true"/><div><h3>Trace the first broken boundary.</h3><p>Scan a specimen to see how far the same verifier can take it.</p></div></header>
    <div className="ti-controls tv-specimens" role="group" aria-label="Signed token specimens">
      {validationSpecimens.map((sample,i) => <button key={sample.label} type="button" aria-pressed={index===i}
        onClick={() => {setIndex(i);report()}}>{sample.label}</button>)}
    </div>
    <div className="tv-track" aria-label="Verification boundaries">
      {barrierLabels.map((label,i) => <div key={label} data-result={!item ? 'waiting' : i>reached ? 'skipped' :
        i===reached&&item.phase!=='accepted' ? 'stop' : 'pass'}>
        <span>{String(i+1).padStart(2,'0')}</span><b>{label}</b>
        <small>{!item ? 'Awaiting evidence' : i>reached ? 'Skipped' : i===reached&&item.phase!=='accepted' ? 'Rejected here' : 'Passed'}</small></div>)}
    </div>
    <div className="tv-scan">
      <div className="tv-parts" role="group" aria-label="Inspect compact segment">
        {['Header','Payload','MAC'].map((part,i) => <button key={part} type="button" aria-pressed={lens===i} onClick={()=>setLens(i)}>
          {part}<small>{parts[i] ? parts[i].length+' characters' : 'Absent'}</small></button>)}
      </div>
      <div className="tv-bytes">
        <code>{parts[lens] ?? '[missing segment]'}</code>
        {lens===1&&item?.claims && <dl><div><dt>sub</dt><dd>{item.claims.sub}</dd></div><div><dt>aud</dt><dd>{item.claims.aud}</dd></div></dl>}
        {lens===0&&<small>Configured verifier: HS256. Received JOSE header is a separate input.</small>}
        {lens===2&&<small>The integrity tag covers the exact encoded header, dot and payload.</small>}
      </div>
    </div>
    <div className="ti-controls"><button type="button" disabled={!item||evidence.includes(index)} onClick={pin}>
      {evidence.includes(index) ? 'Observation pinned' : 'Pin this boundary observation'}</button>
      <span>{evidence.length} / 4 observed</span></div>
    <p role="status">{item ? phaseText[item.phase] : unavailable ?
      'Local Web Crypto is unavailable. Verification has no result.' : 'Verifying the fixed local specimens.'}</p>
    <small>Actual Web Crypto HMAC verification uses fictional specimens. Time and issuer agree in the two signed samples. The recipient policy is for Support.</small>
  </section>
}

const lower=80, upper=185
const percent=(value:number)=>100*(value-lower)/(upper-lower)+'%'
const verdicts={early:'Too early for this profile.',inside:'Inside the acceptance window.',expired:'At or beyond expiry.'}

export function ValidityOscilloscope({report}:Props) {
  const [time,setTime] = useState(115)
  const [skew,setSkew] = useState(0)
  const [bound,setBound] = useState(true)
  const [evidence,setEvidence] = useState<string[]>([])
  const result = strictTokenWindow(time,skew,bound)
  const mark = skew===0&&bound&&time<100 ? 'early' : skew===0&&bound&&time===100 ? 'start' :
    skew===0&&time===160 ? 'expiry' : skew>0&&bound&&time<100&&result==='inside' ? 'skew' :
      !bound&&skew===0&&time<100 ? 'no-nbf' : undefined
  function pin() {
    if(!mark) return
    const next = [...new Set([...evidence,mark])]
    setEvidence(next)
    report(next.length===5)
  }
  return <section className="ti tv-clock" aria-label="Token validity ruler">
    <header><Timer aria-hidden="true"/><div><h3>Scrub the verifier clock.</h3><p>Pin the two exact boundaries, an early refusal, and two ways the lower boundary changes.</p></div></header>
    <div className="tv-dial">
      <span>Verifier time</span><strong>{time}<small> s</small></strong>
      <span data-outcome={result}>{result==='inside'?'Acceptable time':'Time rejected'}</span>
    </div>
    <div className="tv-ruler" aria-hidden="true">
      <div className="tv-ticks"/>
      <span className="tv-skew" style={{left:percent(bound?100-skew:lower),right:100-parseFloat(percent(160+skew))+'%'}}/>
      <span className="tv-window" style={{left:percent(bound?100:lower),right:100-parseFloat(percent(160))+'%'}}/>
      {bound&&<b className="tv-limit" style={{left:percent(100)}}>nbf 100</b>}
      <b className="tv-limit" style={{left:percent(160)}}>exp 160</b>
      <span className="tv-cursor" data-outcome={result} style={{left:percent(time)}}/>
    </div>
    <label className="tv-slider">Simulated verifier time
      <input type="range" min={lower} max={upper} value={time} onChange={event=>{setTime(Number(event.currentTarget.value));report()}}/>
    </label>
    <div className="ti-controls">
      <button type="button" aria-pressed={skew===5} onClick={()=>{setSkew(skew===0?5:0);report()}}>
        Clock tolerance {skew} s</button>
      <button type="button" aria-pressed={bound} onClick={()=>{setBound(!bound);report()}}>
        {bound?'nbf present':'nbf omitted'}</button>
      <button type="button" disabled={!mark||evidence.includes(mark)} onClick={pin}>Pin boundary evidence</button>
    </div>
    <p role="status">{verdicts[result]} {bound?`Start ${100-skew} s inclusive.`:'No lower bound.'} End {160+skew} s exclusive. {evidence.length} / 5 pinned.</p>
    <small>This ruler uses the lesson’s explicit strict expiry policy. Framework timestamp tolerance has its own equality rules.</small>
  </section>
}

const cases = [
  {label:'Support control', time:true, issuer:true, audience:true, subject:true},
  {label:'Expired Support', time:false, issuer:true, audience:true, subject:true},
  {label:'Other issuer', time:true, issuer:false, audience:true, subject:true},
  {label:'Billing recipient', time:true, issuer:true, audience:false, subject:true},
  {label:'Missing subject', time:true, issuer:true, audience:true, subject:false},
]
export function ValidatorRelay({report}:Props) {
  const [defaults,setDefaults] = useState(false)
  const [subject,setSubject] = useState(false)
  const [checks,setChecks] = useState(0)
  const [sawGap,setSawGap] = useState(false)
  const incomplete = !defaults || !subject
  return <section className="ti tv-relay" aria-label="Validator composition relay">
    <header><GitMerge aria-hidden="true"/><div><h3>Keep the checks you already had.</h3><p>Compare the audience-only decoder override with the repaired policy.</p></div></header>
    <div className="tv-relay-chain">
      <button type="button" aria-pressed={defaults} onClick={()=>{setDefaults(!defaults);setChecks(0);report()}}>
        Timestamp + issuer <small>{defaults?'In circuit':'Disconnected'}</small></button>
      <span><ArrowDownRight aria-hidden="true"/> Audience <small>In circuit</small></span>
      <button type="button" aria-pressed={subject} onClick={()=>{setSubject(!subject);setChecks(0);report()}}>
        Required subject <small>{subject?'In circuit':'Disconnected'}</small></button>
    </div>
    <div className="tv-matrix">
      {cases.map(row => {
        const rejected=(!row.time||!row.issuer)&&defaults || !row.audience || subject&&!row.subject
        return <div key={row.label} data-outcome={checks===0?'unprobed':rejected?'rejected':'accepted'}>
          <strong>{row.label}</strong><span>{checks===0?'Ready to compare':rejected?'Rejected':'Accepted'}</span></div>
      })}
    </div>
    <div className="ti-controls"><button type="button" onClick={()=>{
      setChecks(1)
      const observed = sawGap || !defaults
      setSawGap(observed)
      report(observed&&!incomplete)
    }}><CircleCheck aria-hidden="true"/> Probe all five fixed claims sets</button></div>
    <p role="status">{checks===0?'Changing the relay clears the prior probe.':!defaults?
      'Without time and issuer rules, the expired and wrong-issuer specimens pass.':!subject?
        'Time and issuer are protected. The subject contract is still incomplete.':'One permitted control and four independent refusals.'}</p>
    <small>The claims are fixed post-verification fixtures. This instrument models application policy composition.</small>
  </section>
}
