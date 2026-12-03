import { useState, type ComponentType } from 'react'
import { BadgeCheck, Braces, Clipboard, Fingerprint, Globe, KeyRound, Network, Server, ShieldCheck, UserRound } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath, type PathNode } from './MissionPrimitives'
import { SecurityDecisionPlayground } from './SecurityDecisionPlayground'
import { AccessClock, RefreshLedger, RevocationRoutes, TokenDispatch, TokenIncident } from './TokenLifecycleLab'
import { ClaimsBench, EnvelopeInspector, JwtDesignReview, KeyBoundary, VerificationGate } from './JwtFoundationsLab'
import { DefaultPolicyLab, EnforcementLab, FailureLab, PermissionMatrix, PolicyReleaseReview } from './PolicyLab'
import { CarrierInspector, EncodingExplorer, HttpInvestigation, RequestBuilder, ResponseConsole, TransportExplorer } from './HttpLab'
import { CookieWorkbench, DistributedSessionLab, LogoutLab, RotationExplorer, SessionIncident, SessionTimeMachine, SignInSequence } from './SessionControlLab'
import { FilterPathDebugger, HandlerRouting, MatcherExplorer, MissingChallengeLab, RequestTriage,
  ResponseContractLab, SecurityIncident } from './SecurityResponseLab'
