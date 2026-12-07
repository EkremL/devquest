
export type Catalog = 'ledger' | 'ledger_stage'
export type StartupConfig = { managed: boolean; scan: boolean; eagerDatabase: boolean; databaseOnline: boolean; publicLive: boolean; catalog: Catalog }
export type TraceEvent = { name: string; lane: 'Build' | 'Bootstrap' | 'Serving' | 'Dependency'; ms: number; status: 'passed' | 'blocked'; detail: string; artifact: string }

export const bootFixture: StartupConfig = { managed:true, scan:true, eagerDatabase:false, databaseOnline:true, publicLive:true, catalog:'ledger' }

export function bootTrace(config: StartupConfig): TraceEvent[] {
  const resolve = {
    name:'Resolve',lane:'Build',ms:18,status:config.managed?'passed':'blocked',
    detail:config.managed?'Boot 4.1.0 selected the managed Security 7.1.0 baseline.':'The pinned override was rejected by this fixture’s version-alignment check.',
    artifact:config.managed?'spring-boot-starter-parent 4.1.0':'spring-security.version = 6.5.x',
  } satisfies TraceEvent
  if(!config.managed)return [resolve]
  const events:TraceEvent[] = [
    resolve,
    {name:'Compile',lane:'Build',ms:21,status:'passed',detail:'The Java 25 sources compiled. No application context was created during this step.',artifact:'javac --release 25'},
    {name:'Create context',lane:'Bootstrap',ms:29,status:'passed',detail:config.scan?'Component scanning found the liveness handler.':'Context scanning finished. The controller was outside the scan root.',artifact:config.scan?'example.ledger.web.LiveController':'scan root: example.ledger'},
  ]
  if(config.eagerDatabase) {
    events.push({name:'Require database',lane:'Dependency',ms:23,status:config.databaseOnline?'passed':'blocked',
      detail:config.databaseOnline?'The explicit startup validator opened a database connection.':'The startup validator requires SQL. The listener is unavailable and the context cannot finish.',
      artifact:'fixture startup validator'})
    if(!config.databaseOnline)return events
  }
  events.push({name:'Listen',lane:'Serving',ms:15,status:'passed',detail:'The modeled server reached its HTTP listening gate. Test the mapped route and database independently.',artifact:'HTTP listener · loopback'})
  return events
}

export type Request = 'live' | 'private'
export function responseFor(config: StartupConfig, request: Request) {
  if(!bootTrace(config).some(event=>event.name==='Listen'))return 'No HTTP listener'
  if(request==='private'||!config.publicLive)return '401 · WWW-Authenticate'
  if(!config.scan)return '404 · no mapped handler'
  return '200 · alive'
}

export function queryFor(config: StartupConfig) {
  if(!bootTrace(config).some(event=>event.name==='Listen'))return 'Application probe unavailable'
  if(!config.databaseOnline)return 'SQL unavailable · connection refused'
  return 'SQL returned · '+config.catalog+' / ledger_app'
}
