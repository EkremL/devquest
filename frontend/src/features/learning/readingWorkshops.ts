import type { ComponentType } from 'react'
import type { Lesson } from './api'
import { isMissionId, type MissionId, type ReportActivity } from './missionIds'

type Activity = ComponentType<{ report: ReportActivity }>
type Catalog = Partial<Record<MissionId, Activity>>
type Loader = () => Promise<Catalog>

// Every mission in a workshop points to the same loader, including archived missions.
function workshop<Name extends string, Id extends MissionId>(load: () => Promise<Record<Name, Activity>>, names: Record<Id, Name>): Record<Id, Loader> {
  const ids = Object.keys(names) as Id[]
  const resolve: Loader = async () => {
    const exports = await load()
    return Object.fromEntries(ids.map(id => [id, exports[names[id]]]))
  }
  return Object.fromEntries(ids.map(id => [id, resolve])) as Record<Id, Loader>
}

const byMission = {
  ...workshop(() => import('./MissionActivities'), {
    'verify-evidence': 'EvidenceCircuit',
    'inspect-context': 'ContextInspector',
    'decide-access': 'AccessExperiment',
    'trace-boundary': 'BoundaryExplorer',
    'attribute-request': 'AuditInvestigation',
    'review-request': 'RequestReview',
  }),
  ...workshop(() => import('./IdentityDispatch'), {
    'send-identity-evidence': 'EvidenceDispatch',
    'reconstruct-night-dispatch': 'NightDispatch',
  }),
  ...workshop(() => import('./PolicyLab'), {
    'build-export-grants': 'PermissionMatrix',
    'repair-default-policy': 'DefaultPolicyLab',
    'simulate-policy-failure': 'FailureLab',
    'trace-export-enforcement': 'EnforcementLab',
    'review-export-release': 'PolicyReleaseReview',
  }),
  ...workshop(() => import('./ExportPerimeter'), {
    'shape-export-perimeter': 'ExportReach',
    'verify-export-perimeter': 'ExportRehearsal',
  }),
  ...workshop(() => import('./HttpLab'), {
    'build-http-request': 'RequestBuilder',
    'inspect-basic-encoding': 'EncodingExplorer',
    'trace-http-transport': 'TransportExplorer',
    'inspect-http-carriers': 'CarrierInspector',
    'diagnose-http-response': 'ResponseConsole',
    'investigate-http-incident': 'HttpInvestigation',
  }),
  ...workshop(() => import('./HttpExchangeTheater'), {
    'capture-report-exchanges': 'ExchangeRecorder',
    'replay-report-rollout': 'ReportRollout',
  }),
  ...workshop(() => import('./SessionControlLab'), {
    'follow-session-signin': 'SignInSequence',
    'inspect-session-cookie': 'CookieWorkbench',
    'advance-session-clock': 'SessionTimeMachine',
    'trace-shared-session': 'DistributedSessionLab',
    'rotate-session-id': 'RotationExplorer',
    'verify-session-logout': 'LogoutLab',
    'investigate-session-incident': 'SessionIncident',
  }),
  ...workshop(() => import('./SessionChronograph'), {
    'observe-session-cookie-and-record': 'SessionLedger',
    'rehearse-session-failover': 'SessionFailover',
  }),
  ...workshop(() => import('./ResponseWriters'), {
    'compare-security-response-writers': 'WriterComparison',
    'verify-security-response-commit': 'ResponseCommitReview',
  }),
  ...workshop(() => import('./SecurityResponseLab'), {
    'triage-security-request': 'RequestTriage',
    'trace-security-filters': 'FilterPathDebugger',
    'route-security-handler': 'HandlerRouting',
    'repair-security-response': 'ResponseContractLab',
    'match-security-rule': 'MatcherExplorer',
    'debug-lab-challenge': 'MissingChallengeLab',
    'investigate-security-incident': 'SecurityIncident',
  }),
  ...workshop(() => import('./TokenLifecycleLab'), {
    'dispatch-token-pair': 'TokenDispatch',
    'validate-token-window': 'AccessClock',
    'compare-token-revocation': 'RevocationRoutes',
    'rotate-refresh-family': 'RefreshLedger',
    'resolve-token-contract': 'TokenIncident',
  }),
  ...workshop(() => import('./CredentialJourneys'), {
    'route-access-and-renewal': 'CredentialRoutes',
    'measure-credential-withdrawal': 'WithdrawalContract',
  }),
  ...workshop(() => import('./JwtFoundationsLab'), {
    'inspect-jwt-envelope': 'EnvelopeInspector',
    'evaluate-jwt-claims': 'ClaimsBench',
    'compare-jwt-keys': 'KeyBoundary',
    'verify-jwt-policy': 'VerificationGate',
    'review-jwt-architecture': 'JwtDesignReview',
  }),
  ...workshop(() => import('./JwtTokenBench'), {
    'inspect-protected-jwt-bytes': 'InspectJwtToken',
    'diagnose-jwt-verifier-gates': 'JwtVerificationBench',
  }),
  ...workshop(() => import('./MechanismLab'), {
    'route-mechanism': 'MechanismRoute',
    'probe-withdrawal': 'WithdrawalBench',
    'trace-mechanism-state': 'StatePlacement',
    'audit-mechanism-storage': 'StorageAudit',
    'review-mechanism-choice': 'MechanismReview',
  }),
  ...workshop(() => import('./MechanismStudio'), {
    'fit-mechanisms-to-client-boundaries': 'MechanismDecisionStudio',
    'rehearse-mechanism-cutover': 'MechanismCutover',
  }),
  ...workshop(() => import('./ThreatLab'), {
    'triage-auth-signals': 'SignalTriage',
    'verify-session-boundary': 'SessionBoundary',
    'review-auth-observability': 'ObservabilityAudit',
    'probe-auth-containment': 'ContainmentProbe',
    'confirm-auth-incident': 'AuthIncident',
  }),
  ...workshop(() => import('./AuthenticationIncidentDesk'), {
    'correlate-auth-incident-evidence': 'IncidentTimeline',
    'verify-auth-incident-reopening': 'ReopeningReview',
  }),
  ...workshop(() => import('./SpringBoundaryLab'), {
    'cross-spring-boundary': 'BoundaryTrace',
    'inspect-spring-evidence': 'SpringIdentity',
    'compare-spring-protections': 'SpringProtection',
    'audit-spring-policy': 'SpringDomain',
    'review-spring-boundary': 'SpringContract',
  }),
  ...workshop(() => import('./ExecutionBoundary'), {
    'advance-export-boundary': 'RequestBoundary',
    'verify-shared-record-guard': 'ExportBoundaryRehearsal',
  }),
  ...workshop(() => import('./ServletFlowLab'), {
    'follow-servlet-call': 'ServletCall',
    'inspect-servlet-delegates': 'ServletDelegates',
    'route-servlet-chain': 'ChainRouter',
    'order-servlet-observer': 'FilterOrder',
    'confirm-servlet-evidence': 'ObserveChain',
  }),
  ...workshop(() => import('./ServletUnwind'), {
    'unwind-servlet-filter-stack': 'FilterUnwind',
    'place-observer-in-selected-chain': 'ObserverPlacement',
  }),
  ...workshop(() => import('./ContextWatch'), {
    'capture-authentication-snapshots': 'AuthenticationWatch',
    'verify-scoped-worker-reuse': 'WorkerScopeRehearsal',
  }),
  ...workshop(() => import('./ContextLab'), {
    'open-auth-context': 'ContextCabinet',
    'compare-context-trust': 'ContextTrust',
    'walk-context-lifecycle': 'ContextLifecycle',
    'compare-context-threads': 'ContextThreads',
    'review-context-cleanup': 'ContextRelease',
  }),
  ...workshop(() => import('./ProviderDispatch'), {
    'predict-provider-dispatch': 'ProviderPatchBay',
    'rehearse-provider-release': 'ProviderReleaseContract',
  }),
  ...workshop(() => import('./ProviderLab'), {
    'route-auth-provider': 'ProviderRouter',
    'inspect-provider-account': 'AccountProjection',
    'compare-provider-proof': 'PasswordComparison',
    'trace-provider-result': 'ProviderOutcome',
    'review-provider-wiring': 'ProviderRelease',
  }),
  ...workshop(() => import('./RestContract'), {
    'compare-rest-route-exposure': 'RouteExposureWorkbench',
    'verify-rest-response-projection': 'ProjectionReview',
  }),
  ...workshop(() => import('./RestFixtureLab'), {
    'build-rest-chain': 'RestChain',
    'send-rest-fixtures': 'RestExchanges',
    'inspect-rest-caller': 'RestCaller',
    'trace-rest-chain': 'RestTrace',
    'review-rest-release': 'RestRelease',
  }),
  ...workshop(() => import('./ConfigReview'), {
    'review-first-matching-rule': 'ConfigRuleDiff',
    'verify-config-context-continuity': 'ContextPolicyReview',
  }),
  ...workshop(() => import('./ConfigReviewLab'), {
    'audit-config-order': 'RuleStack',
    'probe-config-inventory': 'RouteInventory',
    'compare-config-context': 'SessionContinuity',
    'compare-config-browser': 'BrowserGates',
    'review-config-release': 'ConfigRelease',
  }),
  ...workshop(() => import('./AccountDossier'), {
    'rebuild-account-memberships': 'MembershipDossier',
    'verify-account-projection-change': 'ProfileContractReview',
  }),
  ...workshop(() => import('./IdentityModelLab'), {
    'inspect-identity-graph': 'IdentityGraph',
    'trace-identity-memberships': 'MembershipTrace',
    'inspect-account-lifecycle': 'AccountLifecycle',
    'probe-identity-constraints': 'ConstraintProbe',
    'review-identity-contract': 'IdentityReview',
  }),
  ...workshop(() => import('./CredentialBench'), {
    'compare-real-verifier-fixtures': 'StoredVerifierBench',
    'verify-conditional-verifier-rollout': 'VerifierRolloutBench',
  }),
  ...workshop(() => import('./VerifierMicroscope'), {
    'inspect-verifier-cutaway': 'VerifierCutaway',
    'fit-derivation-budget': 'DerivationBudget',
    'rewire-encoder-registry': 'EncoderSwitchboard',
    'repair-verifier-audit': 'VerifierEvidence',
    'replay-verifier-write-race': 'VerifierRace',
  }),
  ...workshop(() => import('./IdentityJoinStudio'), {
    'edit-account-role-paths': 'JoinPathWorkshop',
    'seal-profile-projection': 'ProjectionPrism',
  }),
  ...workshop(() => import('./RegistrationPress'), {
    'feed-registration-stencil': 'IntakeStencil',
    'schedule-registration-commit': 'CommitSpool',
    'compare-intake-projections': 'ReceiptLens',
  }),
  ...workshop(() => import('./UserDetailsComposer'), {
    'wire-user-details-snapshot': 'SnapshotAssembly',
    'move-authorities-across-context': 'PersistenceMembrane',
  }),
  ...workshop(() => import('./AuthenticationHandoff'), {
    'trace-login-receipt-frames': 'ProviderPrism',
    'connect-two-request-identity': 'SessionCrossing',
  }),
  ...workshop(() => import('./ProblemResponseWorkshop'), {
    'rewire-problem-responder': 'ResponseBoundaryMap',
    'assemble-correlated-response': 'ProblemEvidenceJoin',
  }),
  ...workshop(() => import('./PasswordStorageLab'), {
    'inspect-password-verifiers': 'VerifierInspector',
    'budget-password-work': 'WorkBudget',
    'trace-password-upgrade': 'UpgradeTrace',
    'verify-password-evidence': 'VerificationBench',
    'review-password-rollout': 'PasswordRollout',
  }),
  ...workshop(() => import('./EnrollmentJournal'), {
    'inspect-enrollment-envelope': 'IntakeEnvelope',
    'review-enrollment-commit-ledger': 'RegistrationCommitJournal',
  }),
  ...workshop(() => import('./RegistrationLab'), {
    'bind-registration-request': 'RegistrationBinding',
    'race-registration-key': 'RegistrationRace',
    'prepare-registration-write': 'RegistrationWrite',
    'trace-registration-layers': 'RegistrationLayers',
    'review-registration-receipt': 'RegistrationReceipt',
  }),
  ...workshop(() => import('./AccountSnapshot'), {
    'project-detached-userdetails': 'UserDetailsProjection',
    'verify-context-window-materialization': 'PersistenceWindow',
  }),
  ...workshop(() => import('./UserLoadingLab'), {
    'inspect-loaded-account': 'LoadedAccount',
    'map-loaded-authorities': 'AuthorityProjection',
    'map-loaded-status': 'LoadedStatus',
    'audit-loaded-failures': 'LookupFailures',
    'detach-account-snapshot': 'DetachedProjection',
  }),
  ...workshop(() => import('./SignInLedger'), {
    'issue-bounded-login-receipts': 'LoginReceiptBuilder',
    'reconcile-session-save-ledger': 'LoginContinuityLedger',
  }),
  ...workshop(() => import('./PasswordLoginLab'), {
    'construct-password-login': 'LoginCommand',
    'trace-password-manager': 'ManagerTrace',
    'probe-password-account': 'AccountGate',
    'wire-password-context': 'ContextContinuity',
    'audit-password-login': 'LoginAudit',
  }),
  ...workshop(() => import('./IncidentDocket'), {
    'route-account-incident-docket': 'IncidentRoutingDocket',
    'reconcile-correlated-support-ticket': 'CorrelationDesk',
  }),
  ...workshop(() => import('./ApiErrorsLab'), {
    'shape-api-problems': 'ProblemResponse',
    'compare-api-credential-errors': 'CredentialContracts',
    'route-api-error-owner': 'ErrorOwner',
    'trace-api-error-id': 'ErrorCorrelation',
    'seal-api-error-contract': 'ErrorRelease',
  }),
  ...workshop(() => import('./TokenDesignLab'), {
    'review-token-purpose': 'TokenPurpose',
    'minimize-token-claims': 'TokenClaims',
    'probe-token-time': 'TokenClock',
    'trace-token-trust': 'RevocationTrace',
    'approve-token-contract': 'TokenContractReview',
  }),
  ...workshop(() => import('./CryptoKeysLab'), {
    'compare-jwt-signing-roles': 'KeyCapabilities',
    'audit-jwt-key-policy': 'KeyPolicy',
    'prepare-jwt-key-material': 'KeyProvision',
    'rotate-jwt-keyset': 'RotationTimeline',
    'enforce-jwt-algorithm-boundary': 'VerificationRelease',
  }),
  ...workshop(() => import('./AccessIssuanceLab'), {
    'assemble-access-token': 'IssuanceTrace',
    'shape-access-claims': 'IssuanceClaims',
    'bind-access-recipient': 'RecipientPolicy',
    'project-access-response': 'TokenResponse',
    'review-access-issuance': 'IssuanceRelease',
  }),
  ...workshop(() => import('./AccessValidationLab'), {
    'trace-access-validation': 'DecoderTrace',
    'test-access-time-validation': 'ValidationWindow',
    'validate-access-profile': 'ValidationProfile',
    'triage-access-rejection': 'ValidationTriage',
    'compose-access-validators': 'ValidationRelease',
  }),
  ...workshop(() => import('./TokenValidationInstrument'), {
    'scan-validation-spectrum': 'VerificationSpectrum',
    'pin-token-time-boundaries': 'ValidityOscilloscope',
    'restore-validator-relay': 'ValidatorRelay',
  }),
  ...workshop(() => import('./TokenDesignStudio'), {
    'route-token-envelope': 'TokenDestinationAtlas',
    'guard-token-disclosure': 'TokenDisclosureBoundary',
  }),
  ...workshop(() => import('./TokenKeyInstrument'), {
    'compare-delivered-key-capability': 'KeyCapabilityInstrument',
    'measure-rotation-overlap': 'KeyOverlapScale',
  }),
  ...workshop(() => import('./TokenIssuancePress'), {
    'press-compact-signing-input': 'CompactInputPress',
    'check-issued-claim-lineage': 'IssuanceProvenance',
  }),
  ...workshop(() => import('./BearerSignalBench'), {
    'scan-bearer-envelope': 'HeaderSignalScope',
    'rehearse-bearer-holder-exit': 'RequestContextRehearsal',
  }),
  ...workshop(() => import('./FilterDispatchScope'), {
    'chart-dispatch-marker': 'DispatchContactSheet',
    'repair-filter-ownership-rail': 'FilterOwnershipRail',
  }),
  ...workshop(() => import('./ResourceServerBench'), {
    'close-resource-server-sockets': 'ResourceWireBoard',
    'align-resource-claim-gears': 'ClaimsConverterGears',
  }),
  ...workshop(() => import('./StatelessContinuityBoard'), {
    'trace-request-scope-timeline': 'RequestScopeTimeline',
    'compare-continuity-clocks': 'ContinuityClockBench',
  }),
  ...workshop(() => import('./BearerFlowLab'), {
    'inspect-bearer-carrier': 'BearerCarrier',
    'trace-bearer-verification': 'BearerProof',
    'map-bearer-grants': 'BearerGrants',
    'deliver-bearer-context': 'BearerDispatch',
    'audit-bearer-cleanup': 'BearerCleanup',
  }),
  ...workshop(() => import('./OnceFilterLab'), {
    'inspect-once-dispatch': 'DispatchMatrix',
    'route-once-filter-evidence': 'FilterEvidence',
    'handoff-once-filter-context': 'FilterHandoff',
    'order-once-filter-boundary': 'FilterOrdering',
    'review-once-filter-design': 'FilterReview',
  }),
  ...workshop(() => import('./ResourceServerLab'), {
    'wire-resource-server': 'ResourceWiring',
    'map-resource-authorities': 'ResourceConverter',
    'audit-resource-rejections': 'ResourceWire',
    'compare-resource-owners': 'ResourceOwnership',
    'release-resource-defaults': 'ResourceRelease',
  }),
  ...workshop(() => import('./StatelessSessionLab'), {
    'trace-stateless-requests': 'StatelessTrace',
    'inspect-stateless-storage': 'StatelessStorage',
    'compare-stateless-logout': 'StatelessLogout',
    'choose-stateless-revocation': 'StatelessRevocation',
    'test-stateless-freshness': 'StatelessFreshness',
  }),
  ...workshop(() => import('./AuthorizationModelsLab'), {
    'inspect-model-matrix': 'ModelMatrix',
    'trace-model-relationships': 'ModelRelationship',
    'evaluate-model-attributes': 'ModelAttributes',
    'trace-model-enforcement': 'ModelEnforcement',
    'release-model-policy': 'ModelRollout',
  }),
  ...workshop(() => import('./SpringAuthoritiesLab'), {
    'inspect-authority-snapshot': 'AuthoritySnapshot',
    'evaluate-authority-contract': 'AuthorityComparator',
    'project-authority-roles': 'RolePermissionProjection',
    'reconcile-authority-sources': 'AuthoritySources',
    'release-authority-contract': 'AuthorityRelease',
  }),
  ...workshop(() => import('./RequestSwitchyard'), {
    'route-request-switchyard': 'RequestSwitchyard',
    'compare-method-overlay': 'MethodOverlay',
    'verify-request-contract-diff': 'RequestContractDiff',
  }),
  ...workshop(() => import('./AccessAtlas'), {
    'explore-access-atlas': 'ResourceAccessAtlas',
    'solve-trusted-attribute-circuit': 'AttributeCircuit',
    'verify-least-privilege-review': 'LeastPrivilegeReview',
  }),
  ...workshop(() => import('./AuthorityFoundry'), {
    'cast-effective-authorities': 'AuthorityFoundry',
    'verify-authority-producer-contract': 'AuthorityProjectionReview',
  }),
  ...workshop(() => import('./MethodCutaway'), {
    'step-method-invocation-cutaway': 'InvocationCutaway',
    'rewire-method-proxy': 'ProxyBoundaryChallenge',
  }),
  ...workshop(() => import('./OwnershipLens'), {
    'inspect-stored-owner-lens': 'OwnershipLens',
    'trace-owned-write-ledger': 'OwnershipLedger',
    'check-ownership-response-contract': 'OwnershipResponseReview',
  }),
  ...workshop(() => import('./TeamScopeSieve'), {
    'inspect-readable-collection': 'TeamScopeSieve',
    'compare-roster-revisions': 'TeamRosterReplay',
  }),
  ...workshop(() => import('./AuthorizationBlueprint'), {
    'connect-domain-enforcement-blueprint': 'EnforcementBlueprint',
    'project-decision-audit-receipt': 'AuditReceiptBench',
  }),
  ...workshop(() => import('./RequestAuthorizationLab'), {
    'inspect-request-gates': 'RequestGate',
    'compare-request-methods': 'RequestMethod',
    'order-request-policy': 'RequestOrder',
    'verify-request-fallback': 'RequestFallback',
    'release-request-regression': 'RequestRegression',
  }),
  ...workshop(() => import('./MethodSecurityLab'), {
    'activate-method-guard': 'MethodActivation',
    'inspect-method-arguments': 'MethodArguments',
    'trace-method-result': 'MethodTiming',
    'compare-method-entrypoints': 'MethodEntrypoints',
    'release-method-policy': 'MethodRelease',
  }),
  ...workshop(() => import('./OwnershipChecksLab'), {
    'trace-ownership-evidence': 'OwnershipEvidence',
    'run-ownership-operation': 'OwnershipOperations',
    'inspect-ownership-override': 'OwnershipOverride',
    'compare-ownership-boundaries': 'OwnershipBoundary',
    'release-ownership-contract': 'OwnershipRelease',
  }),
  ...workshop(() => import('./TeamPoliciesLab'), {
    'trace-team-roster': 'TeamRoster',
    'compare-team-scope': 'TeamScope',
    'replay-team-membership': 'TeamRefresh',
    'align-team-policy-callers': 'TeamPolicyCallers',
    'release-team-regression': 'TeamRegression',
  }),
  ...workshop(() => import('./AuthorizationArchitectureLab'), {
    'place-authorization-controls': 'ArchitecturePlacement',
    'trace-authorization-entry': 'ArchitectureTrace',
    'wire-authorization-adapters': 'ArchitectureAdapters',
    'align-authorization-entrypoints': 'ArchitectureConsistency',
    'release-authorization-architecture': 'ArchitectureRelease',
  }),
  ...workshop(() => import('./RenewalTransactionTheater'), {
    'observe-sealed-renewal-transaction': 'RenewalTransactionTheater',
    'inspect-issuer-refusal-gates': 'RenewalEligibilityConveyor',
    'reconstruct-renewal-delivery': 'DeliveryReconstruction',
  }),
  ...workshop(() => import('./SessionContinuityInstrument'), {
    'measure-independent-session-clocks': 'SessionContinuityInstrument',
    'review-client-renewal-custody': 'SessionCustodyReview',
  }),
  ...workshop(() => import('./RefreshRecordCutaway'), {
    'inspect-opaque-renewal-custody': 'RefreshRecordCutaway',
    'verify-renewal-record-retention': 'RefreshRetentionTray',
  }),
  ...workshop(() => import('./RotationScheduleLab'), {
    'schedule-conditional-renewal-workers': 'RotationScheduleLab',
    'verify-scoped-lineage-containment': 'RotationLineageReview',
  }),
  ...workshop(() => import('./LogoutDisassembly'), {
    'disassemble-logout-state': 'LogoutDisassembly',
    'compare-live-access-refusal': 'ResourceRevocationDecision',
  }),
  ...workshop(() => import('./DeviceSessionArena'), {
    'compare-tab-and-device-grants': 'DeviceSessionArena',
    'verify-device-admission-slots': 'DeviceAdmissionBoard',
  }),
  ...workshop(() => import('./RefreshFoundationsLab'), {
    'measure-refresh-access-window': 'AccessWindow',
    'compare-refresh-continuity': 'ContinuityCompare',
    'inspect-refresh-credential-purpose': 'CredentialDestination',
    'review-refresh-client-types': 'ClientRenewalReview',
    'release-refresh-foundations': 'RenewalRelease',
  }),
  ...workshop(() => import('./RefreshModelLab'), {
    'inspect-refresh-secret-shape': 'RefreshEnvelope',
    'choose-refresh-verifier': 'RefreshStorage',
    'inspect-refresh-session-relations': 'RefreshEntity',
    'trace-refresh-record-state': 'RefreshRecordTimeline',
    'release-refresh-session-model': 'RefreshModelRelease',
  }),
  ...workshop(() => import('./RefreshFlowLab'), {
    'route-refresh-flow-request': 'RenewalRequest',
    'verify-refresh-flow-proof': 'RenewalProof',
    'trace-refresh-flow-eligibility': 'RenewalEligibility',
    'stage-refresh-flow-results': 'RenewalStaging',
    'release-refresh-flow-transaction': 'RenewalCommit',
  }),
  ...workshop(() => import('./RotationReuseLab'), {
    'run-rotation-transition': 'RotationTransition',
    'inspect-rotation-lineage': 'RotationLineage',
    'trace-rotation-reuse': 'RotationReuse',
    'serialize-rotation-writers': 'RotationRace',
    'release-rotation-response': 'RotationResponse',
  }),
  ...workshop(() => import('./LogoutRevocationLab'), {
    'inspect-logout-boundaries': 'LogoutBoundary',
    'measure-logout-access-window': 'LogoutWindow',
    'compare-logout-denylist': 'LogoutDenyList',
    'apply-logout-device-scope': 'LogoutScope',
    'release-logout-policy': 'LogoutAccountReview',
  }),
  ...workshop(() => import('./DeviceSessionLab'), {
    'inspect-device-directory': 'DeviceDirectory',
    'revoke-one-device-grant': 'DeviceRevocation',
    'schedule-device-admission': 'DeviceQuota',
    'triage-session-evidence': 'DeviceEvidence',
    'review-device-release': 'DeviceReleaseReview',
  }),
  ...workshop(() => import('./CorsBoundaryInstrument'), {
    'compare-origin-territories': 'OriginComparator',
    'follow-cors-observation-path': 'CorsExchangeScope',
    'commission-cors-policy': 'CorsDeploymentProof',
  }),
  ...workshop(() => import('./IntentProofDesk'), {
    'compare-request-intent-proof': 'IntentProofDesk',
    'verify-browser-intent-regression': 'IntentRelease',
  }),
  ...workshop(() => import('./CredentialCompartments'), {
    'compare-credential-compartments': 'CredentialCompartments',
    'wire-separated-transport-paths': 'TransportWiring',
  }),
  ...workshop(() => import('./TransportCrossSection'), {
    'commission-two-transport-hops': 'ProxyCrossSection',
    'apply-response-header-layers': 'ResponseHeaderLab',
  }),
  ...workshop(() => import('./VaultCustodyLab'), {
    'commission-vault-custody': 'VaultCustodyLab',
    'verify-key-overlap-window': 'RotationWindow',
  }),
  ...workshop(() => import('./ProtectedAdmissionDesk'), {
    'diagnose-independent-admission-budgets': 'AdmissionGauges',
    'prove-bounded-admission-recovery': 'RecoveryWindow',
  }),
  ...workshop(() => import('./CommandProvenanceDesk'), {
    'move-normalized-write-command': 'CommandProvenanceDesk',
    'fold-public-and-private-errors': 'ErrorEvidenceFold',
  }),
  ...workshop(() => import('./DataBoundaryTable'), {
    'compare-bound-query-channel': 'BoundQueryTable',
    'assign-safe-data-consumers': 'StoredDataCutaway',
  }),
  ...workshop(() => import('./AuditEvidenceBoard'), {
    'project-minimal-audit-evidence': 'AuditProjectionBoard',
    'inspect-committed-audit-delivery': 'AuditCommitBoard',
  }),
  ...workshop(() => import('./EnforcementCrossSection'), {
    'inspect-independent-enforcement-path': 'EnforcementCrossSection',
    'verify-independent-release-evidence': 'DefenseReleaseBench',
  }),
  ...workshop(() => import('./TraceComparisonWorkbench'), {
    'pin-first-security-divergence': 'TraceComparisonWorkbench',
    'probe-observer-visibility': 'ObserverPlacementBench',
    'reconstruct-redacted-security-incident': 'IncidentReconstruction',
  }),
  ...workshop(() => import('./TestEvidencePlate'), {
    'compare-assertion-survival': 'TestEvidencePlate',
    'assemble-security-evidence-plan': 'EvidencePlanBoard',
  }),
  ...workshop(() => import('./CollaboratorLedger'), {
    'inspect-authentication-call-receipt': 'CollaboratorLedger',
    'audit-renewal-unit-effects': 'RenewalUnitAudit',
  }),
  ...workshop(() => import('./TestContextCutaway'), {
    'inspect-installed-test-context': 'TestContextCutaway',
    'verify-realistic-test-context-scope': 'ContextScopeSuite',
  }),
  ...workshop(() => import('./MvcExchangeReceipts'), {
    'inspect-endpoint-response-and-effect': 'EndpointReceiptInspector',
    'assert-endpoint-scope-effects': 'ScopeAssertionGrid',
  }),
  ...workshop(() => import('./TokenVerificationTrace'), {
    'inspect-jwt-verification-scope': 'JwtVerificationScope',
    'prove-complete-validator-evidence': 'ValidatorAssertionRail',
  }),
  ...workshop(() => import('./IntegrationReadinessBoard'), {
    'prove-isolated-integration-readiness': 'IntegrationReadinessBoard',
    'pair-integration-request-and-data': 'JourneyEvidenceBoard',
  }),
  ...workshop(() => import('./ConfigurationRevisionBench'), {
    'stage-protected-configuration-revision': 'ConfigurationRevisionBench',
    'verify-candidate-regression-boundaries': 'ReleaseDecisionWorkbench',
  }),
  ...workshop(() => import('./CorsLab'), {
    'compare-cors-origins': 'CorsOrigin',
    'trace-cors-exchange': 'CorsTrace',
    'repair-cors-allowlists': 'CorsPolicy',
    'check-cors-credential-exposure': 'CorsCredentials',
    'verify-cors-deployment': 'CorsRelease',
  }),
  ...workshop(() => import('./CsrfLab'), {
    'inventory-ambient-credentials': 'CsrfInventory',
    'trace-csrf-token-check': 'CsrfTrace',
    'compare-cookie-site-policy': 'CsrfCookiePolicy',
    'inspect-csrf-token-repositories': 'CsrfRepositories',
    'verify-csrf-route-policy': 'CsrfRelease',
  }),
  ...workshop(() => import('./TransportLab'), {
    'inspect-credential-delivery': 'TransportChannels',
    'compare-browser-storage-lifecycle': 'StorageLifecycle',
    'audit-script-visibility': 'ScriptBoundary',
    'trace-bff-boundary': 'BffTrace',
    'verify-client-transport-design': 'TransportRelease',
  }),
  ...workshop(() => import('./HttpsLab'), {
    'inspect-edge-transport': 'EdgeTransport',
    'measure-hsts-lifetime': 'HstsTimeline',
    'compose-browser-response-policy': 'ResponsePolicy',
    'compare-cache-cookie-scope': 'CacheCookie',
    'check-https-release': 'EdgeRelease',
  }),
  ...workshop(() => import('./SecretManagementLab'), {
    'separate-secret-sources': 'SecretSources',
    'verify-secret-access-matrix': 'SecretAccess',
    'rotate-signing-key-safely': 'SigningRotation',
    'trace-secret-exposure-response': 'RepositoryBoundary',
    'review-secret-release': 'SecretRelease',
  }),
  ...workshop(() => import('./AbuseProtectionLab'), {
    'compare-login-budgets': 'LoginBudgets',
    'trace-lockout-and-backoff': 'LockoutClock',
    'review-challenge-accessibility': 'ChallengeReview',
    'triage-login-telemetry': 'LoginTelemetry',
    'verify-abuse-response': 'AbuseRelease',
  }),
  ...workshop(() => import('./SafeErrorsLab'), {
    'trace-normalized-command': 'ValidationPipeline',
    'project-allowed-write-fields': 'WritableProjection',
    'compare-public-error-contracts': 'PublicErrors',
    'link-redacted-diagnostics': 'SafeErrorCorrelation',
    'verify-secure-failure': 'FailureRelease',
  }),
  ...workshop(() => import('./InjectionBoundaryLab'), {
    'bind-query-values': 'QueryBindings',
    'resolve-query-identifiers': 'SortContracts',
    'trace-stored-text-rendering': 'StoredTextTrace',
    'validate-upload-boundary': 'UploadAdmission',
    'verify-injection-defenses': 'InjectionRelease',
  }),
  ...workshop(() => import('./AuditPrivacyLab'), {
    'classify-security-events': 'AuditEventLedger',
    'trace-committed-audit-events': 'AuditCommitTrace',
    'project-minimal-event-fields': 'AuditSafeFields',
    'evaluate-audit-retention': 'AuditRetentionBoard',
    'correlate-audit-incident': 'AuditIncidentReview',
  }),
  ...workshop(() => import('./DefenseDepthLab'), {
    'trace-independent-layer-paths': 'LayeredReportTrace',
    'compare-control-independence': 'IndependentGuards',
    'route-security-operations': 'LayeredOperations',
    'prioritize-dependency-review': 'DependencyReview',
    'verify-layered-release': 'LayeredRelease',
  }),
  ...workshop(() => import('./SecurityTestStrategyLab'), {
    'explore-security-test-boundaries': 'SecurityTestLayers',
    'detect-missing-auth-evidence': 'MissingFilterEvidence',
    'verify-security-scenario-matrix': 'SecurityScenarioMatrix',
    'inspect-isolated-test-fixtures': 'SecurityFixtureReview',
    'review-security-evidence-plan': 'SecurityEvidenceRelease',
  }),
  ...workshop(() => import('./AuthUnitLab'), {
    'trace-registration-unit': 'RegistrationUnitTrace',
    'cover-account-unit-states': 'AccountUnitMatrix',
    'compare-auth-unit-assertions': 'UnitAssertionBench',
    'trace-refresh-unit': 'RefreshUnitTrace',
    'detect-auth-unit-regressions': 'AuthUnitRegression',
  }),
  ...workshop(() => import('./SpringContextLab'), {
    'inspect-security-test-context': 'SecurityContextInspector',
    'resolve-security-test-authorities': 'TestAuthorityBench',
    'trace-test-request-security': 'TestRequestTrace',
    'diagnose-test-principal-type': 'TestPrincipalCompatibility',
    'repair-security-test-suite': 'SpringTestRepair',
  }),
  ...workshop(() => import('./EndpointTestsLab'), {
    'trace-mvc-endpoint-contract': 'EndpointPathTest',
    'build-endpoint-authority-matrix': 'EndpointAuthorityMatrix',
    'test-organizational-scope': 'EndpointScopeTest',
    'inspect-endpoint-error-evidence': 'EndpointErrorAssertions',
    'repair-endpoint-regression': 'EndpointRegressionReview',
  }),
  ...workshop(() => import('./JwtTestsLab'), {
    'trace-bearer-resolution': 'BearerFixtureTrace',
    'verify-jwt-claim-matrix': 'JwtClaimMatrix',
    'distinguish-jwt-test-boundaries': 'JwtCoverageBench',
    'trace-jwt-authority-mapping': 'JwtAuthorityEvidence',
    'detect-jwt-validation-regression': 'JwtRegressionReview',
  }),
  ...workshop(() => import('./ContainerIntegrationLab'), {
    'trace-integration-startup': 'IntegrationStartup',
    'bind-integration-properties': 'IntegrationBinding',
    'inspect-postgres-constraints': 'RepositoryEvidence',
    'trace-integration-auth-journey': 'AuthenticationIntegrationJourney',
    'repair-isolation-and-ci': 'IntegrationCiReview',
  }),
  ...workshop(() => import('./SpringDebugLab'), {
    'trace-security-decision': 'SecurityDecisionTrace',
    'compare-security-matchers': 'SecurityMatcherBench',
    'position-observation-filter': 'FilterObservationBench',
    'diagnose-browser-security': 'BrowserEvidenceDesk',
    'review-debug-incident': 'DebugIncidentReview',
  }),
  ...workshop(() => import('./ConfigurationRepairLab'), {
    'repair-request-policy': 'RequestPolicyRepair',
    'restore-verified-context': 'VerifiedContextRepair',
    'inspect-credential-configuration': 'CredentialConfigInspector',
    'review-browser-contract': 'BrowserPolicyReview',
    'verify-configuration-repair': 'ConfigurationRegression',
  }),
  ...workshop(() => import('./TrustDispatchRoom'), {
    'pin-live-distributed-handoffs': 'TrustDispatchRoom',
    'wire-independent-trust-evidence': 'TrustEvidenceWiring',
  }),
  ...workshop(() => import('./GrantTrustChambers'), {
    'qualify-independent-issuer-chambers': 'GrantTrustChambers',
    'assemble-verifier-key-custody': 'SigningCustodyWorkbench',
  }),
  ...workshop(() => import('./JwksRotationObservatory'), {
    'operate-independent-jwk-caches': 'JwksRotationObservatory',
    'qualify-trusted-jwk-candidate': 'TrustedJwkSelector',
  }),
  ...workshop(() => import('./GatewaySwitchboard'), {
    'route-independent-gateway-lanes': 'GatewaySwitchboard',
    'project-trusted-gateway-handoff': 'GatewayHandoffWorkbench',
  }),
  ...workshop(() => import('./DelegationWorkshop'), {
    'assemble-delegated-dispatch': 'DelegationWorkshop',
    'reconcile-delegated-actor': 'DelegatedActorReconciliation',
  }),
  ...workshop(() => import('./WorkloadIdentityBench'), {
    'bind-workload-authorization': 'WorkloadIdentityBench',
    'select-workload-credential-contract': 'WorkloadCredentialShelf',
  }),
  ...workshop(() => import('./OAuthProtocolConsole'), {
    'route-oauth-protocol-messages': 'OAuthProtocolConsole',
    'match-oauth-redemption-evidence': 'OAuthRedemptionDocket',
  }),
  ...workshop(() => import('./OidcRevisionLab'), {
    'route-and-compare-oidc-evidence': 'OidcArtifactRouting',
    'repair-oidc-sign-in-lane': 'OidcIncidentRepair',
  }),
  ...workshop(() => import('./ProviderRevisionLab'), {
    'schedule-directory-change-delivery': 'DirectoryDeliveryLab',
    'allocate-identity-operational-ownership': 'ProviderOperationsLab',
  }),
  ...workshop(() => import('./ArchitectureRevisionLab'), {
    'correlate-architecture-evidence': 'ArchitectureTraceCorrelation',
    'verify-revised-trust-boundary': 'ArchitectureBoundaryRepair',
  }),
  ...workshop(() => import('./TrustRouteAtlas'), {
    'dispatch-distributed-trust-hops': 'TrustRouteAtlas',
    'prove-distributed-trust-continuity': 'TrustContinuityTest',
  }),
  ...workshop(() => import('./GrantDeliveryBoard'), {
    'deliver-audience-bound-grant': 'GrantDeliveryBoard',
    'qualify-signing-rollout': 'GrantRolloutReview',
  }),
  ...workshop(() => import('./VerifierCacheTimeline'), {
    'compare-publisher-and-verifier-clocks': 'VerifierCacheTimeline',
    'stage-key-publication-window': 'VerifyKeySchedule',
  }),
  ...workshop(() => import('./IngressDecisionLanes'), {
    'trace-ingress-and-record-decisions': 'IngressDecisionLanes',
    'prove-gateway-ingress-contract': 'GatewayControlProof',
  }),
  ...workshop(() => import('./DelegationDispatch'), {
    'dispatch-scoped-delegation-envelope': 'DelegationDispatch',
    'verify-minimal-delegated-trace': 'MinimalDelegationReview',
  }),
  ...workshop(() => import('./WorkloadTrustCircuit'), {
    'advance-workload-trust-circuit': 'WorkloadTrustCircuit',
    'rotate-workload-proof-generations': 'RotateWorkloadEvidence',
  }),
  ...workshop(() => import('./OAuthHandoffTheater'), {
    'choreograph-oauth-channel-handoffs': 'OAuthHandoffTheater',
    'prove-independent-oauth-grant-paths': 'OAuthGrantDestination',
  }),
  ...workshop(() => import('./OidcEvidenceInbox'), {
    'deliver-oidc-evidence-to-inboxes': 'OidcEvidenceInbox',
    'trace-independent-oidc-verdicts': 'OidcIndependentVerdicts',
  }),
  ...workshop(() => import('./IdentityLifecycleGraph'), {
    'propagate-identity-directory-change': 'IdentityLifecycleGraph',
    'reassess-central-identity-operations': 'IdentityOperationsDecision',
  }),
  ...workshop(() => import('./EvidenceTopologyReview'), {
    'pin-sanitized-architecture-receipts': 'ArchitectureEvidenceLedger',
    'revise-architecture-from-new-evidence': 'RevisableArchitectureMap',
  }),
  ...workshop(() => import('./DistributedTrustLab'), {
    'inspect-distributed-roles': 'DistributedRoles',
    'trace-credential-route': 'CredentialRoute',
    'compare-policy-placement': 'PolicyPlacement',
    'test-distributed-failures': 'FailureDomain',
    'review-network-trust': 'TrustBoundaryReview',
  }),
  ...workshop(() => import('./IssuedTokenLab'), {
    'trace-issued-grant': 'IssuedGrantFlow',
    'compare-signing-capability': 'SigningCapability',
    'coordinate-verification-keys': 'VerificationKeyHandoff',
    'validate-service-token': 'ServiceTokenPolicy',
    'review-distributed-grant': 'DistributedGrantReview',
  }),
  ...workshop(() => import('./JwkRotationLab'), {
    'schedule-key-overlap': 'RotationTimeline',
    'verify-rsa-evidence': 'RsaEvidence',
    'inspect-public-key-set': 'PublicSetInspector',
    'trace-key-cache': 'KeyCacheTrace',
    'review-key-incident': 'KeyIncidentReview',
  }),
  ...workshop(() => import('./GatewayTrustLab'), {
    'trace-edge-decisions': 'EdgeDecisionTrace',
    'compare-record-enforcement': 'RecordEnforcement',
    'inspect-relay-provenance': 'RelayProvenance',
    'trace-edge-availability': 'EdgeAvailability',
    'verify-gateway-boundaries': 'GatewayBoundaryReview',
  }),
  ...workshop(() => import('./IdentityPropagationLab'), {
    'inspect-propagation-strategies': 'PropagationStrategies',
    'verify-recipient-and-scope': 'RecipientPrivilege',
    'inspect-delegation-evidence': 'DelegationEvidence',
    'minimize-trace-metadata': 'CorrelationPrivacy',
    'review-propagation-contract': 'PropagationReview',
  }),
  ...workshop(() => import('./MachineTrustLab'), {
    'inspect-workload-boundaries': 'WorkloadBoundaryBench',
    'compare-machine-credentials': 'MachineCredentialBoard',
    'check-mutual-peer-trust': 'MutualPeerInspector',
    'plan-machine-rotation': 'MachineRotationBench',
    'verify-service-permissions': 'WorkloadPermissionReview',
  }),
  ...workshop(() => import('./OAuthFoundationsLab'), {
    'trace-oauth-code-flow': 'OAuthCodeTrace',
    'verify-pkce-redemption': 'PkceEvidenceBench',
    'compare-oauth-token-paths': 'OAuthTokenPaths',
    'apply-scope-and-consent': 'OAuthScopeBench',
    'review-oauth-protocol': 'OAuthProtocolReview',
  }),
  ...workshop(() => import('./OidcTrustLab'), {
    'trace-oidc-login': 'OidcLoginTrace',
    'route-oidc-credentials': 'OidcTokenRouter',
    'validate-oidc-transaction': 'OidcValidationBench',
    'inspect-provider-metadata': 'OidcDiscoveryBench',
    'review-oidc-identity': 'OidcIdentityReview',
  }),
  ...workshop(() => import('./IdentityPlatformLab'), {
    'trace-identity-lifecycle': 'AccountLifecycleBench',
    'inspect-federated-platform': 'IdentityPlatformExplorer',
    'evaluate-authentication-policy': 'AuthenticationPolicyBench',
    'compare-platform-operations': 'IdentityStrategyBench',
    'review-central-identity-design': 'IdentityPlatformReview',
  }),
  ...workshop(() => import('./ArchitectureMappingLab'), {
    'classify-architecture-evidence': 'ArchitectureEvidenceDesk',
    'trace-workplace-decisions': 'WorkplaceDecisionTrace',
    'inspect-credential-provenance': 'CredentialProvenanceDesk',
    'test-workplace-dependencies': 'WorkplaceOutageBench',
    'assemble-safe-architecture': 'SafeArchitectureMap',
  }),
  ...workshop(() => import('./ReleaseArchitectureLab'), {
    'audit-release-boundaries': 'ReleaseBoundaryAudit',
    'evaluate-release-token-lifecycle': 'ReleaseLifecycleBench',
    'review-resilience-evidence': 'ResiliencePrivacyReview',
    'verify-release-test-evidence': 'ReleaseEvidenceReview',
    'decide-architecture-release': 'ReleaseDecisionConsole',
  }),
  ...workshop(() => import('./DocumentationWorkshop'), {
    'classify-documentation-evidence': 'DocumentationEvidence',
    'assemble-documentation-flow': 'DocumentationFlow',
    'review-api-documentation': 'ApiContractWorkshop',
    'connect-security-decision-evidence': 'DecisionEvidenceWorkshop',
    'compose-documentation-preview': 'DocumentationPreview',
  }),
  ...workshop(() => import('./DeliveryCommandCenter'), {
    'reconstruct-delivery-environment': 'DeliveryEnvironment',
    'compare-migration-paths': 'MigrationEvidence',
    'inspect-required-ci-stages': 'PipelineEvidence',
    'classify-release-contents': 'RepositoryHygiene',
    'resolve-delivery-candidate': 'ReleaseHandoff',
  }),
  ...workshop(() => import('./RepositoryWorkshop'), {
    'place-learning-repository-files': 'RepositoryExplorer',
    'assemble-learning-feedback-loop': 'LearningSequence',
    'reconcile-repository-claims': 'DocumentationClaims',
    'trace-learning-git-references': 'GitMilestone',
    'review-learning-repository-handoff': 'RepositoryHandoff',
  }),
  ...workshop(() => import('./EnvironmentWorkshop'), {
    'align-learning-java-toolchain': 'ToolchainInspector',
    'resolve-learning-project-dependencies': 'DependencyPlan',
    'trace-setup-postgres-connections': 'DatabaseConnectivity',
    'diagnose-learning-environment': 'EnvironmentDiagnostics',
    'evaluate-core-environment-readiness': 'EnvironmentReadiness',
  }),
  ...workshop(() => import('./BaselineWorkshop'), {
    'assemble-spring-learning-project': 'BootstrapLayout',
    'trace-learning-project-startup': 'StartupTrace',
    'compare-learning-health-and-database': 'ProbeBehavior',
    'verify-first-spring-behavior-test': 'FirstTestBench',
    'review-learning-project-baseline': 'BaselineReview',
  }),
  ...workshop(() => import('./OnboardingStudio'), {
    'compare-client-paths': 'ClientPaths',
    'trace-compiler-binding': 'CompilerBinding',
    'repair-managed-graph': 'ManagedGraph',
    'localize-missing-accessor': 'AccessorTrace',
    'defend-environment-handoff': 'Handoff',
  }),
  ...workshop(() => import('./WestQuayAtlas'), {
    'west-quay-connection-atlas': 'WestQuayAtlas',
  }),
  ...workshop(() => import('./RepositoryPress'), {
    'stage-repository-artifacts': 'IndexWorkshop',
    'bind-learning-observations': 'EvidenceDiary',
    'review-repository-diff': 'DocumentationProof',
    'move-verified-references': 'ReferenceRail',
    'reconstruct-remote-handoff': 'ReceivingDesk',
  }),
  ...workshop(() => import('./ApplicationBootLab'), {
    'assemble-boot-layer-bench': 'BuildBay',
    'step-boot-execution-track': 'StartupTheater',
    'compare-boot-probe-streams': 'ProbeStation',
    'trace-baseline-http-assertions': 'TestTrace',
    'reconstruct-baseline-launch': 'BaselineInvestigation',
  }),
} satisfies Record<MissionId, Loader>

export async function loadReadingWorkshops(lesson: Lesson) {
  const blocks = lesson.sections.flatMap(section => section.blocks)
  const ids = blocks.filter(block => block.kind === 'mission').map(block => block.text).filter(isMissionId)
  const loaders = [...new Set(ids.map(id => byMission[id]))]
  const [groups, policy, decision] = await Promise.all([
    Promise.all(loaders.map(load => load())),
    ids.includes('decide-access') ? import('./MissionActivities') : undefined,
    blocks.some(block => block.kind === 'security-decision') ? import('./SecurityDecisionPlayground') : undefined,
  ])
  const activities: Catalog = Object.assign({}, ...groups)
  return { activities, PolicyWalkthrough: policy?.PolicyWalkthrough, SecurityDecision: decision?.SecurityDecisionPlayground }
}

export type ReadingWorkshops = Awaited<ReturnType<typeof loadReadingWorkshops>>