import { MechanismReview, MechanismRoute, StatePlacement, StorageAudit, WithdrawalBench } from './MechanismLab'
import { AuthIncident, ContainmentProbe, ObservabilityAudit, SessionBoundary, SignalTriage } from './ThreatLab'
import { BoundaryTrace, SpringContract, SpringDomain, SpringIdentity, SpringProtection } from './SpringBoundaryLab'
import { ChainRouter, FilterOrder, ObserveChain, ServletCall, ServletDelegates } from './ServletFlowLab'
import { ContextCabinet, ContextLifecycle, ContextRelease, ContextThreads, ContextTrust } from './ContextLab'
import { AccountProjection, PasswordComparison, ProviderOutcome, ProviderRelease, ProviderRouter } from './ProviderLab'
import { RestCaller, RestChain, RestExchanges, RestRelease, RestTrace } from './RestFixtureLab'
import { BrowserGates, ConfigRelease, RouteInventory, RuleStack, SessionContinuity } from './ConfigReviewLab'
import { AccountLifecycle, ConstraintProbe, IdentityGraph, IdentityReview, MembershipTrace } from './IdentityModelLab'
import { PasswordRollout, UpgradeTrace, VerificationBench, VerifierInspector, WorkBudget } from './PasswordStorageLab'
import { RegistrationBinding, RegistrationLayers, RegistrationRace, RegistrationReceipt, RegistrationWrite } from './RegistrationLab'
import { AuthorityProjection, DetachedProjection, LoadedAccount, LoadedStatus, LookupFailures } from './UserLoadingLab'
import { AccountGate, ContextContinuity, LoginAudit, LoginCommand, ManagerTrace } from './PasswordLoginLab'
import { CredentialContracts, ErrorCorrelation, ErrorOwner, ErrorRelease, ProblemResponse } from './ApiErrorsLab'
import { RevocationTrace, TokenClaims, TokenClock, TokenContractReview, TokenPurpose } from './TokenDesignLab'
import { KeyCapabilities, KeyPolicy, KeyProvision, RotationTimeline, VerificationRelease } from './CryptoKeysLab'
import { IssuanceClaims, IssuanceRelease, IssuanceTrace, RecipientPolicy, TokenResponse } from './AccessIssuanceLab'
import { DecoderTrace, ValidationProfile, ValidationRelease, ValidationTriage, ValidationWindow } from './AccessValidationLab'
import { BearerCarrier, BearerCleanup, BearerDispatch, BearerGrants, BearerProof } from './BearerFlowLab'
import { DispatchMatrix, FilterEvidence, FilterHandoff, FilterOrdering, FilterReview } from './OnceFilterLab'
import { ResourceConverter, ResourceOwnership, ResourceRelease, ResourceWire, ResourceWiring } from './ResourceServerLab'
import { StatelessFreshness, StatelessLogout, StatelessRevocation, StatelessStorage, StatelessTrace } from './StatelessSessionLab'
import { ModelMatrix, ModelRelationship, ModelAttributes, ModelEnforcement, ModelRollout } from './AuthorizationModelsLab'
import { AuthorityComparator, AuthorityRelease, AuthoritySnapshot, AuthoritySources, RolePermissionProjection } from './SpringAuthoritiesLab'
import { RequestGate, RequestMethod, RequestOrder, RequestFallback, RequestRegression } from './RequestAuthorizationLab'
import { MethodActivation, MethodArguments, MethodTiming, MethodEntrypoints, MethodRelease } from './MethodSecurityLab'
import { OwnershipEvidence, OwnershipOperations, OwnershipOverride, OwnershipBoundary, OwnershipRelease } from './OwnershipChecksLab'
import { TeamRoster, TeamScope, TeamRefresh, TeamPolicyCallers, TeamRegression } from './TeamPoliciesLab'
import { ArchitecturePlacement, ArchitectureTrace, ArchitectureAdapters, ArchitectureConsistency, ArchitectureRelease } from './AuthorizationArchitectureLab'
import { AccessWindow, ContinuityCompare, CredentialDestination, ClientRenewalReview, RenewalRelease } from './RefreshFoundationsLab'
import { RefreshEnvelope, RefreshStorage, RefreshEntity, RefreshRecordTimeline, RefreshModelRelease } from './RefreshModelLab'
import { RenewalRequest, RenewalProof, RenewalEligibility, RenewalStaging, RenewalCommit } from './RefreshFlowLab'
import { RotationTransition, RotationLineage, RotationReuse, RotationRace, RotationResponse } from './RotationReuseLab'
import { LogoutBoundary, LogoutWindow, LogoutDenyList, LogoutScope, LogoutAccountReview } from './LogoutRevocationLab'
import { DeviceDirectory, DeviceRevocation, DeviceQuota, DeviceEvidence, DeviceReleaseReview } from './DeviceSessionLab'
import { CorsOrigin, CorsTrace, CorsPolicy, CorsCredentials, CorsRelease } from './CorsLab'
import { CsrfInventory, CsrfTrace, CsrfCookiePolicy, CsrfRepositories, CsrfRelease } from './CsrfLab'
import { TransportChannels, StorageLifecycle, ScriptBoundary, BffTrace, TransportRelease } from './TransportLab'
import { EdgeTransport, HstsTimeline, ResponsePolicy, CacheCookie, EdgeRelease } from './HttpsLab'
import { SecretSources, SecretAccess, SigningRotation, RepositoryBoundary, SecretRelease } from './SecretManagementLab'
import { LoginBudgets, LockoutClock, ChallengeReview, LoginTelemetry, AbuseRelease } from './AbuseProtectionLab'
import { ValidationPipeline, WritableProjection, PublicErrors, SafeErrorCorrelation, FailureRelease } from './SafeErrorsLab'
import { QueryBindings, SortContracts, StoredTextTrace, UploadAdmission, InjectionRelease } from './InjectionBoundaryLab'
import { AuditEventLedger, AuditCommitTrace, AuditSafeFields, AuditRetentionBoard, AuditIncidentReview } from './AuditPrivacyLab'
import { LayeredReportTrace, IndependentGuards, LayeredOperations, DependencyReview, LayeredRelease } from './DefenseDepthLab'
import { SecurityTestLayers, MissingFilterEvidence, SecurityScenarioMatrix, SecurityFixtureReview, SecurityEvidenceRelease } from './SecurityTestStrategyLab'
import { RegistrationUnitTrace, AccountUnitMatrix, UnitAssertionBench, RefreshUnitTrace, AuthUnitRegression } from './AuthUnitLab'
import { SecurityContextInspector, TestAuthorityBench, TestRequestTrace, TestPrincipalCompatibility, SpringTestRepair } from './SpringContextLab'
import { EndpointPathTest, EndpointAuthorityMatrix, EndpointScopeTest, EndpointErrorAssertions, EndpointRegressionReview } from './EndpointTestsLab'
import { BearerFixtureTrace, JwtClaimMatrix, JwtCoverageBench, JwtAuthorityEvidence, JwtRegressionReview } from './JwtTestsLab'
import { IntegrationStartup, IntegrationBinding, RepositoryEvidence, AuthenticationIntegrationJourney, IntegrationCiReview } from './ContainerIntegrationLab'
import { SecurityDecisionTrace, SecurityMatcherBench, FilterObservationBench, BrowserEvidenceDesk, DebugIncidentReview } from './SpringDebugLab'
import { RequestPolicyRepair, VerifiedContextRepair, CredentialConfigInspector, BrowserPolicyReview, ConfigurationRegression } from './ConfigurationRepairLab'
import { DistributedRoles, CredentialRoute, PolicyPlacement, FailureDomain, TrustBoundaryReview } from './DistributedTrustLab'
import { IssuedGrantFlow, SigningCapability, VerificationKeyHandoff, ServiceTokenPolicy, DistributedGrantReview } from './IssuedTokenLab'
import { RsaEvidence, PublicSetInspector, KeyCacheTrace, RotationTimeline as JwkRotationTimeline, KeyIncidentReview } from './JwkRotationLab'
import { EdgeDecisionTrace, RecordEnforcement, RelayProvenance, EdgeAvailability, GatewayBoundaryReview } from './GatewayTrustLab'
import { PropagationStrategies, RecipientPrivilege, DelegationEvidence, CorrelationPrivacy, PropagationReview } from './IdentityPropagationLab'
import { WorkloadBoundaryBench, MachineCredentialBoard, MutualPeerInspector, MachineRotationBench, WorkloadPermissionReview } from './MachineTrustLab'
import { OAuthCodeTrace, PkceEvidenceBench, OAuthTokenPaths, OAuthScopeBench, OAuthProtocolReview } from './OAuthFoundationsLab'
import { OidcLoginTrace, OidcTokenRouter, OidcValidationBench, OidcDiscoveryBench, OidcIdentityReview } from './OidcTrustLab'
import { AccountLifecycleBench, IdentityPlatformExplorer, AuthenticationPolicyBench, IdentityStrategyBench, IdentityPlatformReview } from './IdentityPlatformLab'
import { ArchitectureEvidenceDesk, WorkplaceDecisionTrace, CredentialProvenanceDesk, WorkplaceOutageBench, SafeArchitectureMap } from './ArchitectureMappingLab'
import { ReleaseBoundaryAudit, ReleaseLifecycleBench, ResiliencePrivacyReview, ReleaseEvidenceReview, ReleaseDecisionConsole } from './ReleaseArchitectureLab'
import { DocumentationEvidence, DocumentationFlow, ApiContractWorkshop, DecisionEvidenceWorkshop, DocumentationPreview } from './DocumentationWorkshop'
import { DeliveryEnvironment, MigrationEvidence, PipelineEvidence, RepositoryHygiene, ReleaseHandoff } from './DeliveryCommandCenter'
import { RepositoryExplorer, LearningSequence, DocumentationClaims, GitMilestone, RepositoryHandoff } from './RepositoryWorkshop'
import { ToolchainInspector, DependencyPlan, DatabaseConnectivity, EnvironmentDiagnostics, EnvironmentReadiness } from './EnvironmentWorkshop'
import { BootstrapLayout, StartupTrace, ProbeBehavior, FirstTestBench, BaselineReview } from './BaselineWorkshop'
import type { MissionId, ReportActivity } from './missionIds'
import './missions.css'

const evidenceOptions = [
  { id: 'claim', label: 'Name only' },
  { id: 'valid', label: 'Valid session' },
  { id: 'invalid', label: 'Expired session' },
] as const
type Evidence = typeof evidenceOptions[number]['id']
const evidenceResults = {
  claim: { title: 'No principal established', detail: 'The name selects the claimed account. With no evidence, the verifier cannot bind this request to Maya.', verifier: 'No evidence', principal: 'Not established', tone: 'pending' },
  valid: { title: 'Maya established', detail: 'The verifier matched a current session to Maya. Policy can now evaluate what she may do.', verifier: 'Session accepted', principal: 'Maya', tone: 'trusted' },
  invalid: { title: 'Session rejected', detail: 'An expired session did not establish a caller. The account name is still only a claim.', verifier: 'Session expired', principal: 'Not established', tone: 'rejected' },
} as const

