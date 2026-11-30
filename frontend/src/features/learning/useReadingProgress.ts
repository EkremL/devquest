import { useEffect, useReducer } from 'react'
import { useBlocker } from 'react-router'
import { ApiError, request } from '../curriculum/api'
import type { MissionId } from './missionIds'

export type SavedState = 'IN_PROGRESS' | 'COMPLETED'
type States = Partial<Record<MissionId, SavedState>>
export type Snapshot = {
  generation: number; version: number; missions: States; resumeMission: MissionId | null; updatedAt: string | null
}
type Batch = { missions: States; resumeMission: MissionId }
type Job = { kind: 'load' } | { kind: 'save'; base: Snapshot; batch: Batch } |
  { kind: 'reset'; base: Snapshot; operationId: string }
type Failure = { job: Job; message: string }
type State = {
  snapshot: Snapshot | null; pending: Batch | null; job: Job | null; failure: Failure | null
  notice: string; resetEpoch: number
}
type Action = { type: 'report'; id: MissionId; status: SavedState } | { type: 'send' } |
  { type: 'retry' } | { type: 'reset'; operationId: string } |
  { type: 'saved'; snapshot: Snapshot; conflict: boolean } | { type: 'failed'; message: string }

const initial: State = {snapshot:null,pending:null,job:{kind:'load'},failure:null,notice:'',resetEpoch:0}
function merge(...sets: (States | undefined)[]): States {
  const missions: States = {}
  for (const set of sets) {
    for (const id of Object.keys(set ?? {}) as MissionId[]) {
      if (missions[id] !== 'COMPLETED') missions[id] = set?.[id]
    }
  }
  return missions
}

function effective(state: State) {
  const saving = state.job ?? state.failure?.job
  return merge(state.snapshot?.missions, saving?.kind === 'save' ? saving.batch.missions : undefined, state.pending?.missions)
}

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'report': {
      if (state.job?.kind === 'reset' || state.failure?.job.kind === 'reset') return state
      const current = effective(state)[action.id]
      const saving = state.job ?? state.failure?.job
      const latestLocation = state.pending?.resumeMission ??
        (saving?.kind === 'save' ? saving.batch.resumeMission : state.snapshot?.resumeMission)
      const status = current === 'COMPLETED' ? current : action.status
      if (current === status && latestLocation === action.id) return state
      return {...state,notice:'',pending:{
        missions:{...state.pending?.missions,[action.id]:status},resumeMission:action.id,
      }}
    }
    case 'send':
      if (state.job || state.failure || !state.snapshot || !state.pending) return state
      return {...state,pending:null,job:{kind:'save',base:state.snapshot,batch:state.pending}}
    case 'retry':
      if (state.job || !state.failure) return state
      return {...state,failure:null,job:state.failure.job}
    case 'reset':
      if (!state.snapshot || state.job || state.pending || state.failure) return state
      return {...state,notice:'',job:{kind:'reset',base:state.snapshot,operationId:action.operationId}}
    case 'failed': {
      const job = state.job
      if (!job) return state
      return {...state,job:null,failure:{job,message:action.message}}
    }
    case 'saved': {
      const job = state.job
      if (!job) return state
      const snapshot = action.snapshot
      const resetElsewhere = state.snapshot !== null && snapshot.generation !== state.snapshot.generation
      const resetHere = job.kind === 'reset' && !action.conflict
      const notice = job.kind === 'reset' && action.conflict
        ? 'Saved progress changed in another tab. Review it before resetting again.'
        : resetHere ? 'Saved lesson progress reset.'
        : resetElsewhere ? 'Saved progress was reset in another tab. Earlier unsaved changes were discarded.'
        : action.conflict ? 'Saved progress changed. Earlier unsaved changes were discarded.' : ''
      const reset = resetHere || resetElsewhere
      return {...state,snapshot,job:null,notice,
        pending:reset || action.conflict ? null : state.pending,
        resetEpoch:state.resetEpoch+(reset?1:0)}
    }
  }
}

const headers = {'Content-Type':'application/json','X-DevQuest-Request':'1'}
async function run(path: string, job: Job): Promise<{snapshot: Snapshot; conflict: boolean}> {
  if (job.kind === 'load') return {snapshot:await request<Snapshot>(path),conflict:false}
  const target = job.kind === 'reset' ? path+'/reset' : path
  const body = {
    generation:job.base.generation,version:job.base.version,
    ...(job.kind === 'reset' ? {operationId:job.operationId} : job.batch),
  }
  let response: Response
  try {
    response = await fetch('/api'+target,{
      method:job.kind==='reset'?'POST':'PUT',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(10_000),
    })
  } catch { throw new ApiError(0,'The backend could not be reached.') }
  if (!response.ok && response.status !== 409) throw new ApiError(response.status,'The backend could not confirm the change.')
  return {snapshot:await response.json() as Snapshot,conflict:response.status===409}
}

export function useReadingProgress(session: string, release: number, enabled: boolean) {
  const path = '/learning/sessions/'+encodeURIComponent(session)+'/lesson/'+release+'/mission-progress'
  const [state,dispatch] = useReducer(reduce,initial)
  const {job,pending,failure,snapshot} = state
  useEffect(()=>{
    if (!enabled || !job) return
    let active = true
    void run(path,job).then(({snapshot,conflict})=>{
      if (active) dispatch({type:'saved',snapshot,conflict})
    }).catch((error:unknown)=>{
      if (active) dispatch({type:'failed',message:error instanceof ApiError?error.message:'Progress confirmation was unavailable.'})
    })
    return ()=>{active=false}
  },[enabled,path,job])

  useEffect(()=>{
    if (!enabled || job || failure || !pending || !snapshot) return
    const timer = setTimeout(()=>dispatch({type:'send'}),200)
    return ()=>clearTimeout(timer)
  },[enabled,job,failure,pending,snapshot])

  const protecting = enabled && Boolean(pending || job?.kind === 'save' || job?.kind === 'reset' ||
    failure?.job.kind === 'save' || failure?.job.kind === 'reset')
  const blocker = useBlocker(({currentLocation,nextLocation})=>protecting &&
    (currentLocation.pathname!==nextLocation.pathname || currentLocation.search!==nextLocation.search))
  useEffect(()=>{
    if (!protecting && blocker.state==='blocked') blocker.proceed()
  },[protecting,blocker])
  useEffect(()=>{
    if (!protecting) return
    const warn = (event: BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[protecting])

  return {
    activity:effective(state),snapshot,notice:state.notice,resetEpoch:state.resetEpoch,
    failure,blocker,protecting,loading:job?.kind==='load',
    resetting:job?.kind==='reset'||failure?.job.kind==='reset',
    canReset:Boolean(snapshot && !job && !pending && !failure && Object.keys(snapshot.missions).length),
    report:(id:MissionId,done:boolean)=>dispatch({type:'report',id,status:done?'COMPLETED':'IN_PROGRESS'}),
    retry:()=>dispatch({type:'retry'}),
    reset:()=>dispatch({type:'reset',operationId:crypto.randomUUID()}),
  }
}
