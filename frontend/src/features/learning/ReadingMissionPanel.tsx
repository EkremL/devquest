import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ConfirmationDialog } from '../../components/DestructiveDialog'
import { MissionProgress } from './MissionPrimitives'
import type { MissionId, MissionState } from './missionIds'
import type { useReadingProgress } from './useReadingProgress'

export function ReadingMissionPanel({states,missions,sections,release,progress,onReplay}: {
  states: MissionState[]
  missions: (MissionId | null)[]
  sections: {anchor:string;title:string}[]
  release: number
  progress: ReturnType<typeof useReadingProgress>
  onReplay: () => void
}) {
  const [confirm,setConfirm] = useState(false)
  const [replayed,setReplayed] = useState({count:0,epoch:-1})
  const resetButton = useRef<HTMLButtonElement>(null)
  const details = useRef<HTMLElement>(null)
  const location = useLocation()
  const {snapshot,loading,protecting,failure,notice,blocker,resetting} = progress
  const last = snapshot?.resumeMission ? missions.indexOf(snapshot.resumeMission) : -1
  const resume = sections[last]
  const stateText = loading ? 'Loading saved progress…' : resetting ? 'Resetting progress…' :
    protecting ? 'Saving progress…' : snapshot?.updatedAt ? 'Saved to DevQuest' : 'No saved activity yet'

  return <>
    <MissionProgress states={states} onReplay={()=>{
      onReplay()
      setReplayed(previous=>({count:previous.count+1,epoch:progress.resetEpoch}))
    }} replayDisabled={resetting}>
      <div className="mx-storage">
        <div className="mx-replay-status" role="status" aria-atomic="true">
          {replayed.epoch===progress.resetEpoch &&
            <span key={replayed.count}>Experiments restarted. Your saved progress is preserved.</span>}
        </div>
        {failure ? <div className="mx-storage-error">
          <p role="alert">{failure.job.kind==='load'?'Saved progress could not load.':failure.job.kind==='reset'?'Reset could not be confirmed.':'Progress is unsaved.'}
            {' '}{failure.message}</p>
          <button className="secondary-button" type="button" onClick={progress.retry}>
            {failure.job.kind==='load'?'Retry loading':failure.job.kind==='reset'?'Retry reset':'Retry save'}
          </button>
        </div> : <small role="status" className="mx-save-status">{stateText}</small>}
        {notice && <small className="mx-save-notice" role="status">{notice}</small>}
        <details className="mx-saved-details">
          <summary ref={details}>Saved progress</summary>
          <p>Reading release {release}. Experiments restart from their initial settings when you return or replay.</p>
          <button ref={resetButton} className="secondary-button" type="button" disabled={!progress.canReset}
            onClick={()=>setConfirm(true)}>Reset saved progress</button>
        </details>
        {resume && <div className="mx-resume-location">
          <Link className="mx-resume" to={{search:location.search,hash:'#'+resume.anchor}}
            state={location.state}>Resume learning<span className="sr-only"> at {resume.title}</span></Link>
          <small>Last saved activity · {resume.title}</small>
        </div>}
        {blocker.state==='blocked' && <div className="mx-leave" role="alert">
          <p>{failure?'This lesson has unconfirmed changes. Retry before leaving to keep them.':'Waiting for the backend to confirm progress before leaving.'}</p>
          <button type="button" className="secondary-button" onClick={()=>blocker.reset()}>Stay here</button>
          {failure && <button type="button" className="secondary-button" onClick={()=>blocker.proceed()}>Leave with unconfirmed changes</button>}
        </div>}
      </div>
    </MissionProgress>
    {confirm && <ConfirmationDialog destructive title="Reset saved lesson progress?"
      description={'This clears saved mission completion and your resume position for Reading release '+release+'. Assessment and Roadmap records are unaffected.'}
      cancelLabel="Keep progress" confirmLabel="Reset saved progress" pending={false}
      returnFocus={resetButton} fallbackFocus={details} onCancel={()=>setConfirm(false)}
      onConfirm={()=>{setConfirm(false);progress.reset()}}/>}
  </>
}
