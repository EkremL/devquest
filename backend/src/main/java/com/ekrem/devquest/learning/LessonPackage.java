package com.ekrem.devquest.learning;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Data;
import lombok.Value;
import org.commonmark.node.*;
import org.commonmark.parser.Parser;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Component
class LessonPackage {
    private static final String TOKEN = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*";
    private static final Set<String> MISSIONS = Set.of(
            "verify-evidence", "inspect-context", "decide-access", "trace-boundary", "attribute-request", "review-request",
            "send-identity-evidence", "reconstruct-night-dispatch",
            "shape-export-perimeter", "verify-export-perimeter",
            "capture-report-exchanges", "replay-report-rollout",
            "observe-session-cookie-and-record", "rehearse-session-failover",
            "route-access-and-renewal", "measure-credential-withdrawal",
            "inspect-protected-jwt-bytes", "diagnose-jwt-verifier-gates",
            "fit-mechanisms-to-client-boundaries", "rehearse-mechanism-cutover",
            "correlate-auth-incident-evidence", "verify-auth-incident-reopening",
            "advance-export-boundary", "verify-shared-record-guard",
            "unwind-servlet-filter-stack", "place-observer-in-selected-chain",
            "capture-authentication-snapshots", "verify-scoped-worker-reuse",
            "predict-provider-dispatch", "rehearse-provider-release",
            "compare-rest-route-exposure", "verify-rest-response-projection",
            "compare-security-response-writers", "verify-security-response-commit",
            "review-first-matching-rule", "verify-config-context-continuity",
            "rebuild-account-memberships", "verify-account-projection-change",
            "route-account-incident-docket", "reconcile-correlated-support-ticket",
            "issue-bounded-login-receipts", "reconcile-session-save-ledger",
            "project-detached-userdetails", "verify-context-window-materialization",
            "inspect-enrollment-envelope", "review-enrollment-commit-ledger",
            "compare-real-verifier-fixtures", "verify-conditional-verifier-rollout",
            "inspect-verifier-cutaway", "fit-derivation-budget", "rewire-encoder-registry", "repair-verifier-audit", "replay-verifier-write-race",
            "edit-account-role-paths", "seal-profile-projection",
            "feed-registration-stencil", "schedule-registration-commit", "compare-intake-projections",
            "wire-user-details-snapshot", "move-authorities-across-context",
            "trace-login-receipt-frames", "connect-two-request-identity",
            "rewire-problem-responder", "assemble-correlated-response",
            "scan-validation-spectrum", "pin-token-time-boundaries", "restore-validator-relay",
            "compare-tab-and-device-grants", "verify-device-admission-slots",
            "disassemble-logout-state", "compare-live-access-refusal",
            "schedule-conditional-renewal-workers", "verify-scoped-lineage-containment",
            "inspect-opaque-renewal-custody", "verify-renewal-record-retention",
            "measure-independent-session-clocks", "review-client-renewal-custody",
            "observe-sealed-renewal-transaction", "inspect-issuer-refusal-gates", "reconstruct-renewal-delivery",
            "connect-domain-enforcement-blueprint", "project-decision-audit-receipt",
            "inspect-readable-collection", "compare-roster-revisions",
            "inspect-stored-owner-lens", "trace-owned-write-ledger", "check-ownership-response-contract",
            "step-method-invocation-cutaway", "rewire-method-proxy",
            "cast-effective-authorities", "verify-authority-producer-contract",
            "explore-access-atlas", "solve-trusted-attribute-circuit", "verify-least-privilege-review",
            "route-request-switchyard", "compare-method-overlay", "verify-request-contract-diff",
            "trace-request-scope-timeline", "compare-continuity-clocks",
            "close-resource-server-sockets", "align-resource-claim-gears",
            "chart-dispatch-marker", "repair-filter-ownership-rail",
            "scan-bearer-envelope", "rehearse-bearer-holder-exit",
            "press-compact-signing-input", "check-issued-claim-lineage",
            "compare-delivered-key-capability", "measure-rotation-overlap",
            "route-token-envelope", "guard-token-disclosure",
            "build-export-grants", "repair-default-policy", "simulate-policy-failure", "trace-export-enforcement", "review-export-release",
            "build-http-request", "inspect-basic-encoding", "trace-http-transport", "inspect-http-carriers",
            "diagnose-http-response", "investigate-http-incident",
            "follow-session-signin", "inspect-session-cookie", "advance-session-clock", "trace-shared-session",
            "rotate-session-id", "verify-session-logout", "investigate-session-incident",
            "triage-security-request", "trace-security-filters", "route-security-handler", "repair-security-response",
            "match-security-rule", "debug-lab-challenge", "investigate-security-incident",
            "dispatch-token-pair", "validate-token-window", "compare-token-revocation", "rotate-refresh-family", "resolve-token-contract",
            "inspect-jwt-envelope", "evaluate-jwt-claims", "compare-jwt-keys", "verify-jwt-policy", "review-jwt-architecture",
            "route-mechanism", "probe-withdrawal", "trace-mechanism-state", "audit-mechanism-storage", "review-mechanism-choice",
            "triage-auth-signals", "verify-session-boundary", "review-auth-observability", "probe-auth-containment", "confirm-auth-incident",
            "cross-spring-boundary", "inspect-spring-evidence", "compare-spring-protections", "audit-spring-policy", "review-spring-boundary",
            "follow-servlet-call", "inspect-servlet-delegates", "route-servlet-chain", "order-servlet-observer", "confirm-servlet-evidence",
            "open-auth-context", "compare-context-trust", "walk-context-lifecycle", "compare-context-threads", "review-context-cleanup",
            "route-auth-provider", "inspect-provider-account", "compare-provider-proof", "trace-provider-result", "review-provider-wiring",
            "build-rest-chain", "send-rest-fixtures", "inspect-rest-caller", "trace-rest-chain", "review-rest-release",
            "audit-config-order", "probe-config-inventory", "compare-config-context", "compare-config-browser", "review-config-release",
            "inspect-identity-graph", "trace-identity-memberships", "inspect-account-lifecycle", "probe-identity-constraints", "review-identity-contract",
            "inspect-password-verifiers", "budget-password-work", "trace-password-upgrade", "verify-password-evidence", "review-password-rollout",
            "bind-registration-request", "race-registration-key", "prepare-registration-write", "trace-registration-layers", "review-registration-receipt",
            "inspect-loaded-account", "map-loaded-authorities", "map-loaded-status", "audit-loaded-failures", "detach-account-snapshot",
            "construct-password-login", "trace-password-manager", "probe-password-account", "wire-password-context", "audit-password-login",
            "shape-api-problems", "compare-api-credential-errors", "route-api-error-owner", "trace-api-error-id", "seal-api-error-contract",
            "review-token-purpose", "minimize-token-claims", "probe-token-time", "trace-token-trust", "approve-token-contract",
            "compare-jwt-signing-roles", "audit-jwt-key-policy", "prepare-jwt-key-material", "rotate-jwt-keyset", "enforce-jwt-algorithm-boundary",
            "assemble-access-token", "shape-access-claims", "bind-access-recipient", "project-access-response", "review-access-issuance",
            "trace-access-validation", "test-access-time-validation", "validate-access-profile", "triage-access-rejection", "compose-access-validators",
            "inspect-bearer-carrier", "trace-bearer-verification", "map-bearer-grants", "deliver-bearer-context", "audit-bearer-cleanup",
            "inspect-once-dispatch", "route-once-filter-evidence", "handoff-once-filter-context", "order-once-filter-boundary", "review-once-filter-design",
            "wire-resource-server", "map-resource-authorities", "audit-resource-rejections", "compare-resource-owners", "release-resource-defaults",
            "trace-stateless-requests", "inspect-stateless-storage", "compare-stateless-logout", "choose-stateless-revocation", "test-stateless-freshness",
            "inspect-model-matrix", "trace-model-relationships", "evaluate-model-attributes", "trace-model-enforcement", "release-model-policy",
            "inspect-authority-snapshot", "evaluate-authority-contract", "project-authority-roles", "reconcile-authority-sources", "release-authority-contract",
            "inspect-request-gates", "compare-request-methods", "order-request-policy", "verify-request-fallback", "release-request-regression",
            "activate-method-guard", "inspect-method-arguments", "trace-method-result", "compare-method-entrypoints", "release-method-policy",
            "trace-ownership-evidence", "run-ownership-operation", "inspect-ownership-override", "compare-ownership-boundaries", "release-ownership-contract",
            "trace-team-roster", "compare-team-scope", "replay-team-membership", "align-team-policy-callers", "release-team-regression",
            "place-authorization-controls", "trace-authorization-entry", "wire-authorization-adapters", "align-authorization-entrypoints", "release-authorization-architecture",
            "measure-refresh-access-window", "compare-refresh-continuity", "inspect-refresh-credential-purpose", "review-refresh-client-types", "release-refresh-foundations",
            "inspect-refresh-secret-shape", "choose-refresh-verifier", "inspect-refresh-session-relations", "trace-refresh-record-state", "release-refresh-session-model",
            "route-refresh-flow-request", "verify-refresh-flow-proof", "trace-refresh-flow-eligibility", "stage-refresh-flow-results", "release-refresh-flow-transaction",
            "run-rotation-transition", "inspect-rotation-lineage", "trace-rotation-reuse", "serialize-rotation-writers", "release-rotation-response",
            "inspect-logout-boundaries", "measure-logout-access-window", "compare-logout-denylist", "apply-logout-device-scope", "release-logout-policy",
            "inspect-device-directory", "revoke-one-device-grant", "schedule-device-admission", "triage-session-evidence", "review-device-release",
            "compare-cors-origins", "trace-cors-exchange", "repair-cors-allowlists", "check-cors-credential-exposure", "verify-cors-deployment",
            "pin-sanitized-architecture-receipts", "revise-architecture-from-new-evidence",
            "propagate-identity-directory-change", "reassess-central-identity-operations",
            "deliver-oidc-evidence-to-inboxes", "trace-independent-oidc-verdicts",
            "choreograph-oauth-channel-handoffs", "prove-independent-oauth-grant-paths",
            "advance-workload-trust-circuit", "rotate-workload-proof-generations",
            "dispatch-scoped-delegation-envelope", "verify-minimal-delegated-trace",
            "trace-ingress-and-record-decisions", "prove-gateway-ingress-contract",
            "compare-publisher-and-verifier-clocks", "stage-key-publication-window",
            "deliver-audience-bound-grant", "qualify-signing-rollout",
            "pin-live-distributed-handoffs", "wire-independent-trust-evidence",
            "qualify-independent-issuer-chambers", "assemble-verifier-key-custody",
            "operate-independent-jwk-caches", "qualify-trusted-jwk-candidate",
            "route-independent-gateway-lanes", "project-trusted-gateway-handoff",
            "assemble-delegated-dispatch", "reconcile-delegated-actor",
            "bind-workload-authorization", "select-workload-credential-contract",
            "route-oauth-protocol-messages", "match-oauth-redemption-evidence",
            "route-and-compare-oidc-evidence", "repair-oidc-sign-in-lane",
            "schedule-directory-change-delivery", "allocate-identity-operational-ownership",
            "correlate-architecture-evidence", "verify-revised-trust-boundary",
            "dispatch-distributed-trust-hops", "prove-distributed-trust-continuity",
            "stage-protected-configuration-revision", "verify-candidate-regression-boundaries",
            "prove-isolated-integration-readiness", "pair-integration-request-and-data",
            "inspect-jwt-verification-scope", "prove-complete-validator-evidence",
            "inspect-endpoint-response-and-effect", "assert-endpoint-scope-effects",
            "inspect-installed-test-context", "verify-realistic-test-context-scope",
            "inspect-authentication-call-receipt", "audit-renewal-unit-effects",
            "compare-assertion-survival", "assemble-security-evidence-plan",
            "pin-first-security-divergence", "probe-observer-visibility", "reconstruct-redacted-security-incident",
            "inspect-independent-enforcement-path", "verify-independent-release-evidence",
            "project-minimal-audit-evidence", "inspect-committed-audit-delivery",
            "compare-bound-query-channel", "assign-safe-data-consumers",
            "move-normalized-write-command", "fold-public-and-private-errors",
            "diagnose-independent-admission-budgets", "prove-bounded-admission-recovery",
            "commission-vault-custody", "verify-key-overlap-window",
            "commission-two-transport-hops", "apply-response-header-layers",
            "compare-credential-compartments", "wire-separated-transport-paths",
            "compare-request-intent-proof", "verify-browser-intent-regression",
            "compare-origin-territories", "follow-cors-observation-path", "commission-cors-policy",
            "inventory-ambient-credentials", "trace-csrf-token-check", "compare-cookie-site-policy", "inspect-csrf-token-repositories", "verify-csrf-route-policy",
            "inspect-credential-delivery", "compare-browser-storage-lifecycle", "audit-script-visibility", "trace-bff-boundary", "verify-client-transport-design",
            "inspect-edge-transport", "measure-hsts-lifetime", "compose-browser-response-policy", "compare-cache-cookie-scope", "check-https-release",
            "separate-secret-sources", "verify-secret-access-matrix", "rotate-signing-key-safely", "trace-secret-exposure-response", "review-secret-release",
            "compare-login-budgets", "trace-lockout-and-backoff", "review-challenge-accessibility", "triage-login-telemetry", "verify-abuse-response",
            "trace-normalized-command", "project-allowed-write-fields", "compare-public-error-contracts", "link-redacted-diagnostics", "verify-secure-failure",
            "bind-query-values", "resolve-query-identifiers", "trace-stored-text-rendering", "validate-upload-boundary", "verify-injection-defenses",
            "classify-security-events", "trace-committed-audit-events", "project-minimal-event-fields", "evaluate-audit-retention", "correlate-audit-incident",
            "trace-independent-layer-paths", "compare-control-independence", "route-security-operations", "prioritize-dependency-review", "verify-layered-release",
            "explore-security-test-boundaries", "detect-missing-auth-evidence", "verify-security-scenario-matrix", "inspect-isolated-test-fixtures", "review-security-evidence-plan",
            "trace-registration-unit", "cover-account-unit-states", "compare-auth-unit-assertions", "trace-refresh-unit", "detect-auth-unit-regressions",
            "inspect-security-test-context", "resolve-security-test-authorities", "trace-test-request-security", "diagnose-test-principal-type", "repair-security-test-suite",
            "trace-mvc-endpoint-contract", "build-endpoint-authority-matrix", "test-organizational-scope", "inspect-endpoint-error-evidence", "repair-endpoint-regression",
            "trace-bearer-resolution", "verify-jwt-claim-matrix", "distinguish-jwt-test-boundaries", "trace-jwt-authority-mapping", "detect-jwt-validation-regression",
            "trace-integration-startup", "bind-integration-properties", "inspect-postgres-constraints", "trace-integration-auth-journey", "repair-isolation-and-ci",
            "trace-security-decision", "compare-security-matchers", "position-observation-filter", "diagnose-browser-security", "review-debug-incident",
            "repair-request-policy", "restore-verified-context", "inspect-credential-configuration", "review-browser-contract", "verify-configuration-repair",
            "inspect-distributed-roles", "trace-credential-route", "compare-policy-placement", "test-distributed-failures", "review-network-trust",
            "trace-issued-grant", "compare-signing-capability", "coordinate-verification-keys", "validate-service-token", "review-distributed-grant",
            "verify-rsa-evidence", "inspect-public-key-set", "trace-key-cache", "schedule-key-overlap", "review-key-incident",
            "trace-edge-decisions", "compare-record-enforcement", "inspect-relay-provenance", "trace-edge-availability", "verify-gateway-boundaries",
            "inspect-propagation-strategies", "verify-recipient-and-scope", "inspect-delegation-evidence", "minimize-trace-metadata", "review-propagation-contract",
            "inspect-workload-boundaries", "compare-machine-credentials", "check-mutual-peer-trust", "plan-machine-rotation", "verify-service-permissions",
            "trace-oauth-code-flow", "verify-pkce-redemption", "compare-oauth-token-paths", "apply-scope-and-consent", "review-oauth-protocol",
            "trace-oidc-login", "route-oidc-credentials", "validate-oidc-transaction", "inspect-provider-metadata", "review-oidc-identity",
            "trace-identity-lifecycle", "inspect-federated-platform", "evaluate-authentication-policy", "compare-platform-operations", "review-central-identity-design",
            "classify-architecture-evidence", "trace-workplace-decisions", "inspect-credential-provenance", "test-workplace-dependencies", "assemble-safe-architecture",
            "audit-release-boundaries", "evaluate-release-token-lifecycle", "review-resilience-evidence", "verify-release-test-evidence", "decide-architecture-release",
            "classify-documentation-evidence", "assemble-documentation-flow", "review-api-documentation", "connect-security-decision-evidence", "compose-documentation-preview",
            "reconstruct-delivery-environment", "compare-migration-paths", "inspect-required-ci-stages", "classify-release-contents", "resolve-delivery-candidate",
            "place-learning-repository-files", "assemble-learning-feedback-loop", "reconcile-repository-claims", "trace-learning-git-references", "review-learning-repository-handoff",
            "stage-repository-artifacts", "bind-learning-observations", "review-repository-diff", "move-verified-references", "reconstruct-remote-handoff",
            "compare-client-paths", "trace-compiler-binding", "repair-managed-graph", "localize-missing-accessor", "defend-environment-handoff", "west-quay-connection-atlas",
            "align-learning-java-toolchain", "resolve-learning-project-dependencies", "trace-setup-postgres-connections", "diagnose-learning-environment", "evaluate-core-environment-readiness",
            "assemble-spring-learning-project", "trace-learning-project-startup", "compare-learning-health-and-database", "verify-first-spring-behavior-test", "review-learning-project-baseline",
            "assemble-boot-layer-bench", "step-boot-execution-track", "compare-boot-probe-streams", "trace-baseline-http-assertions", "reconstruct-baseline-launch");
    private final Optional<Content> pilot;
    private final List<Content> published;
    private final List<Content> archived;

