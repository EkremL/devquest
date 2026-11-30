import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, Link, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { useReadingProgress, type Snapshot } from './useReadingProgress'

const empty: Snapshot = {generation:0,version:0,missions:{},resumeMission:null,updatedAt:null}
const stamp = '2026-11-27T08:00:00Z'
const completed: Snapshot = {...empty,version:1,missions:{'verify-evidence':'COMPLETED'},resumeMission:'verify-evidence',updatedAt:stamp}
const response = (value=empty, status=200) => Response.json(value,{status})
function Harness() {
  const progress=useReadingProgress('one',5,true)
  return <>
    <p>{progress.snapshot?.version ?? 'Loading'}</p>
    <p>Saved location: {progress.snapshot?.resumeMission ?? 'None'}</p>
    <p>{progress.activity['verify-evidence'] ?? 'Not explored'}</p>
    <p>{progress.activity['inspect-context'] ?? 'Context not explored'}</p>
    {progress.notice && <p>{progress.notice}</p>}
    <button onClick={()=>progress.report('verify-evidence',true)}>Complete evidence</button>
    <button onClick={()=>progress.report('verify-evidence',false)}>Revisit evidence</button>
    <button onClick={()=>progress.report('inspect-context',false)}>Start context</button>
    <button onClick={progress.retry}>Retry</button>
    {progress.failure && <p role="alert">{progress.failure.message}</p>}
    {progress.blocker.state==='blocked' && <p>Navigation waiting</p>}
    <Link to="/other">Leave lesson</Link>
  </>
}
function mount() {
  const router=createMemoryRouter([{path:'/',element:<Harness/>},{path:'/other',element:<h1>Other lesson</h1>}])
  render(<RouterProvider router={router}/>)
}
afterEach(()=>vi.restoreAllMocks())

it('keeps a queued advance and delays navigation until both requests are confirmed',async()=>{
  let first!: (value: Response)=>void
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response()).mockImplementationOnce(
    ()=>new Promise<Response>(resolve=>{first=resolve}),
  ).mockResolvedValueOnce(response({...completed,version:2,missions:{...completed.missions,'inspect-context':'IN_PROGRESS'},resumeMission:'inspect-context'}))
  mount()
  await screen.findByText('0')
  fireEvent.click(screen.getByRole('button',{name:'Complete evidence'}))
  await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2))
  fireEvent.click(screen.getByRole('button',{name:'Start context'}))
  fireEvent.click(screen.getByRole('link',{name:'Leave lesson'}))
  expect(screen.getByText('Navigation waiting')).toBeVisible()
  first(response(completed))
  await screen.findByRole('heading',{name:'Other lesson'})
  const batches=fetcher.mock.calls.slice(1).map(([,options])=>JSON.parse(String(options?.body)))
  expect(batches).toEqual([
    {version:0,generation:0,missions:{'verify-evidence':'COMPLETED'},resumeMission:'verify-evidence'},
    {version:1,generation:0,missions:{'inspect-context':'IN_PROGRESS'},resumeMission:'inspect-context'},
  ])
})

it('retries the exact unconfirmed batch before sending newer activity',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response()).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(response(completed)).mockResolvedValueOnce(response({...completed,version:2,
      missions:{...completed.missions,'inspect-context':'IN_PROGRESS'},resumeMission:'inspect-context'}))
  mount()
  await screen.findByText('0')
  fireEvent.click(screen.getByRole('button',{name:'Complete evidence'}))
  await screen.findByRole('alert')
  expect(screen.getByText('COMPLETED')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'Start context'}))
  fireEvent.click(screen.getByRole('button',{name:'Retry'}))
  await screen.findByText('2')
  expect(fetcher.mock.calls[2][1]?.body).toBe(fetcher.mock.calls[1][1]?.body)
  expect(JSON.parse(String(fetcher.mock.calls[3][1]?.body)).resumeMission).toBe('inspect-context')
})

it('discards a retired generation and never resends its queued changes', async()=>{
  const reset={...empty,generation:1,version:2,updatedAt:stamp}
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response())
    .mockResolvedValueOnce(response(reset,409))
  mount()
  await screen.findByText('0')
  fireEvent.click(screen.getByRole('button',{name:'Complete evidence'}))
  await screen.findByText(/reset in another tab/)
  expect(screen.getByText('Not explored')).toBeVisible()
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('keeps the latest revisit after a delayed stale save and deduplicates the same location', async()=>{
  const started: Snapshot = {...completed,missions:{...completed.missions,'inspect-context':'IN_PROGRESS'}}
  const anotherTab: Snapshot = {...started,version:2,resumeMission:'decide-access',
    missions:{...started.missions,'decide-access':'COMPLETED'}}
  const confirmed: Snapshot = {...anotherTab,version:3,resumeMission:'verify-evidence'}
  let releaseResponse!: (value: Response)=>void
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response(started)).mockImplementationOnce(
    ()=>new Promise<Response>(resolve=>{releaseResponse=resolve}),
  ).mockResolvedValueOnce(response(confirmed))
  mount()
  await screen.findByText('Saved location: verify-evidence')
  fireEvent.click(screen.getByRole('button',{name:'Start context'}))
  await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2))
  fireEvent.click(screen.getByRole('button',{name:'Start context'}))
  fireEvent.click(screen.getByRole('button',{name:'Revisit evidence'}))
  releaseResponse(response(anotherTab))
  await screen.findByText('3')
  fireEvent.click(screen.getByRole('button',{name:'Revisit evidence'}))

  const batches=fetcher.mock.calls.slice(1).map(([,options])=>JSON.parse(String(options?.body)))
  expect(batches).toEqual([
    {version:1,generation:0,missions:{'inspect-context':'IN_PROGRESS'},resumeMission:'inspect-context'},
    {version:2,generation:0,missions:{'verify-evidence':'COMPLETED'},resumeMission:'verify-evidence'},
  ])
})