function EvidenceCircuit({ report }: { report: ReportActivity }) {
  const [evidence, setEvidence] = useState<Evidence>('claim')
  const [runs, setRuns] = useState<Evidence[]>([])
  const [observed, setObserved] = useState(false)
  const result = evidenceResults[evidence]
  function verify() {
    const next = [...runs, evidence]
    setRuns(next)
    setObserved(true)
    report(next.includes('valid') && next.includes('invalid'))
  }
  return <div className="mx-canvas mx-evidence">
    <LabHeading label="Evidence circuit" title="Who is actually making this request?">
      Hold Maya’s account name constant. Change the evidence and compare a valid session with an expired one.
    </LabHeading>
    <div className="mx-toolbar">
      <Switcher label="Presented evidence" options={evidenceOptions} value={evidence} onChange={choice => {
        setEvidence(choice); setObserved(false); report()
      }}/>
      <button type="button" className="primary-button" onClick={verify}><Fingerprint size={17} aria-hidden="true"/>Verify evidence</button>
    </div>
    <TechnicalPath label="Claim to authenticated caller" nodes={[
      { id:'claim', label:'Claim', value:'account = Maya', icon:UserRound, tone:'identity' },
      { id:'evidence', label:'Evidence', value:evidenceOptions.find(choice => choice.id === evidence)!.label, icon:KeyRound, tone:'identity' },
      { id:'verifier', label:'Verifier', value:observed ? result.verifier : 'Awaiting check', icon:Fingerprint, tone:observed ? result.tone : 'pending', boundary:true },
      { id:'principal', label:'Caller', value:observed ? result.principal : 'Unresolved', icon:BadgeCheck, tone:observed ? result.tone : 'quiet' },
    ]}/>
    <Feedback title={observed ? result.title : 'Awaiting verification'} tone={observed ? result.tone : 'pending'}>
      {observed ? result.detail : 'The claim and the evidence have reached the verification boundary.'}
    </Feedback>
  </div>
}

const contextOptions = [
  { id:'anonymous', label:'Anonymous request' },
  { id:'human', label:'Browser session' },
  { id:'workload', label:'Scheduled exporter' },
] as const
type Context = typeof contextOptions[number]['id']
const contextDetails = {
  anonymous: {
    Authentication:['AnonymousAuthenticationToken','This illustrative configuration supplies a non-null anonymous token. The token is still anonymous.'],
    Principal:['"anonymousUser"','The configured placeholder does not identify a signed-in person.'],
    Authorities:['[ROLE_ANONYMOUS]','An anonymous authority is not a grant to read protected tasks.'],
  },
  human:{
    Authentication:['UsernamePasswordAuthenticationToken','The illustrative servlet login has established a human account. The browser’s later request restores the session context.'],
    Principal:['UserDetails("Maya")','This configured principal represents Maya. The browser is the client and Maya is the human user.'],
    Authorities:['[ task:read ]','The application can evaluate this grant, followed by the stored workspace.'],
  },
  workload:{
    Authentication:['JwtAuthenticationToken','This example assumes the API already validated a token issued for the scheduled workload.'],
    Principal:['Jwt · sub=nightly-exporter','Here the configured principal is a Jwt. The service is the calling actor and the client on this hop.'],
    Authorities:['[ task:read ]','The example maps a workload grant to task:read. Authority mapping depends on configuration.'],
  },
} as const
type ContextField = keyof typeof contextDetails.anonymous
const fields: ContextField[] = ['Authentication','Principal','Authorities']

function ContextInspector({ report }: { report: ReportActivity }) {
  const [context, setContext] = useState<Context>('anonymous')
  const [field, setField] = useState<ContextField>('Authentication')
  const [visits, setVisits] = useState<string[]>([])
  const [value, detail] = contextDetails[context][field]
  function inspect(next: ContextField) {
    const visited = [...visits, context + '/' + next]
    setField(next)
    setVisits(visited)
    report(visited.includes('anonymous/Principal') && ['human', 'workload'].some(actor =>
      visited.includes(actor + '/Principal') && visited.includes(actor + '/Authorities')))
  }
  return <div className="mx-canvas mx-inspector">
    <LabHeading label="Object inspector" title="What does the application know?">
      Inspect the anonymous principal, then inspect a verified principal and its authorities.
    </LabHeading>
    <Switcher label="Context scenario" options={contextOptions} value={context} onChange={choice => {
      setContext(choice); setField('Authentication'); report()
    }}/>
    <div className="mx-inspector-body">
      <div className="mx-object" role="group" aria-label="SecurityContext fields">
        <div><Braces size={18} aria-hidden="true"/> SecurityContext</div>
        {fields.map(name => <button key={name} type="button" aria-pressed={name === field} onClick={() => inspect(name)}>
          {name}
        </button>)}
      </div>
      <div className="mx-object-value" role="status" aria-atomic="true">
        <span className="mx-label">{field === 'Principal' ? 'getPrincipal()' : field === 'Authorities' ? 'getAuthorities()' : 'getAuthentication()'}</span>
        <code>{value}</code>
        <p>{detail}</p>
      </div>
    </div>
    <p className="mx-footnote">Illustrative Spring Security objects. This inspector reads no DevQuest authentication state.</p>
  </div>
}

function AccessExperiment({ report }: { report: ReportActivity }) {
  const [seen, setSeen] = useState({ allowed:false, blocked:false })
  return <div className="mx-access">
    <p className="mx-instruction">Correctly predict and run an allowed request and a blocked request. Compare the paths.</p>
    <SecurityDecisionPlayground onExperiment={() => report()} onRun={(actual, prediction) => {
      if (actual !== prediction) return
      const next = { allowed:seen.allowed || actual === 200, blocked:seen.blocked || actual !== 200 }
      setSeen(next)
      report(next.allowed && next.blocked)
    }}/>
    <p className="mx-footnote" role="status">Cases verified in this activity: {seen.allowed ? 'allowed observed' : 'allowed pending'} · {seen.blocked ? 'blocked observed' : 'blocked pending'}.</p>
  </div>
}

