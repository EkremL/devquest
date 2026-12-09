import { useState } from 'react'
import { Clock3, PanelTop, RadioTower } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './session-continuity-instrument.css'

type Props={report:ReportActivity}
const deadline=10
const duration=4
type Evidence='resource'|'expired'|'renewed'|'closed'
const requirements:Evidence[]=['resource','expired','renewed','closed']

export function SessionContinuityInstrument({report}:Props) {
  const [time,setTime]=useState(3)
  const [issued,setIssued]=useState(0)
  const [result,setResult]=useState<string>()
  const [observed,setObserved]=useState<Evidence[]>([])
  const expires=issued+duration
  const accessValid=time>=issued&&time<expires
  const renewalValid=time<deadline
  function record(evidence?:Evidence) {
    const next=evidence?[...new Set([...observed,evidence])]:observed
    setObserved(next)
    report(requirements.every(item=>next.includes(item)))
  }
  function inspectAccess(){
    setResult(accessValid?'Resource accepts the access fixture.':
      time<issued?'This selected credential had not been issued at that time.':'Resource refuses access at or beyond its expiry.')
    record(accessValid?'resource':time>=expires?'expired':undefined)
  }
  function renew(){
    if(renewalValid) {
      setIssued(time)
      setResult(`Issuer issues fresh access through t=${time+duration}. Renewal still ends at t=10.`)
      record(time>=expires?'renewed':undefined)
    }else{
      setResult('Issuer refuses renewal at the grant deadline. A fresh sign-in is required.')
      record('closed')
    }
  }
  return <section className="sl sc-clock" aria-label="Independent access and renewal clocks">
    <header><Clock3 aria-hidden="true"/><div><h3>Two clocks run on the same request desk.</h3><p>Move to the access edge, test a renewal, then check the absolute issuer deadline.</p></div></header>
    <div className="sl-controls"><button type="button" onClick={inspectAccess}>Inspect resource access</button>
      <button type="button" onClick={renew}>Request renewal at issuer</button></div>
    <div className="sc-tracks">
      <div data-valid={accessValid}><small>Resource · selected access</small><strong>t={issued} → t={expires}</strong>
        <div className="sc-rail" aria-hidden="true"><b style={{left:`${issued/14*100}%`,width:`${duration/14*100}%`}}/><i style={{left:`${time/14*100}%`}}/></div>
        <span>{accessValid?'Inside window':time<issued?'Before issue':'Expired'}</span></div>
      <div data-valid={renewalValid}><small>Issuer · renewal grant</small><strong>t=0 → t=10</strong>
        <div className="sc-rail" aria-hidden="true"><b style={{width:`${deadline/14*100}%`}}/><i style={{left:`${time/14*100}%`}}/></div>
        <span>{renewalValid?'Inside window':'Renewal ended'}</span></div>
    </div>
    <label className="sc-scrub">Time in simulated minutes <span aria-hidden="true">t={time}</span>
      <input type="range" min="0" max="14" value={time} onChange={event=>{setTime(Number(event.target.value));setResult(undefined);report()}}/></label>
    <p role="status">{result??'Both deadlines are exclusive. Inspect each boundary at the same time coordinate.'} {observed.length} / 4 outcomes recorded.</p>
    <small>Fixed fictional profile. Scrubbing changes the observation time for the currently selected access fixture. Renewal does not move the absolute grant deadline.</small>
  </section>
}

const profiles=[
  {name:'Continuous dashboard',description:'A trusted backend serves a continuous human session with a hard renewal deadline.',owner:'Issuer grant held by backend',needs:0},
  {name:'Short staffed kiosk',description:'The operator can sign in again. There is no requirement for silent renewal.',owner:'No retained renewal grant',needs:1},
  {name:'Background service',description:'The service authenticates as itself to acquire fresh access. There is no human sign-in to extend.',owner:'No retained human renewal grant',needs:2},
] as const
const designs=['Backend-managed renewal','Fresh human sign-in','Machine authentication'] as const

export function SessionCustodyReview({report}:Props) {
  const [profile,setProfile]=useState(0)
  const [candidate,setCandidate]=useState<number>()
  const [checked,setChecked]=useState(false)
  const [examined,setExamined]=useState<number[]>([])
  const [rejected,setRejected]=useState(false)
  const selected=profiles[profile]
  const fits=selected.needs===candidate
  function verify(){
    setChecked(true)
    if(!fits)setRejected(true)
    const next=fits?[...new Set([...examined,profile])]:examined
    setExamined(next);report(rejected&&next.length===3)
  }
  return <section className="sl sc-review" aria-label="Client credential custody review">
    <header><PanelTop aria-hidden="true"/><div><h3>Keep only the renewal the client needs.</h3><p>Route each workload’s continuity to the component that can safely provide it.</p></div></header>
    <div className="sl-controls" role="group" aria-label="Client context">{profiles.map((item,index)=><button type="button" key={item.name} aria-pressed={profile===index}
      onClick={()=>{setProfile(index);setCandidate(undefined);setChecked(false);report()}}>{item.name}</button>)}</div>
    <p>{selected.description}</p>
    <div className="sc-custody" role="group" aria-label="Continuity ownership">{designs.map((item,index)=><button type="button" key={item}
      aria-pressed={candidate===index} onClick={()=>{setCandidate(index);setChecked(false);report()}}><RadioTower aria-hidden="true"/>{item}</button>)}</div>
    <div className="sl-controls"><button type="button" disabled={candidate===undefined} onClick={verify}>Check the continuity boundary</button></div>
    <p role="status">{checked?fits?`Fit confirmed · ${selected.owner}.`:'The proposed strategy does not match the client’s continuity or identity requirements.':
      'Choose where the next credential comes from.'} {examined.length} / 3 client boundaries verified.</p>
  </section>
}
