import { useState } from 'react'
import { Database, KeyRound, Radio } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './jwks-rotation-observatory.css'

type Props = { report: ReportActivity }
const services = ['Harbor', 'Depot'] as const
type Service = typeof services[number]
type Key = 'K1' | 'K2'
type Cache = { material: Key[]; until: number; changed: number | null }
type Probe = { kind: 'verified' | 'expired' | 'offline' | 'missing'; note: string }
const startCache: Record<Service, Cache> = {
  Harbor: { material: ['K1'], until: 4, changed: 0 },
  Depot: { material: [], until: 0, changed: null },
}
const goals = ['warm', 'cold', 'Harbor:K2', 'Depot:K2', 'retired'] as const

export function JwksRotationObservatory({ report }: Props) {
  const [clock, setClock] = useState(0)
  const [live, setLive] = useState(true)
  const [published, setPublished] = useState<Key[]>(['K1'])
  const [signer, setSigner] = useState<Key>('K1')
  const [sample, setSample] = useState<Key>('K1')
  const [cache, setCache] = useState(startCache)
  const [probes, setProbes] = useState<Partial<Record<Service, Probe>>>({})
  const [seen, setSeen] = useState<string[]>([])
  const [message, setMessage] = useState('Harbor cached K1. Depot has never fetched.')
  function changed(action: () => void, text: string) {
    action(); setProbes({}); setMessage(text); report()
  }
  function retrieve(): Cache | undefined {
    if (!live) return
    return { material: [...published], until: clock + 4, changed: clock }
  }
  function refresh(service: Service) {
    const fetched = retrieve()
    if (fetched) setCache({ ...cache, [service]: fetched })
    setProbes({ ...probes, [service]: undefined })
    setMessage(fetched ? `${service} cached the current set through T+${fetched.until - 1}.` : `${service} retained its cache. The trusted source is unavailable.`)
    report()
  }
  function probe(service: Service) {
    const before = cache[service]
    const useCache = clock < before.until && before.material.includes(sample)
    const eligible = sample === 'K1' ? clock < 6 : signer === 'K2'
    const fetched = !eligible || useCache ? undefined : retrieve()
    if (fetched) setCache({ ...cache, [service]: fetched })
    const actual = useCache || fetched?.material.includes(sample)
    const verdict: Probe = sample === 'K1' && clock >= 6
      ? { kind: 'expired', note: 'Grant reached its expiry. The key cannot extend it.' }
      : sample === 'K2' && signer !== 'K2'
        ? { kind: 'missing', note: 'The issuer has not activated this grant generation.' }
        : actual ? { kind: 'verified', note: useCache ? 'Verified using local cache' : 'Verified after approved refresh' }
          : live ? { kind: 'missing', note: 'The trusted set has no matching key.' }
            : { kind: 'offline', note: 'No usable cache and the trusted source is unavailable.' }
    setProbes({ ...probes, [service]: verdict }); setMessage(service + ' · ' + verdict.note)
    const proof = sample === 'K1' && !live && service === 'Harbor' && verdict.kind === 'verified' ? 'warm'
      : sample === 'K1' && !live && service === 'Depot' && verdict.kind === 'offline' ? 'cold'
        : sample === 'K2' && verdict.kind === 'verified' && published.includes('K1') ? service + ':K2'
          : sample === 'K1' && verdict.kind === 'expired' && !published.includes('K1') ? 'retired' : undefined
    const next = proof ? [...new Set([...seen, proof])] : seen
    setSeen(next); report(goals.every(id => next.includes(id)))
  }
  return <Station title="Two local caches, one publication clock." variant="jw-observatory">
    <p>Watch each verifier gain and age its own keys. Compare nodes during an outage, deploy K2 in overlap, then verify the retired generation after expiry.</p>
    <div className="jw-operations-clock"><div><small>Simulated time</small><b>T+{clock}</b></div>
      <button type="button" onClick={() => changed(() => setClock(clock + 1), 'Time advanced. Cached material and grant validity are evaluated separately.')}>Advance one minute</button>
      <button type="button" aria-pressed={!live} onClick={() => changed(() => setLive(!live), 'The reachability change did not overwrite either verifier cache.')}>{live ? 'Pause trusted source' : 'Restore trusted source'}</button></div>
    <div className="jw-publication">
      <Radio size={22} aria-hidden="true"/><div><b>Approved set</b><small>{live ? 'Reachable' : 'Unavailable'}</small></div>
      <div className="jw-labels">{published.map(key => <code key={key}>{key}</code>)}</div>
      <div className="jw-publish-actions">
        <button type="button" disabled={published.includes('K2')} onClick={() => changed(() => setPublished([...published, 'K2']), 'Published K2. Existing verifier caches did not update automatically.')}>Publish K2</button>
        <button type="button" disabled={signer === 'K2'} onClick={() => changed(() => setSigner('K2'), 'Issuer moved to K2. Check both verifiers before ending overlap.')}>Activate K2 signer</button>
        <button type="button" disabled={!published.includes('K1') || signer === 'K1'} onClick={() => changed(() => setPublished(published.filter(key => key !== 'K1')), 'K1 left the published set. Cached keys and grant expiration retain their own clocks.')}>Retire K1</button>
      </div>
    </div>
    <div className="jw-specimens" aria-label="Grant generation to probe">
      <small>Signer {signer}</small>
      {(['K1', 'K2'] as const).map(key => <button key={key} type="button" aria-pressed={sample === key}
        onClick={() => changed(() => setSample(key), 'Compare the same grant at both verifiers.')}>Probe {key} grant</button>)}
    </div>
    <div className="jw-verifier-board">{services.map(service => {
      const local = cache[service], result = probes[service]
      return <section key={service} aria-label={service + ' local cache'} data-probe={result?.kind}>
        <div><Database size={18} aria-hidden="true"/><b>{service}</b><small>{local.changed === null ? 'Never fetched' : `Fetched T+${local.changed} · expires T+${local.until}`}</small></div>
        <div className="jw-labels">{local.material.map(key => <code key={key}>{key}</code>)}<small>{clock >= local.until ? 'No fresh key' : 'Fresh cache'}</small></div>
        <button type="button" onClick={() => refresh(service)}>Refresh {service}</button>
        <button type="button" onClick={() => probe(service)}>Verify at {service}</button>
        <strong>{result?.note ?? 'Awaiting verification'}</strong>
      </section>
    })}</div>
    <Readout>{message} {goals.filter(goal => seen.includes(goal)).length}/5 observations.</Readout>
    <div className="ds-tools"><button type="button" onClick={() => {
      setClock(0); setLive(true); setPublished(['K1']); setSigner('K1'); setSample('K1')
      setCache(startCache); setProbes({}); setSeen([]); setMessage('Harbor cached K1. Depot has never fetched.'); report()
    }}>Restart key exercise</button>
    <small>Fixed policy in this lab. A lookup can refresh only the approved source. K1 grants expire at T+6. K2 validity is held constant. Real decoder policies vary.</small></div>
  </Station>
}