const steps = [
  { id:'grant', label:'Read grant', line:'contains(', detail:'The action check needs a trusted task:read grant. A matching workspace cannot replace it.' },
  { id:'scope', label:'Workspace match', line:'equals(', detail:'The stored workspace must match the caller’s authorized scope. A read grant alone cannot satisfy this check.' },
  { id:'join', label:'Final decision', line:'return canRead', detail:'Only both true values allow the read. Authentication has already occurred before this policy runs.' },
] as const

export function PolicyWalkthrough({ text }: { text: string }) {
  const [active, setActive] = useState<typeof steps[number]['id']>('grant')
  const [copyStatus, setCopyStatus] = useState('')
  const step = steps.find(item => item.id === active)!
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('Java example copied.')
    } catch {
      setCopyStatus('Clipboard unavailable. You can select and copy the code.')
    }
  }
  return <div className="mx-code">
    <div className="mx-toolbar"><Switcher label="Inspect Java policy" options={steps} value={active} onChange={setActive}/>
      <button type="button" className="secondary-button" onClick={() => void copy()}><Clipboard size={16} aria-hidden="true"/>Copy Java</button>
    </div>
    <div className="mx-footnote" role="status">{copyStatus}</div>
    <CodeSample language="java" text={text} wrap activeLine={text.split('\n').findIndex(line => line.includes(step.line))}/>
    <p role="status">{step.detail}</p>
  </div>
}

const boundaryOptions = [
  { id:'claim', label:'Forwarded JSON name' },
  { id:'validated', label:'Validated session evidence' },
] as const
type Source = typeof boundaryOptions[number]['id']
const boundarySites = [
  { id:'client', label:'Client', icon:Globe },
  { id:'verifier', label:'Evidence verifier', icon:Fingerprint },
  { id:'policy', label:'Policy decision', icon:ShieldCheck },
  { id:'resource', label:'Enforced access', icon:Server },
] as const
const boundaryDetail = {
  client:['Caller input', 'The client can send a name or evidence. Its payload cannot assign itself an identity or a grant.'],
  verifier:['Trust boundary', 'The Task API validates configured evidence for this request. An ordinary JSON name does not establish delegation. A validated session can establish its caller.'],
  policy:['Decision responsibility', 'The policy consumes server-established identity, grant and the stored resource scope. The JSON-only path stops before this decision.'],
  resource:['Enforcement responsibility', 'The resource server must gate the data operation on the decision. These responsibilities can share a single physical application.'],
} as const

function BoundaryExplorer({ report }: { report: ReportActivity }) {
  const [source, setSource] = useState<Source>('claim')
  const [site, setSite] = useState('client')
  const [visited, setVisited] = useState<string[]>([])
  const valid = source === 'validated'
  const values = valid ? ['Session presented','Verified context','Evaluate policy','Enforce result'] : ['Name presented','No trusted evidence','Not reached','Not reached']
  const nodes: PathNode[] = boundarySites.map((node, index) => ({
    ...node, value:values[index], boundary:index === 1,
    tone:index === 0 ? 'identity' : valid ? 'trusted' : index === 1 ? 'rejected' : 'quiet',
  }))
  const [title, detail] = boundaryDetail[site as keyof typeof boundaryDetail]
  function inspect(id: string) {
    setSite(id)
    const next = [...visited, source + '/' + id]
    setVisited(next)
    report(next.includes('claim/verifier') && next.includes('validated/policy') && next.includes('validated/resource'))
  }
  return <div className="mx-canvas mx-boundary">
    <LabHeading label="Architecture explorer" title="Follow what crosses the boundary">
      Inspect the verifier for a JSON name. Switch evidence, then inspect the decision and enforcement stages.
    </LabHeading>
    <Switcher label="Evidence crossing the boundary" options={boundaryOptions} value={source} onChange={choice => {
      setSource(choice); setSite('client'); report()
    }}/>
    <TechnicalPath label="Trust boundary traversal" nodes={nodes} selected={site} onSelect={inspect}/>
    <Feedback title={title} tone={site === 'verifier' && !valid ? 'rejected' : valid ? 'trusted' : 'pending'}>{detail}</Feedback>
  </div>
}

const audit = [
  { id:'deploy', time:'18:42', label:'Deployment', summary:'Maya enabled the export schedule.', detail:'deployment.actor = maya\noperation = enable_schedule' },
  { id:'verify', time:'02:13', label:'Runtime verification', summary:'The API validated the job identity.', detail:'verified.principal = nightly-exporter\nmechanism = workload authentication' },
  { id:'read', time:'02:13', label:'Protected read', summary:'The task read policy allowed the job.', detail:'resource = task:17\nverified.principal = nightly-exporter\ndisplay.actor = maya\ndecision = allow' },
] as const

function AuditInvestigation({ report }: { report: ReportActivity }) {
  const [selected, setSelected] = useState<typeof audit[number]['id']>('deploy')
  const [opened, setOpened] = useState<string[]>([])
  const [finding, setFinding] = useState<'maya'|'job'|null>(null)
  const event = audit.find(item => item.id === selected)!
  const hasEvidence = opened.includes('verify') && opened.includes('read')
  return <div className="mx-canvas mx-audit">
    <LabHeading label="Audit investigation" title="Who read Task 17 at 02:13?">
      The report displays Maya. Open the runtime verification and protected read records. Attribute the operation using their evidence.
    </LabHeading>
    <div className="mx-audit-body">
      <ol className="mx-timeline" aria-label="Sanitized audit event timeline">
        {audit.map(item => <li key={item.id}><button type="button" aria-pressed={selected === item.id} onClick={() => {
          setSelected(item.id); setOpened([...opened,item.id]); setFinding(null); report()
        }}><time>{item.time}</time><strong>{item.label}</strong></button></li>)}
      </ol>
      <div className="mx-log" role="status" aria-atomic="true">
        <p>{event.summary}</p><pre><code>{event.detail}</code></pre>
      </div>
    </div>
    <div className="mx-toolbar mx-verdict" role="group" aria-label="Attribute the protected read">
      <button type="button" className="secondary-button" aria-pressed={finding === 'maya'} onClick={() => {
        setFinding('maya'); report()
      }}>Attribute to Maya</button>
      <button type="button" className="secondary-button" aria-pressed={finding === 'job'} onClick={() => {
        setFinding('job'); report(hasEvidence)
      }}>Attribute to the exporter</button>
    </div>
    {finding && (finding === 'maya'
      ? <Feedback title="Inspect the runtime record again" tone="rejected">The display field carried the deployment actor. The API used the verified runtime principal for the read.</Feedback>
      : hasEvidence
        ? <Feedback title="Runtime attribution resolved" tone="trusted">The exporter was the authenticated caller. Keep Maya’s deployment action as a separate event.</Feedback>
        : <Feedback title="Collect both pieces of runtime evidence" tone="pending">Open the verification and protected read records to support the attribution.</Feedback>)}
  </div>
}

