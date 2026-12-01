export const missionIds = [
  'verify-evidence', 'inspect-context', 'decide-access', 'trace-boundary', 'attribute-request', 'review-request',
  'build-export-grants', 'repair-default-policy', 'simulate-policy-failure', 'trace-export-enforcement', 'review-export-release',
  'build-http-request', 'inspect-basic-encoding', 'trace-http-transport', 'inspect-http-carriers', 'diagnose-http-response', 'investigate-http-incident',
  'follow-session-signin', 'inspect-session-cookie', 'advance-session-clock', 'trace-shared-session', 'rotate-session-id',
  'verify-session-logout', 'investigate-session-incident',
  'triage-security-request', 'trace-security-filters', 'route-security-handler', 'repair-security-response',
  'match-security-rule', 'debug-lab-challenge', 'investigate-security-incident',
  'dispatch-token-pair', 'validate-token-window', 'compare-token-revocation', 'rotate-refresh-family', 'resolve-token-contract',
  'inspect-jwt-envelope', 'evaluate-jwt-claims', 'compare-jwt-keys', 'verify-jwt-policy', 'review-jwt-architecture',
  'route-mechanism', 'probe-withdrawal', 'trace-mechanism-state', 'audit-mechanism-storage', 'review-mechanism-choice',
  'triage-auth-signals', 'verify-session-boundary', 'review-auth-observability', 'probe-auth-containment', 'confirm-auth-incident',
  'cross-spring-boundary', 'inspect-spring-evidence', 'compare-spring-protections', 'audit-spring-policy', 'review-spring-boundary',
  'follow-servlet-call', 'inspect-servlet-delegates', 'route-servlet-chain', 'order-servlet-observer', 'confirm-servlet-evidence',
  'open-auth-context', 'compare-context-trust', 'walk-context-lifecycle', 'compare-context-threads', 'review-context-cleanup',
  'route-auth-provider', 'inspect-provider-account', 'compare-provider-proof', 'trace-provider-result', 'review-provider-wiring',
  'build-rest-chain', 'send-rest-fixtures', 'inspect-rest-caller', 'trace-rest-chain', 'review-rest-release',
  'audit-config-order', 'probe-config-inventory', 'compare-config-context', 'compare-config-browser', 'review-config-release',
  'inspect-identity-graph', 'trace-identity-memberships', 'inspect-account-lifecycle', 'probe-identity-constraints', 'review-identity-contract',
  'inspect-password-verifiers', 'budget-password-work', 'trace-password-upgrade', 'verify-password-evidence', 'review-password-rollout',
  'bind-registration-request', 'race-registration-key', 'prepare-registration-write', 'trace-registration-layers', 'review-registration-receipt',
  'inspect-loaded-account', 'map-loaded-authorities', 'map-loaded-status', 'audit-loaded-failures', 'detach-account-snapshot',
  'construct-password-login', 'trace-password-manager', 'probe-password-account', 'wire-password-context', 'audit-password-login',
  'shape-api-problems', 'compare-api-credential-errors', 'route-api-error-owner', 'trace-api-error-id', 'seal-api-error-contract',
  'review-token-purpose', 'minimize-token-claims', 'probe-token-time', 'trace-token-trust', 'approve-token-contract',
  'compare-jwt-signing-roles', 'audit-jwt-key-policy', 'prepare-jwt-key-material', 'rotate-jwt-keyset', 'enforce-jwt-algorithm-boundary',
  'assemble-access-token', 'shape-access-claims', 'bind-access-recipient', 'project-access-response', 'review-access-issuance',
  'trace-access-validation', 'test-access-time-validation', 'validate-access-profile', 'triage-access-rejection', 'compose-access-validators',
  'inspect-bearer-carrier', 'trace-bearer-verification', 'map-bearer-grants', 'deliver-bearer-context', 'audit-bearer-cleanup',
  'inspect-once-dispatch', 'route-once-filter-evidence', 'handoff-once-filter-context', 'order-once-filter-boundary', 'review-once-filter-design',
  'wire-resource-server', 'map-resource-authorities', 'audit-resource-rejections', 'compare-resource-owners', 'release-resource-defaults',
  'trace-stateless-requests', 'inspect-stateless-storage', 'compare-stateless-logout', 'choose-stateless-revocation', 'test-stateless-freshness',
  'inspect-model-matrix', 'trace-model-relationships', 'evaluate-model-attributes', 'trace-model-enforcement', 'release-model-policy',
  'inspect-authority-snapshot', 'evaluate-authority-contract', 'project-authority-roles', 'reconcile-authority-sources', 'release-authority-contract',
  'inspect-request-gates', 'compare-request-methods', 'order-request-policy', 'verify-request-fallback', 'release-request-regression',
  'activate-method-guard', 'inspect-method-arguments', 'trace-method-result', 'compare-method-entrypoints', 'release-method-policy',
  'trace-ownership-evidence', 'run-ownership-operation', 'inspect-ownership-override', 'compare-ownership-boundaries', 'release-ownership-contract',
  'trace-team-roster', 'compare-team-scope', 'replay-team-membership', 'align-team-policy-callers', 'release-team-regression',
  'place-authorization-controls', 'trace-authorization-entry', 'wire-authorization-adapters', 'align-authorization-entrypoints', 'release-authorization-architecture',
  'measure-refresh-access-window', 'compare-refresh-continuity', 'inspect-refresh-credential-purpose', 'review-refresh-client-types', 'release-refresh-foundations',
  'inspect-refresh-secret-shape', 'choose-refresh-verifier', 'inspect-refresh-session-relations', 'trace-refresh-record-state', 'release-refresh-session-model',
  'route-refresh-flow-request', 'verify-refresh-flow-proof', 'trace-refresh-flow-eligibility', 'stage-refresh-flow-results', 'release-refresh-flow-transaction',
  'run-rotation-transition', 'inspect-rotation-lineage', 'trace-rotation-reuse', 'serialize-rotation-writers', 'release-rotation-response',
  'inspect-logout-boundaries', 'measure-logout-access-window', 'compare-logout-denylist', 'apply-logout-device-scope', 'release-logout-policy',
] as const

export type MissionId = typeof missionIds[number]
export type MissionState = 'Not explored' | 'In progress' | 'Activity completed'
export type ReportActivity = (completed?: boolean) => void

export function isMissionId(value: string | null): value is MissionId {
  return missionIds.some(id => id === value)
}
