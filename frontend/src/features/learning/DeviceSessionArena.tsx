import { useState } from 'react'
import { AppWindow, Laptop, Smartphone, TicketCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './device-session-arena.css'

type Props={report:ReportActivity}
type Tab='Work tab'|'Review tab'|'Phone view'
const tabs:Tab[]=['Work tab','Review tab','Phone view']

export function DeviceSessionArena({report}:Props) {
  const [workOpen,setWorkOpen]=useState(true)
  const [desk,setDesk]=useState(true)
  const [personalName,setPersonalName]=useState(false)
  const [choice,setChoice]=useState<Tab>()
  const [observations,setObservations]=useState<string[]>([])
  function observe(tab:Tab){
    setChoice(tab)
    const evidence=tab==='Review tab'&&!workOpen&&desk?'tab-close':
      tab==='Review tab'&&!desk?'desk-revoked':tab==='Phone view'&&!desk?'independent':
      tab==='Work tab'&&workOpen&&!desk?'reopened':'extra'
    const next=[...new Set([...observations,evidence])]
    setObservations(next);report(['tab-close','desk-revoked','independent','reopened'].every(x=>next.includes(x)))
  }
  function change(action:()=>void){action();setChoice(undefined);report()}
  return <section className="sl ds-arena" aria-label="Profile and tab grant relationships">
    <header><AppWindow aria-hidden="true"/><div><h3>Two tabs share one grant association.</h3><p>Close a tab, observe its peer, then withdraw only the desktop grant and compare both profiles.</p></div></header>
    <div className="ds-devices">
      <div className="ds-profile" data-eligible={desk}>
        <div><Laptop aria-hidden="true"/><strong>Desktop profile</strong><code>Grant D · {desk?'active':'revoked'}</code></div>
        <div className="ds-tabs">{tabs.slice(0,2).map(tab=><button key={tab}
          type="button" aria-pressed={choice===tab} disabled={tab==='Work tab'&&!workOpen}
          onClick={()=>observe(tab)}>{tab}<small>{tab==='Work tab'&&!workOpen?'Closed':'Inspect grant association'}</small></button>)}</div>
        <div className="sl-controls"><button type="button" onClick={()=>change(()=>setWorkOpen(!workOpen))}>{workOpen?'Close Work tab':'Reopen Work tab'}</button>
          <button type="button" disabled={!desk} onClick={()=>change(()=>setDesk(false))}>Withdraw Grant D</button></div>
      </div>
      <div className="ds-profile" data-eligible="true">
        <div><Smartphone aria-hidden="true"/><strong>{personalName?'Travel phone':'Phone profile'}</strong><code>Grant P · active</code></div>
        <div className="ds-tabs"><button type="button" aria-pressed={choice==='Phone view'} onClick={()=>observe('Phone view')}>Phone view<small>Inspect grant association</small></button></div>
        <button type="button" aria-pressed={personalName} onClick={()=>change(()=>setPersonalName(!personalName))}>{personalName?'Use original label':'Rename Phone label'}</button>
      </div>
    </div>
    <div className="sl-controls"><button type="button" onClick={()=>change(()=>{setDesk(true);setWorkOpen(true);setPersonalName(false)})}>Restore profile fixtures</button>
      <span>{observations.filter(value=>value!=='extra').length} / 4 profile outcomes verified</span></div>
    <p role="status">{!choice?'The two profiles began with distinct renewal grants.':
      `${choice} · ${choice==='Phone view'?'Grant P is active':desk?'Grant D is active':'Grant D is revoked'}.`}</p>
    <small>The tabs share one fictional same-origin profile and one renewal association. The separate phone profile keeps its own grant.</small>
  </section>
}

export function DeviceAdmissionBoard({report}:Props) {
  const [tablet,setTablet]=useState(true)
  const [laptop,setLaptop]=useState(false)
  const [decision,setDecision]=useState<string>()
  const [tested,setTested]=useState<string[]>([])
  const active=1+Number(tablet)+Number(laptop)
  function record(caseId:string,result:string){
    const next=[...new Set([...tested,caseId])]
    setTested(next);setDecision(result)
    report(['full','other','retired','admitted','phone'].every(item=>next.includes(item)))
  }
  function admit(){
    if(laptop){setDecision('The laptop grant is already active.');report();return}
    if(active>=2){record('full','Admission refused at capacity. Neither active grant changed.');return}
    setLaptop(true);record('admitted','Laptop admitted inside the current account limit.')
  }
  return <section className="sl ds-admission" aria-label="Owner-scoped device admission and audit">
    <header><TicketCheck aria-hidden="true"/><div><h3>Free a slot without touching another account.</h3><p>Prove the at-cap rejection, withdraw just one owned grant, then verify admission and unaffected access.</p></div></header>
    <div className="ds-slots">
      <div data-active="true"><b>Phone</b><small>Active · owner account</small><button type="button" onClick={()=>record(laptop?'phone':'extra','Phone grant remains active.')}>Inspect Phone</button></div>
      <div data-active={tablet||laptop}><b>{tablet?'Tablet':laptop?'Laptop':'Vacant slot'}</b>
        <small>{tablet?'Active · owner account':laptop?'Admitted · owner account':'Tablet withdrawn'}</small>
        <button type="button" disabled={!tablet} onClick={()=>{setTablet(false);record('retired','Only the owner’s tablet grant was withdrawn.')}}>Withdraw Tablet</button></div>
    </div>
    <div className="sl-controls"><button type="button" onClick={admit}>Request Laptop admission</button>
      <button type="button" onClick={()=>record('other','Other account’s grant is outside the owner scope. Nothing changed.')}>Check unrelated account scope</button>
      <button type="button" onClick={()=>{setTablet(true);setLaptop(false);setDecision(undefined);report()}}>Restart admission fixture</button>
      <span>{active} / 2 active grants</span></div>
    <p role="status">{decision??'The account’s authoritative admission policy allows two active grants.'}</p>
    <small>The displayed audit omits raw credentials and record bodies. A real admission implementation must enforce the account limit atomically across writers.</small>
  </section>
}