    LessonPackage(ObjectMapper json) {
        pilot = load(json, "http-401-and-403", 6);
        published = java.util.stream.Stream.of(load(json, "identity-and-access-vocabulary", 6),
                load(json, "security-philosophy", 3), load(json, "http-authentication-basics", 3),
                load(json, "stateful-authentication", 3), load(json, "stateless-and-token-based-authentication", 2),
                load(json, "jwt-foundations", 2), load(json, "authentication-mechanism-comparison", 2),
                load(json, "common-authentication-threats", 2),
                load(json, "what-spring-security-does", 2), load(json, "servlet-filter-architecture", 2),
                load(json, "security-context-and-authentication-model", 2), load(json, "authentication-components", 2),
                load(json, "initial-secured-rest-api", 2), load(json, "security-configuration-principles", 2), pilot,
                load(json, "identity-data-model", 3), load(json, "password-storage", 3),
                load(json, "registration-api", 3), load(json, "database-backed-user-loading", 3),
                load(json, "username-and-password-authentication", 3), load(json, "exception-handling-and-validation", 3),
                load(json, "token-design", 2), load(json, "cryptographic-keys-and-algorithms", 2),
                load(json, "access-token-generation", 2), load(json, "access-token-validation", 2),
                load(json, "bearer-authentication-flow", 2), load(json, "custom-once-per-request-filter", 2),
                load(json, "spring-resource-server-approach", 2),
                load(json, "stateless-session-management", 2), load(json, "authorization-models", 2),
                load(json, "roles-and-authorities-in-spring-security", 2),
                load(json, "request-level-authorization", 2),
                load(json, "method-level-security", 2),
                load(json, "ownership-checks", 2),
                load(json, "team-and-manager-policies", 2),
                load(json, "authorization-architecture", 2),
                load(json, "why-refresh-tokens-exist", 2),
                load(json, "refresh-token-model", 2),
                load(json, "refresh-flow", 2),
                load(json, "token-rotation-and-reuse-detection", 2),
                load(json, "logout-and-revocation", 2),
                load(json, "device-session-management", 2),
                load(json, "cors", 2),
                load(json, "csrf", 2),
                load(json, "token-transport-and-browser-storage", 2),
                load(json, "https-and-security-headers", 2),
                load(json, "secret-and-key-management", 2),
                load(json, "brute-force-and-abuse-protection", 2),
                load(json, "safe-error-handling-and-validation", 2),
                load(json, "injection-and-browser-threat-context", 2),
                load(json, "logging-auditing-and-privacy", 2),
                load(json, "defense-in-depth", 2),
                load(json, "security-test-strategy", 2),
                load(json, "authentication-unit-tests", 2),
                load(json, "spring-security-test", 2),
                load(json, "mockmvc-endpoint-tests", 2),
                load(json, "jwt-security-tests", 2),
                load(json, "testcontainers-integration-tests", 2),
                load(json, "debugging-spring-security", 2),
                load(json, "common-configuration-mistakes", 2),
                load(json, "distributed-trust-model", 3),
                load(json, "token-issuance-and-validation", 3),
                load(json, "rsa-and-jwks", 3),
                load(json, "gateway-authentication", 3),
                load(json, "passing-user-identity-between-services", 3),
                load(json, "service-to-service-authentication", 3),
                load(json, "oauth-2-0-foundations", 3),
                load(json, "openid-connect", 3),
                load(json, "centralized-identity-providers", 3),
                load(json, "workplace-architecture-mapping", 3),
                load(json, "architecture-review", 1),
                load(json, "documentation", 1),
                load(json, "delivery", 1),
                load(json, "repository-and-learning-workflow", 2),
                load(json, "development-environment", 3),
                load(json, "project-baseline", 2)).flatMap(Optional::stream).toList();
        archived = java.util.stream.Stream.concat(
                java.util.stream.Stream.of("identity-and-access-vocabulary", "http-401-and-403")
                        .flatMap(key -> java.util.stream.IntStream.rangeClosed(1, 4).mapToObj(release -> load(json, key, release))),
                java.util.stream.Stream.of(load(json, "development-environment", 1), load(json, "development-environment", 2),
                        load(json, "repository-and-learning-workflow", 1), load(json, "project-baseline", 1),
                        load(json, "security-philosophy", 1), load(json, "security-philosophy", 2),
                        load(json, "http-authentication-basics", 1), load(json, "http-authentication-basics", 2),
                        load(json, "stateful-authentication", 1), load(json, "stateful-authentication", 2),
                        load(json, "stateless-and-token-based-authentication", 1),
                        load(json, "jwt-foundations", 1),
                        load(json, "authentication-mechanism-comparison", 1),
                        load(json, "common-authentication-threats", 1),
                        load(json, "what-spring-security-does", 1), load(json, "servlet-filter-architecture", 1),
                        load(json, "security-context-and-authentication-model", 1), load(json, "authentication-components", 1),
                        load(json, "initial-secured-rest-api", 1), load(json, "http-401-and-403", 5),
                        load(json, "security-configuration-principles", 1),
                        load(json, "identity-data-model", 1),
                        load(json, "identity-data-model", 2),
                        load(json, "exception-handling-and-validation", 1),
                        load(json, "exception-handling-and-validation", 2),
                        load(json, "username-and-password-authentication", 1),
                        load(json, "username-and-password-authentication", 2),
                        load(json, "database-backed-user-loading", 1),
                        load(json, "database-backed-user-loading", 2),
                        load(json, "registration-api", 1),
                        load(json, "registration-api", 2),
                        load(json, "password-storage", 1),
                        load(json, "password-storage", 2),
                        load(json, "access-token-validation", 1),
                        load(json, "workplace-architecture-mapping", 1),
                        load(json, "workplace-architecture-mapping", 2),
                        load(json, "centralized-identity-providers", 1),
                        load(json, "centralized-identity-providers", 2),
                        load(json, "openid-connect", 1),
                        load(json, "openid-connect", 2),
                        load(json, "oauth-2-0-foundations", 1),
                        load(json, "oauth-2-0-foundations", 2),
                        load(json, "service-to-service-authentication", 1),
                        load(json, "service-to-service-authentication", 2),
                        load(json, "passing-user-identity-between-services", 1),
                        load(json, "passing-user-identity-between-services", 2),
                        load(json, "gateway-authentication", 1),
                        load(json, "gateway-authentication", 2),
                        load(json, "rsa-and-jwks", 1),
                        load(json, "rsa-and-jwks", 2),
                        load(json, "token-issuance-and-validation", 1),
                        load(json, "token-issuance-and-validation", 2),
                        load(json, "distributed-trust-model", 1),
                        load(json, "distributed-trust-model", 2),
                        load(json, "common-configuration-mistakes", 1),
                        load(json, "testcontainers-integration-tests", 1),
                        load(json, "jwt-security-tests", 1),
                        load(json, "mockmvc-endpoint-tests", 1),
                        load(json, "spring-security-test", 1),
                        load(json, "authentication-unit-tests", 1),
                        load(json, "security-test-strategy", 1),
                        load(json, "debugging-spring-security", 1),
                        load(json, "defense-in-depth", 1),
                        load(json, "logging-auditing-and-privacy", 1),
                        load(json, "injection-and-browser-threat-context", 1),
                        load(json, "safe-error-handling-and-validation", 1),
                        load(json, "brute-force-and-abuse-protection", 1),
                        load(json, "secret-and-key-management", 1),
                        load(json, "https-and-security-headers", 1),
                        load(json, "token-transport-and-browser-storage", 1),
                        load(json, "csrf", 1),
                        load(json, "cors", 1),
                        load(json, "device-session-management", 1),
                        load(json, "logout-and-revocation", 1),
                        load(json, "token-rotation-and-reuse-detection", 1),
                        load(json, "refresh-token-model", 1),
                        load(json, "why-refresh-tokens-exist", 1),
                        load(json, "refresh-flow", 1),
                        load(json, "authorization-architecture", 1),
                        load(json, "team-and-manager-policies", 1),
                        load(json, "ownership-checks", 1),
                        load(json, "method-level-security", 1),
                        load(json, "roles-and-authorities-in-spring-security", 1),
                        load(json, "authorization-models", 1),
                        load(json, "request-level-authorization", 1),
                        load(json, "stateless-session-management", 1),
                        load(json, "spring-resource-server-approach", 1),
                        load(json, "custom-once-per-request-filter", 1),
                        load(json, "bearer-authentication-flow", 1),
                        load(json, "access-token-generation", 1),
                        load(json, "cryptographic-keys-and-algorithms", 1),
                        load(json, "token-design", 1),
                        load(json, "identity-and-access-vocabulary", 5)))
                .flatMap(Optional::stream).toList();
    }