const reviewFields = [
  { name:'caller', label:'Established caller', choices:['Maya','nightly-exporter','No verified caller'] },
  { name:'evidence', label:'Trusted evidence', choices:['Deployment metadata','Validated workload session','Name in the JSON body'] },
  { name:'decision', label:'Policy result', choices:['Allow read','Stop at authentication','Stop at workspace check'] },
] as const
const expectedReview = ['nightly-exporter','Validated workload session','Stop at workspace check']
const reviewReasons = [
  'The audit actor describes deployment. The verified client for this request is the exporter.',
  'Use the verifier’s accepted evidence. Metadata and incoming JSON cannot bind the request to an identity.',
  'The action grant passes. Task 17 is stored in South, outside the exporter’s North scope.',
]

function RequestReview({ report }: { report: ReportActivity }) {
  const [result, setResult] = useState<number | null>(null)
  return <div className="mx-canvas mx-review">
    <LabHeading label="Final request review" title="Decide what gets through">
      Complete the decision record for a scheduled request. The browser exercise ends at the policy boundary.
    </LabHeading>
    <dl className="mx-review-evidence">
      <div><dt>Deployment actor</dt><dd>Maya</dd></div>
      <div><dt>Verifier record</dt><dd>Accepted workload session for nightly-exporter</dd></div>
      <div><dt>Trusted grant and scope</dt><dd>task:read · North</dd></div>
      <div><dt>Stored Task 17 workspace</dt><dd>South</dd></div>
    </dl>
    <form onChange={() => { setResult(null); report() }} onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const mismatch = reviewFields.findIndex((field, index) => data.get(field.name) !== expectedReview[index])
      setResult(mismatch)
      report(mismatch === -1)
    }}>
      <div className="mx-review-fields">{reviewFields.map(field => <label key={field.name}>
        {field.label}
        <select defaultValue="" name={field.name} required><option value="" disabled>Choose…</option>
          {field.choices.map(choice => <option key={choice}>{choice}</option>)}
        </select>
      </label>)}</div>
      <button type="submit" className="primary-button"><Network size={17} aria-hidden="true"/>Validate decision</button>
    </form>
    {result !== null && (result === -1
      ? <Feedback title="Decision record complete" tone="trusted">Verified workload, permitted action, out-of-scope task. Enforce the refusal before any protected data is returned.</Feedback>
      : <Feedback title={'Revisit ' + reviewFields[result].label.toLowerCase()} tone="rejected">{reviewReasons[result]}</Feedback>)}
  </div>
}