const candidates = [
  { label: 'Reports publication K2', origin: 'Approved Reports issuer', use: 'Signature', algorithm: 'RS256', match: true },
  { label: 'Separate publication K2', origin: 'Different issuer', use: 'Signature', algorithm: 'RS256', match: false },
  { label: 'Reports encryption K2', origin: 'Approved Reports issuer', use: 'Encryption', algorithm: 'RSA-OAEP', match: false },
] as const
export function TrustedJwkSelector({ report }: Props) {
  const [position, setPosition] = useState(0)
  const [held, setHeld] = useState<number[]>([])
  const [verified, setVerified] = useState(false)
  const [info, setInfo] = useState('')
  const item = candidates[position]
  function compare() {
    const next = item.match ? held : [...new Set([...held, position])]
    setHeld(next); setVerified(verified || item.match)
    setInfo(item.match ? 'Candidate is eligible for the configured signature operation. The actual JWT still has to verify.'
      : 'Candidate held. Key label K2 alone leaves issuer and usage unresolved.')
    report(next.length === 2 && (verified || item.match))
  }
  return <Station title="Keep the same key label and change the evidence." variant="jw-picker">
    <div className="jw-specimens">{candidates.map(({ label }, index) => <button type="button" key={label} aria-pressed={position === index}
      onClick={() => { setPosition(index); setInfo(''); report() }}><KeyRound size={15} aria-hidden="true" /> {label}</button>)}</div>
    <dl className="jw-candidate-data">
      <div><dt>Origin</dt><dd>{item.origin}</dd></div><div><dt>Use</dt><dd>{item.use}</dd></div>
      <div><dt>Algorithm</dt><dd>{item.algorithm}</dd></div>
    </dl>
    <button type="button" className="ds-advance" onClick={compare}>Compare to the Reports trust policy</button>
    <Readout>{info || 'Reports uses the configured issuer and admits RS256 signature candidates.'} {held.length + Number(verified)}/3 compared.</Readout>
  </Station>
}