    Optional<Content> pilot() {
        return pilot;
    }

    List<Content> published() {
        return published;
    }

    List<Content> releases(int release) {
        return java.util.stream.Stream.concat(published.stream(), archived.stream())
                .filter(content -> content.getManifest().getRelease() == release).toList();
    }

    private Optional<Content> load(ObjectMapper json, String key, int release) {
        String root = "/lessons/" + key + "/" + release + "/";
        try {
            var manifest = json.readValue(read(root + "manifest.json"), Manifest.class);
            require(key.equals(manifest.getKey()) && release == manifest.getRelease(), "Unexpected lesson package identity");
            return Optional.of(parse(manifest, read(root + "reading.md")));
        } catch (IOException | RuntimeException ex) {
            LoggerFactory.getLogger(LessonPackage.class).warn("Packaged lesson unavailable: {} release {}", key, release, ex);
            return Optional.empty();
        }
    }

    private static String read(String file) throws IOException {
        try (var stream = LessonPackage.class.getResourceAsStream(file)) {
            if (stream == null) throw new IOException("Missing packaged resource " + file);
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    static Content parse(Manifest manifest, String markdown) {
        var binding = manifest.getBinding();
        require(matches(manifest.getKey(), TOKEN) && manifest.getRelease() > 0, "Invalid lesson package identity");
        require(binding != null && "spring-security-roadmap".equals(binding.getSourceKey())
                && matches(binding.getSourceSha256(), "[a-f0-9]{64}")
                && matches(binding.getModuleTitle(), "Module [0-9]+ — .+")
                && matches(binding.getSessionTitle(), "Session [0-9]+\\.[0-9]+ — .+"), "Invalid curriculum binding");
        var objectives = manifest.getObjectives();
        require(objectives != null && !objectives.isEmpty() && objectives.entrySet().stream()
                .allMatch(entry -> matches(entry.getKey(), TOKEN) && nonBlank(entry.getValue())), "Invalid objectives");
        var sections = manifest.getSections();
        require(sections != null && !sections.isEmpty(), "Missing section outline");
        var cases = manifest.getCases();
        var outcomes = manifest.getOutcomes();
        boolean hasHttpContext = manifest.getRequest() != null || manifest.getTransport() != null || cases != null || outcomes != null;
        if (hasHttpContext) {
            require(nonBlank(manifest.getRequest()) && nonBlank(manifest.getTransport()), "Missing request context");
            require(outcomes != null && outcomes.size() == 3 && outcomes.stream().allMatch(o -> o != null
                            && nonBlank(o.title) && nonBlank(o.detail) && nonBlank(o.action) && matches(o.status, "401|403|200"))
                    && outcomes.stream().map(Outcome::getStatus).distinct().count() == outcomes.size(), "Invalid responses");
            require(cases != null && cases.size() == 4 && cases.stream().allMatch(c -> c != null
                            && nonBlank(c.label) && nonBlank(c.authentication) && nonBlank(c.destination)
                            && nonBlank(c.explanation) && matches(c.status, "401|403|200"))
                    && cases.stream().map(FlowCase::getLabel).distinct().count() == cases.size(), "Invalid request cases");
        }

        var node = Parser.builder().build().parse(markdown).getFirstChild();
        var reading = new ArrayList<ReadingSection>();
        var passageIds = new HashSet<String>();
        var visuals = manifest.getVisuals() == null ? Map.<String, Visual>of() : manifest.getVisuals();
        var visualIds = new HashSet<String>();
        var missions = new HashSet<String>();
        for (var section : sections) {
            require(section != null && matches(section.getAnchor(), TOKEN) && nonBlank(section.getTitle())
                    && section.getObjectives() != null && !section.getObjectives().isEmpty()
                    && section.getObjectives().stream().allMatch(id -> id != null && objectives.containsKey(id))
                    && reading.stream().noneMatch(existing -> existing.getAnchor().equals(section.getAnchor())), "Invalid section metadata");
            require(node instanceof Heading heading && heading.getLevel() == 2
                    && heading.getFirstChild() instanceof Text title && title.getNext() == null
                    && title.getLiteral().equals(section.getTitle()), "Section heading does not match manifest");
            var blocks = new ArrayList<Block>();
            for (node = node.getNext(); node != null; node = node.getNext()) {
                if (node instanceof Heading heading && heading.getLevel() == 2) break;
                if (node instanceof FencedCodeBlock marker && "passage".equals(marker.getInfo())) {
                    String anchor = marker.getLiteral().strip();
                    require(matches(anchor, "study-" + TOKEN) && passageIds.add(anchor), "Invalid or duplicate passage");
                    node = node.getNext();
                    require(node instanceof Heading heading && heading.getLevel() == 3, "Passage needs a heading");
                    blocks.add(new Block("passage", inline(node), null, anchor));
                } else if (node instanceof FencedCodeBlock marker && "visual".equals(marker.getInfo())) {
                    String id = marker.getLiteral().strip();
                    var visual = visuals.get(id);
                    require(matches(id, TOKEN) && visualIds.add(id) && validVisual(visual), "Invalid, missing or duplicate reading visual: " + id);
                    blocks.add(new Block("visual", List.of(), null, null, visual));
                } else {
                    blocks.add(block(node));
                }
            }
            require(!blocks.isEmpty(), "Empty reading section");
            var sectionMissions = blocks.stream().filter(b -> b.kind.equals("mission")).toList();
            require(sectionMissions.size() <= 1 && sectionMissions.stream().allMatch(b -> missions.add(b.text)),
                    "A mission must occur once in its own section");
            require(hasHttpContext || blocks.stream().noneMatch(b -> Set.of("outcomes", "request-flow").contains(b.kind)),
                    "HTTP activity needs request context");
            var practice = section.getPractice();
            long practiceMarkers = blocks.stream().filter(b -> b.kind.equals("practice")).count();
            require(practiceMarkers == (practice == null ? 0 : 1), "Practice marker must match a prompt");
            if (practice != null) {
                require(nonBlank(practice.prompt) && practice.choices != null && practice.choices.size() >= 2
                        && (practice.presentation == null || matches(practice.presentation, "prediction|diagnosis|experiment"))
                        && practice.choices.stream().allMatch(c -> c != null && nonBlank(c.label) && nonBlank(c.reason))
                        && practice.choices.stream().map(Choice::getLabel).distinct().count() == practice.choices.size(),
                        "Invalid reading practice");
            }
            var observations = section.getObservations();
            long evidenceMarkers = blocks.stream().filter(b -> b.kind.equals("evidence")).count();
            require(evidenceMarkers == (observations == null ? 0 : 1), "Evidence marker must match observations");
            if (observations != null) {
                require(observations.size() >= 2 && observations.stream().allMatch(o -> o != null
                        && nonBlank(o.request) && matches(o.status, "[1-5][0-9]{2}")
                        && (o.challenge == null || nonBlank(o.challenge))), "Invalid HTTP observations");
            }
            reading.add(new ReadingSection(section.getAnchor(), section.getTitle(), practice, observations,
                    section.getObjectives().stream().map(objectives::get).toList(), List.copyOf(blocks)));
        }
        require(node == null, "Unexpected section outside manifest");
        require(missions.isEmpty() || missions.size() == sections.size(), "Each mission section needs an activity");
        require(visualIds.equals(visuals.keySet()), "Unused reading visual");
        require(reading.stream().noneMatch(section -> passageIds.contains(section.getAnchor())), "Anchor collision");
        var lines = new HashSet<Integer>();
        var referenced = new HashSet<String>();
        var topics = manifest.getTopics();
        // The first HTTP pilot archives predate authored topic mappings. Their chapter bookmarks still work.
        boolean legacyHttpArchive = "http-401-and-403".equals(manifest.getKey()) && manifest.getRelease() <= 3;
        if (legacyHttpArchive && topics == null) topics = List.of();
        require(topics != null && (legacyHttpArchive || !topics.isEmpty()), "Missing topic coverage");
        for (var topic : topics) {
            require(topic != null && topic.sourceLine > 0 && lines.add(topic.sourceLine)
                    && nonBlank(topic.sourceLabel), "Invalid or duplicate source reference");
            require(topic.objectives != null && !topic.objectives.isEmpty()
                    && topic.objectives.stream().allMatch(objectives::containsKey), "Unknown topic objective");
            require(topic.passages != null && !topic.passages.isEmpty()
                    && passageIds.containsAll(topic.passages), "Unknown topic passage");
            referenced.addAll(topic.passages);
        }
        require(referenced.equals(passageIds), "Passage missing a topic reference");
        return new Content(manifest, List.copyOf(reading));
    }

    private static boolean validVisual(Visual visual) {
        return visual != null && matches(visual.layout, "flow|comparison|trace|stepper") && nonBlank(visual.title)
                && visual.groups != null && !visual.groups.isEmpty()
                && (!Set.of("trace", "stepper").contains(visual.layout) || visual.groups.size() == 1)
                && visual.groups.stream().allMatch(group -> group != null && nonBlank(group.title)
                && group.items != null && !group.items.isEmpty() && (!"stepper".equals(visual.layout) || group.items.size() >= 2)
                && group.items.stream()
                        .allMatch(item -> item != null && nonBlank(item.label) && nonBlank(item.detail)));
    }

    private static Block block(Node node) {
        if (node instanceof Paragraph) return new Block("paragraph", inline(node), null, null);
        if (node instanceof Heading heading && heading.getLevel() == 3) {
            return new Block("heading", inline(node), null, null);
        }
        if (node instanceof BlockQuote quote && quote.getFirstChild() instanceof Heading heading
                && heading.getLevel() == 3 && heading.getFirstChild() instanceof Text label && label.getNext() == null
                && heading.getNext() instanceof Paragraph paragraph && paragraph.getNext() == null) {
            require(Set.of("Engineering tip", "Common misconception", "Security warning", "Implementation details",
                    "Guided explanation", "Going deeper", "Debugger mindset", "Key takeaway").contains(label.getLiteral()), "Unknown teaching note");
            return new Block("note", inline(paragraph), null, label.getLiteral());
        }
        if (node instanceof FencedCodeBlock marker && "mission".equals(marker.getInfo())) {
            String mission = marker.getLiteral().strip();
            require(MISSIONS.contains(mission), "Unknown mission activity");
            return new Block("mission", List.of(), null, mission);
        }
        if (node instanceof FencedCodeBlock marker && "reader".equals(marker.getInfo())) {
            String widget = marker.getLiteral().strip();
            require(Set.of("outcomes", "request-flow", "practice", "evidence", "security-decision").contains(widget), "Unknown reading activity");
            return new Block(widget, List.of(), null, null);
        }
        if (node instanceof FencedCodeBlock code && Set.of("http", "text", "java", "json").contains(code.getInfo())) {
            return new Block("code", List.of(), code.getInfo(), code.getLiteral().stripTrailing());
        }
        throw new IllegalArgumentException("Unsupported lesson block: " + node.getClass().getSimpleName());
    }

    private static List<Span> inline(Node parent) {
        var spans = new ArrayList<Span>();
        for (var node = parent.getFirstChild(); node != null; node = node.getNext()) {
            if (node instanceof Text text) spans.add(new Span("text", text.getLiteral(), null));
            else if (node instanceof Code code) spans.add(new Span("code", code.getLiteral(), null));
            else if (node instanceof SoftLineBreak) spans.add(new Span("text", " ", null));
            else if (node instanceof Link link && link.getFirstChild() instanceof Text label && label.getNext() == null) {
                var destination = URI.create(link.getDestination());
                require("https".equals(destination.getScheme())
                        && Set.of("www.rfc-editor.org", "docs.spring.io", "docs.oracle.com", "pages.nist.gov", "cheatsheetseries.owasp.org", "www.postgresql.org")
                                .contains(destination.getHost() == null ? "" : destination.getHost())
                        && destination.getRawUserInfo() == null && destination.getPort() == -1, "Unsupported reference URL");
                spans.add(new Span("link", label.getLiteral(), destination.toASCIIString()));
            } else throw new IllegalArgumentException("Unsupported lesson markup: " + node.getClass().getSimpleName());
        }
        return List.copyOf(spans);
    }

    private static boolean matches(String value, String pattern) { return value != null && value.matches(pattern); }
    private static boolean nonBlank(String value) { return value != null && !value.isBlank(); }
    private static void require(boolean valid, String message) {
        if (!valid) throw new IllegalArgumentException(message);
    }

    @Data static class Manifest {
        private Map<String, Visual> visuals;
        private String key;
        private int release;
        private Binding binding;
        private List<Topic> topics;
        private Map<String, String> objectives;
        private List<OutlineSection> sections;
        private List<FlowCase> cases;
        private List<Outcome> outcomes;
        private String request;
        private String transport;
    }

    @Data static class Visual {
        private String layout;
        private String title;
        private List<VisualGroup> groups;
    }

    @Data static class VisualGroup {
        private String title;
        private List<VisualItem> items;
    }

    @Data static class VisualItem {
        private String label;
        private String detail;
    }

    @Data static class Topic {
        private int sourceLine;
        private String sourceLabel;
        private List<String> objectives;
        private List<String> passages;
    }

    @Data static class Binding {
        private String sourceKey;
        private String sourceSha256;
        private String moduleTitle;
        private String sessionTitle;
    }

    @Data static class OutlineSection {
        private String anchor;
        private String title;
        private List<String> objectives;
        private Practice practice;
        private List<Observation> observations;
    }

    @Data static class Observation {
        private String request;
        private String status;
        private String challenge;
    }

    @Data static class Practice {
        private String prompt;
        private List<Choice> choices;
        @JsonInclude(JsonInclude.Include.NON_NULL) private String presentation;
    }

    @Data static class Outcome {
        private String status;
        private String title;
        private String detail;
        private String action;
    }

    @Data static class Choice {
        private String label;
        private String reason;
    }

    @Data static class FlowCase {
        private String label;
        private String authentication;
        private String authorization;
        private String translation;
        private String destination;
        private String status;
        private String explanation;
    }

    @Value static class Content {
        Manifest manifest;
        List<ReadingSection> sections;
    }

    @Value static class ReadingSection {
        String anchor;
        String title;
        Practice practice;
        List<Observation> observations;
        List<String> objectives;
        List<Block> blocks;
    }

    @Value static class Block {
        String kind;
        List<Span> spans;
        String language;
        String text;
        @JsonInclude(JsonInclude.Include.NON_NULL) Visual visual;

        Block(String kind, List<Span> spans, String language, String text) {
            this(kind, spans, language, text, null);
        }

        Block(String kind, List<Span> spans, String language, String text, Visual visual) {
            this.kind = kind;
            this.spans = spans;
            this.language = language;
            this.text = text;
            this.visual = visual;
        }
    }

    @Value static class Span {
        String kind;
        String text;
        String href;
    }
}