const activities = {
  'verify-evidence': EvidenceCircuit,
  'inspect-context': ContextInspector,
  'decide-access': AccessExperiment,
  'trace-boundary': BoundaryExplorer,
  'attribute-request': AuditInvestigation,
  'review-request': RequestReview,
  'build-export-grants': PermissionMatrix,
  'repair-default-policy': DefaultPolicyLab,
  'simulate-policy-failure': FailureLab,
  'trace-export-enforcement': EnforcementLab,
  'review-export-release': PolicyReleaseReview,
  'build-http-request': RequestBuilder,
  'inspect-basic-encoding': EncodingExplorer,
  'trace-http-transport': TransportExplorer,
  'inspect-http-carriers': CarrierInspector,
  'diagnose-http-response': ResponseConsole,
  'investigate-http-incident': HttpInvestigation,
  'follow-session-signin': SignInSequence,
  'inspect-session-cookie': CookieWorkbench,
  'advance-session-clock': SessionTimeMachine,
  'trace-shared-session': DistributedSessionLab,
  'rotate-session-id': RotationExplorer,
  'verify-session-logout': LogoutLab,
  'investigate-session-incident': SessionIncident,
  'triage-security-request': RequestTriage,
  'trace-security-filters': FilterPathDebugger,
  'route-security-handler': HandlerRouting,
  'repair-security-response': ResponseContractLab,
  'match-security-rule': MatcherExplorer,
  'debug-lab-challenge': MissingChallengeLab,
  'investigate-security-incident': SecurityIncident,
  'dispatch-token-pair': TokenDispatch,
  'validate-token-window': AccessClock,
  'compare-token-revocation': RevocationRoutes,
  'rotate-refresh-family': RefreshLedger,
  'resolve-token-contract': TokenIncident,
  'inspect-jwt-envelope': EnvelopeInspector,
  'evaluate-jwt-claims': ClaimsBench,
  'compare-jwt-keys': KeyBoundary,
  'verify-jwt-policy': VerificationGate,
  'review-jwt-architecture': JwtDesignReview,
  'route-mechanism': MechanismRoute,
  'probe-withdrawal': WithdrawalBench,
  'trace-mechanism-state': StatePlacement,
  'audit-mechanism-storage': StorageAudit,
  'review-mechanism-choice': MechanismReview,
  'triage-auth-signals': SignalTriage,
  'verify-session-boundary': SessionBoundary,
  'review-auth-observability': ObservabilityAudit,
  'probe-auth-containment': ContainmentProbe,
  'confirm-auth-incident': AuthIncident,
  'cross-spring-boundary': BoundaryTrace,
  'inspect-spring-evidence': SpringIdentity,
  'compare-spring-protections': SpringProtection,
  'audit-spring-policy': SpringDomain,
  'review-spring-boundary': SpringContract,
  'follow-servlet-call': ServletCall,
  'inspect-servlet-delegates': ServletDelegates,
  'route-servlet-chain': ChainRouter,
  'order-servlet-observer': FilterOrder,
  'confirm-servlet-evidence': ObserveChain,
  'open-auth-context': ContextCabinet,
  'compare-context-trust': ContextTrust,
  'walk-context-lifecycle': ContextLifecycle,
  'compare-context-threads': ContextThreads,
  'review-context-cleanup': ContextRelease,
  'route-auth-provider': ProviderRouter,
  'inspect-provider-account': AccountProjection,
  'compare-provider-proof': PasswordComparison,
  'trace-provider-result': ProviderOutcome,
  'review-provider-wiring': ProviderRelease,
  'build-rest-chain': RestChain,
  'send-rest-fixtures': RestExchanges,
  'inspect-rest-caller': RestCaller,
  'trace-rest-chain': RestTrace,
  'review-rest-release': RestRelease,
  'audit-config-order': RuleStack,
  'probe-config-inventory': RouteInventory,
  'compare-config-context': SessionContinuity,
  'compare-config-browser': BrowserGates,
  'review-config-release': ConfigRelease,
  'inspect-identity-graph': IdentityGraph,
  'trace-identity-memberships': MembershipTrace,
  'inspect-account-lifecycle': AccountLifecycle,
  'probe-identity-constraints': ConstraintProbe,
  'review-identity-contract': IdentityReview,
  'inspect-password-verifiers': VerifierInspector,
  'budget-password-work': WorkBudget,
  'trace-password-upgrade': UpgradeTrace,
  'verify-password-evidence': VerificationBench,
  'review-password-rollout': PasswordRollout,
  'bind-registration-request': RegistrationBinding,
  'race-registration-key': RegistrationRace,
  'prepare-registration-write': RegistrationWrite,
  'trace-registration-layers': RegistrationLayers,
  'review-registration-receipt': RegistrationReceipt,
  'inspect-loaded-account': LoadedAccount,
  'map-loaded-authorities': AuthorityProjection,
  'map-loaded-status': LoadedStatus,
  'audit-loaded-failures': LookupFailures,
  'detach-account-snapshot': DetachedProjection,
  'construct-password-login': LoginCommand,
  'trace-password-manager': ManagerTrace,
  'probe-password-account': AccountGate,
  'wire-password-context': ContextContinuity,
  'audit-password-login': LoginAudit,
  'shape-api-problems': ProblemResponse,
  'compare-api-credential-errors': CredentialContracts,
  'route-api-error-owner': ErrorOwner,
  'trace-api-error-id': ErrorCorrelation,
  'seal-api-error-contract': ErrorRelease,
  'review-token-purpose': TokenPurpose,
  'minimize-token-claims': TokenClaims,
  'probe-token-time': TokenClock,
  'trace-token-trust': RevocationTrace,
  'approve-token-contract': TokenContractReview,
  'compare-jwt-signing-roles': KeyCapabilities,
  'audit-jwt-key-policy': KeyPolicy,
  'prepare-jwt-key-material': KeyProvision,
  'rotate-jwt-keyset': RotationTimeline,
  'enforce-jwt-algorithm-boundary': VerificationRelease,
  'assemble-access-token': IssuanceTrace,
  'shape-access-claims': IssuanceClaims,
  'bind-access-recipient': RecipientPolicy,
  'project-access-response': TokenResponse,
  'review-access-issuance': IssuanceRelease,
  'trace-access-validation': DecoderTrace,
  'test-access-time-validation': ValidationWindow,
  'validate-access-profile': ValidationProfile,
  'triage-access-rejection': ValidationTriage,
  'compose-access-validators': ValidationRelease,
  'inspect-bearer-carrier': BearerCarrier,
  'trace-bearer-verification': BearerProof,
  'map-bearer-grants': BearerGrants,
  'deliver-bearer-context': BearerDispatch,
  'audit-bearer-cleanup': BearerCleanup,
  'inspect-once-dispatch': DispatchMatrix,
  'route-once-filter-evidence': FilterEvidence,
  'handoff-once-filter-context': FilterHandoff,
  'order-once-filter-boundary': FilterOrdering,
  'review-once-filter-design': FilterReview,
  'wire-resource-server': ResourceWiring,
  'map-resource-authorities': ResourceConverter,
  'audit-resource-rejections': ResourceWire,
  'compare-resource-owners': ResourceOwnership,
  'release-resource-defaults': ResourceRelease,
  'trace-stateless-requests': StatelessTrace,
  'inspect-stateless-storage': StatelessStorage,
  'compare-stateless-logout': StatelessLogout,
  'choose-stateless-revocation': StatelessRevocation,
  'test-stateless-freshness': StatelessFreshness,
  'inspect-model-matrix': ModelMatrix,
  'trace-model-relationships': ModelRelationship,
  'evaluate-model-attributes': ModelAttributes,
  'trace-model-enforcement': ModelEnforcement,
  'release-model-policy': ModelRollout,
  'inspect-authority-snapshot': AuthoritySnapshot,
  'evaluate-authority-contract': AuthorityComparator,
  'project-authority-roles': RolePermissionProjection,
  'reconcile-authority-sources': AuthoritySources,
  'release-authority-contract': AuthorityRelease,
  'inspect-request-gates': RequestGate,
  'compare-request-methods': RequestMethod,
  'order-request-policy': RequestOrder,
  'verify-request-fallback': RequestFallback,
  'release-request-regression': RequestRegression,
  'activate-method-guard': MethodActivation,
  'inspect-method-arguments': MethodArguments,
  'trace-method-result': MethodTiming,
  'compare-method-entrypoints': MethodEntrypoints,
  'release-method-policy': MethodRelease,
  'trace-ownership-evidence': OwnershipEvidence,
  'run-ownership-operation': OwnershipOperations,
  'inspect-ownership-override': OwnershipOverride,
  'compare-ownership-boundaries': OwnershipBoundary,
  'release-ownership-contract': OwnershipRelease,
  'trace-team-roster': TeamRoster,
  'compare-team-scope': TeamScope,
  'replay-team-membership': TeamRefresh,
  'align-team-policy-callers': TeamPolicyCallers,
  'release-team-regression': TeamRegression,
  'place-authorization-controls': ArchitecturePlacement,
  'trace-authorization-entry': ArchitectureTrace,
  'wire-authorization-adapters': ArchitectureAdapters,
  'align-authorization-entrypoints': ArchitectureConsistency,
  'release-authorization-architecture': ArchitectureRelease,
  'measure-refresh-access-window': AccessWindow,
  'compare-refresh-continuity': ContinuityCompare,
  'inspect-refresh-credential-purpose': CredentialDestination,
  'review-refresh-client-types': ClientRenewalReview,
  'release-refresh-foundations': RenewalRelease,
  'inspect-refresh-secret-shape': RefreshEnvelope,
  'choose-refresh-verifier': RefreshStorage,
  'inspect-refresh-session-relations': RefreshEntity,
  'trace-refresh-record-state': RefreshRecordTimeline,
  'release-refresh-session-model': RefreshModelRelease,
  'route-refresh-flow-request': RenewalRequest,
  'verify-refresh-flow-proof': RenewalProof,
  'trace-refresh-flow-eligibility': RenewalEligibility,
  'stage-refresh-flow-results': RenewalStaging,
  'release-refresh-flow-transaction': RenewalCommit,
  'run-rotation-transition': RotationTransition,
  'inspect-rotation-lineage': RotationLineage,
  'trace-rotation-reuse': RotationReuse,
  'serialize-rotation-writers': RotationRace,
  'release-rotation-response': RotationResponse,
  'inspect-logout-boundaries': LogoutBoundary,
  'measure-logout-access-window': LogoutWindow,
  'compare-logout-denylist': LogoutDenyList,
  'apply-logout-device-scope': LogoutScope,
  'release-logout-policy': LogoutAccountReview,
  'inspect-device-directory': DeviceDirectory,
  'revoke-one-device-grant': DeviceRevocation,
  'schedule-device-admission': DeviceQuota,
  'triage-session-evidence': DeviceEvidence,
  'review-device-release': DeviceReleaseReview,
  'compare-cors-origins': CorsOrigin,
  'trace-cors-exchange': CorsTrace,
  'repair-cors-allowlists': CorsPolicy,
  'check-cors-credential-exposure': CorsCredentials,
  'verify-cors-deployment': CorsRelease,
  'inventory-ambient-credentials': CsrfInventory,
  'trace-csrf-token-check': CsrfTrace,
  'compare-cookie-site-policy': CsrfCookiePolicy,
  'inspect-csrf-token-repositories': CsrfRepositories,
  'verify-csrf-route-policy': CsrfRelease,
  'inspect-credential-delivery': TransportChannels,
  'compare-browser-storage-lifecycle': StorageLifecycle,
  'audit-script-visibility': ScriptBoundary,
  'trace-bff-boundary': BffTrace,
  'verify-client-transport-design': TransportRelease,
  'inspect-edge-transport': EdgeTransport,
  'measure-hsts-lifetime': HstsTimeline,
  'compose-browser-response-policy': ResponsePolicy,
  'compare-cache-cookie-scope': CacheCookie,
  'check-https-release': EdgeRelease,
  'separate-secret-sources': SecretSources,
  'verify-secret-access-matrix': SecretAccess,
  'rotate-signing-key-safely': SigningRotation,
  'trace-secret-exposure-response': RepositoryBoundary,
  'review-secret-release': SecretRelease,
  'compare-login-budgets': LoginBudgets,
  'trace-lockout-and-backoff': LockoutClock,
  'review-challenge-accessibility': ChallengeReview,
  'triage-login-telemetry': LoginTelemetry,
  'verify-abuse-response': AbuseRelease,
  'trace-normalized-command': ValidationPipeline,
  'project-allowed-write-fields': WritableProjection,
  'compare-public-error-contracts': PublicErrors,
  'link-redacted-diagnostics': SafeErrorCorrelation,
  'verify-secure-failure': FailureRelease,
  'bind-query-values': QueryBindings,
  'resolve-query-identifiers': SortContracts,
  'trace-stored-text-rendering': StoredTextTrace,
  'validate-upload-boundary': UploadAdmission,
  'verify-injection-defenses': InjectionRelease,
  'classify-security-events': AuditEventLedger,
  'trace-committed-audit-events': AuditCommitTrace,
  'project-minimal-event-fields': AuditSafeFields,
  'evaluate-audit-retention': AuditRetentionBoard,
  'correlate-audit-incident': AuditIncidentReview,
  'trace-independent-layer-paths': LayeredReportTrace,
  'compare-control-independence': IndependentGuards,
  'route-security-operations': LayeredOperations,
  'prioritize-dependency-review': DependencyReview,
  'verify-layered-release': LayeredRelease,
  'explore-security-test-boundaries': SecurityTestLayers,
  'detect-missing-auth-evidence': MissingFilterEvidence,
  'verify-security-scenario-matrix': SecurityScenarioMatrix,
  'inspect-isolated-test-fixtures': SecurityFixtureReview,
  'review-security-evidence-plan': SecurityEvidenceRelease,
  'trace-registration-unit': RegistrationUnitTrace,
  'cover-account-unit-states': AccountUnitMatrix,
  'compare-auth-unit-assertions': UnitAssertionBench,
  'trace-refresh-unit': RefreshUnitTrace,
  'detect-auth-unit-regressions': AuthUnitRegression,
  'inspect-security-test-context': SecurityContextInspector,
  'resolve-security-test-authorities': TestAuthorityBench,
  'trace-test-request-security': TestRequestTrace,
  'diagnose-test-principal-type': TestPrincipalCompatibility,
  'repair-security-test-suite': SpringTestRepair,
  'trace-mvc-endpoint-contract': EndpointPathTest,
  'build-endpoint-authority-matrix': EndpointAuthorityMatrix,
  'test-organizational-scope': EndpointScopeTest,
  'inspect-endpoint-error-evidence': EndpointErrorAssertions,
  'repair-endpoint-regression': EndpointRegressionReview,
  'trace-bearer-resolution': BearerFixtureTrace,
  'verify-jwt-claim-matrix': JwtClaimMatrix,
  'distinguish-jwt-test-boundaries': JwtCoverageBench,
  'trace-jwt-authority-mapping': JwtAuthorityEvidence,
  'detect-jwt-validation-regression': JwtRegressionReview,
  'trace-integration-startup': IntegrationStartup,
  'bind-integration-properties': IntegrationBinding,
  'inspect-postgres-constraints': RepositoryEvidence,
  'trace-integration-auth-journey': AuthenticationIntegrationJourney,
  'repair-isolation-and-ci': IntegrationCiReview,
  'trace-security-decision': SecurityDecisionTrace,
  'compare-security-matchers': SecurityMatcherBench,
  'position-observation-filter': FilterObservationBench,
  'diagnose-browser-security': BrowserEvidenceDesk,
  'review-debug-incident': DebugIncidentReview,
  'repair-request-policy': RequestPolicyRepair,
  'restore-verified-context': VerifiedContextRepair,
  'inspect-credential-configuration': CredentialConfigInspector,
  'review-browser-contract': BrowserPolicyReview,
  'verify-configuration-repair': ConfigurationRegression,
  'inspect-distributed-roles': DistributedRoles,
  'trace-credential-route': CredentialRoute,
  'compare-policy-placement': PolicyPlacement,
  'test-distributed-failures': FailureDomain,
  'review-network-trust': TrustBoundaryReview,
  'trace-issued-grant': IssuedGrantFlow,
  'compare-signing-capability': SigningCapability,
  'coordinate-verification-keys': VerificationKeyHandoff,
  'validate-service-token': ServiceTokenPolicy,
  'review-distributed-grant': DistributedGrantReview,
  'verify-rsa-evidence': RsaEvidence,
  'inspect-public-key-set': PublicSetInspector,
  'trace-key-cache': KeyCacheTrace,
  'schedule-key-overlap': JwkRotationTimeline,
  'review-key-incident': KeyIncidentReview,
  'trace-edge-decisions': EdgeDecisionTrace,
  'compare-record-enforcement': RecordEnforcement,
  'inspect-relay-provenance': RelayProvenance,
  'trace-edge-availability': EdgeAvailability,
  'verify-gateway-boundaries': GatewayBoundaryReview,
  'inspect-propagation-strategies': PropagationStrategies,
  'verify-recipient-and-scope': RecipientPrivilege,
  'inspect-delegation-evidence': DelegationEvidence,
  'minimize-trace-metadata': CorrelationPrivacy,
  'review-propagation-contract': PropagationReview,
  'inspect-workload-boundaries': WorkloadBoundaryBench,
  'compare-machine-credentials': MachineCredentialBoard,
  'check-mutual-peer-trust': MutualPeerInspector,
  'plan-machine-rotation': MachineRotationBench,
  'verify-service-permissions': WorkloadPermissionReview,
  'trace-oauth-code-flow': OAuthCodeTrace,
  'verify-pkce-redemption': PkceEvidenceBench,
  'compare-oauth-token-paths': OAuthTokenPaths,
  'apply-scope-and-consent': OAuthScopeBench,
  'review-oauth-protocol': OAuthProtocolReview,
  'trace-oidc-login': OidcLoginTrace,
  'route-oidc-credentials': OidcTokenRouter,
  'validate-oidc-transaction': OidcValidationBench,
  'inspect-provider-metadata': OidcDiscoveryBench,
  'review-oidc-identity': OidcIdentityReview,
  'trace-identity-lifecycle': AccountLifecycleBench,
  'inspect-federated-platform': IdentityPlatformExplorer,
  'evaluate-authentication-policy': AuthenticationPolicyBench,
  'compare-platform-operations': IdentityStrategyBench,
  'review-central-identity-design': IdentityPlatformReview,
  'classify-architecture-evidence': ArchitectureEvidenceDesk,
  'trace-workplace-decisions': WorkplaceDecisionTrace,
  'inspect-credential-provenance': CredentialProvenanceDesk,
  'test-workplace-dependencies': WorkplaceOutageBench,
  'assemble-safe-architecture': SafeArchitectureMap,
  'audit-release-boundaries': ReleaseBoundaryAudit,
  'evaluate-release-token-lifecycle': ReleaseLifecycleBench,
  'review-resilience-evidence': ResiliencePrivacyReview,
  'verify-release-test-evidence': ReleaseEvidenceReview,
  'decide-architecture-release': ReleaseDecisionConsole,
  'classify-documentation-evidence': DocumentationEvidence,
  'assemble-documentation-flow': DocumentationFlow,
  'review-api-documentation': ApiContractWorkshop,
  'connect-security-decision-evidence': DecisionEvidenceWorkshop,
  'compose-documentation-preview': DocumentationPreview,
  'reconstruct-delivery-environment': DeliveryEnvironment,
  'compare-migration-paths': MigrationEvidence,
  'inspect-required-ci-stages': PipelineEvidence,
  'classify-release-contents': RepositoryHygiene,
  'resolve-delivery-candidate': ReleaseHandoff,
  'place-learning-repository-files': RepositoryExplorer,
  'assemble-learning-feedback-loop': LearningSequence,
  'reconcile-repository-claims': DocumentationClaims,
  'trace-learning-git-references': GitMilestone,
  'review-learning-repository-handoff': RepositoryHandoff,
  'align-learning-java-toolchain': ToolchainInspector,
  'resolve-learning-project-dependencies': DependencyPlan,
  'trace-setup-postgres-connections': DatabaseConnectivity,
  'diagnose-learning-environment': EnvironmentDiagnostics,
  'evaluate-core-environment-readiness': EnvironmentReadiness,
  'assemble-spring-learning-project': BootstrapLayout,
  'trace-learning-project-startup': StartupTrace,
  'compare-learning-health-and-database': ProbeBehavior,
  'verify-first-spring-behavior-test': FirstTestBench,
  'review-learning-project-baseline': BaselineReview,
} satisfies Record<MissionId, ComponentType<{ report: ReportActivity }>>

export function MissionActivity({ id, report }: { id: MissionId; report: ReportActivity }) {
  const Activity = activities[id]
  return <Activity report={report}/>
}
