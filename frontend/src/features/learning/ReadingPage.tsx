import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, Flag, FlaskConical, Layers, Lightbulb, ListTree, LockKeyhole, MessageCircle, ShieldAlert, Target } from 'lucide-react'
import { ApiError } from '../curriculum/api'
import { getAssessmentCatalog, getLesson, type FlowCase, type Lesson, type Outcome, type ReadingSection, type Span } from './api'
import { InstructionFigure, OutcomeCards, ReadingPractice, RequestFlow } from './ReadingActivities'
import { CodeSample } from './CodeSample'
import { loadReadingWorkshops, type ReadingWorkshops } from './readingWorkshops'
import { ReadingMissionPanel } from './ReadingMissionPanel'
import { useReadingProgress } from './useReadingProgress'
import { isMissionId, type MissionId, type MissionState, type ReportActivity } from './missionIds'
import { labForLesson } from './labs/catalog'
import './reading.css'
import './missions.css'

const tokenLaboratoryIntroductions: Partial<Record<MissionId,string>> = {
  'scan-validation-spectrum': 'Follow the token to its first failed trust boundary.',
  'trace-request-scope-timeline': 'Follow request identity, access validity and logout across independent boundaries.',
  'close-resource-server-sockets': 'Connect the framework components that receive and validate a bearer.',
  'chart-dispatch-marker': 'Change the dispatch wiring and inspect where the filter actually runs.',
  'scan-bearer-envelope': 'Follow a bearer credential from the header to the request boundary.',
  'press-compact-signing-input': 'Turn a trusted claim set into the exact signing input.',
  'compare-delivered-key-capability': 'Move key material and observe which capabilities move with it.',
  'route-token-envelope': 'Route a credential to its intended consumer.',
}
const accessCommandIntroductions: Partial<Record<MissionId, string>> = {
  'connect-domain-enforcement-blueprint': 'Trace both entrances to one enforcement point and record usable decision evidence.',
  'inspect-readable-collection': 'Filter the same task set, then compare current and cached team scope.',
  'inspect-stored-owner-lens': 'Inspect stored ownership, then prove which actions can change a record.',
  'step-method-invocation-cutaway': 'Open the method frame and inspect where authorization can still prevent execution.',
  'cast-effective-authorities': 'Follow the exact authorities from authenticated evidence to the rule.',
  'explore-access-atlas': 'Move the access boundary and verify exactly which work survives.',
  'route-request-switchyard': 'Place the winning HTTP rule and verify which requests it changes.',
}
const distributedLaboratoryIntroductions: Partial<Record<MissionId, string>> = {
  "correlate-architecture-evidence": "Correlate sanitized evidence, revise the affected trust boundary and prove the resulting behavior.",
  "schedule-directory-change-delivery": "Observe an account change across independent actors, then assign the duties that keep a provider operational.",
  "route-and-compare-oidc-evidence": "Compare what each recipient can establish, then repair a sign-in without widening resource access.",
  "route-oauth-protocol-messages": "Build the authorization exchange by sending the right evidence to each channel.",
  "bind-workload-authorization": "Assemble the service and user evidence required by each operation before connecting.",
  "assemble-delegated-dispatch": "Assemble scoped evidence, select its destination and compare the peer against the signed actor.",
  "route-independent-gateway-lanes": "Move one verified caller through a redundant ingress path and the independent record policy.",
  "operate-independent-jwk-caches": "Move a shared publication clock while each verifier keeps its own cached state.",
  "qualify-independent-issuer-chambers": "Give two consumers independent trust and preserve a narrower authorization boundary.",
  "pin-live-distributed-handoffs": "Dispatch an operation and test what survives when one actor changes.",
  "pin-sanitized-architecture-receipts": "Build a conceptual trust map from evidence that can change.",
  "propagate-identity-directory-change": "Follow the effect of identity changes across a provider and independent consumers.",
  "deliver-oidc-evidence-to-inboxes": "Route identity, resource access and profile evidence to the correct recipient.",
  "choreograph-oauth-channel-handoffs": "Follow a permission request through browser, token endpoint and resource channels.",
  "advance-workload-trust-circuit": "Follow peer authentication, workload identity and the final operation decision.",
  "dispatch-scoped-delegation-envelope": "Inspect the actor, subject and audience before a grant leaves one service.",
  "trace-ingress-and-record-decisions": "Trace one request through ingress admission and independent record policy.",
  "compare-publisher-and-verifier-clocks": "Compare two verifiers as one trusted key set changes.",
  "deliver-audience-bound-grant": "Send one grant across two independently enforcing consumers.",
  "dispatch-distributed-trust-hops": "Replay one sign-in and two resource routes across independent trust boundaries.",
}

const engineeringDebuggerIntroductions: Partial<Record<MissionId, string>> = {
  "stage-protected-configuration-revision": "Compare a narrow candidate with its baseline and preserve explicit refusal evidence.",
  "prove-isolated-integration-readiness": "Follow startup from an available runtime to verified isolated database behavior.",
  "inspect-jwt-verification-scope": "Distinguish an installed JWT context from executed verification and later authorization.",
  "inspect-endpoint-response-and-effect": "Verify who wrote the HTTP response and what happened to protected data.",
  "inspect-installed-test-context": "Inspect the test-installed principal and keep context evidence separate from credentials.",
  "inspect-authentication-call-receipt": "Inspect which dependency ran, then prove a rejected path stayed side-effect free.",
  "compare-assertion-survival": "Reveal an undetected effect, then give each security claim observable evidence.",
  "pin-first-security-divergence": "Compare a known-good trace with the first event that changes an incident outcome.",
}
const securityOperationsIntroductions: Partial<Record<MissionId, string>> = {
  "inspect-independent-enforcement-path": "Follow independent decisions and collect evidence before approving a release.",
  "project-minimal-audit-evidence": "Follow audit provenance from the deciding component to a purpose-limited record.",
  "compare-bound-query-channel": "Follow the same inert data across query, page and attachment boundaries.",
  "move-normalized-write-command": "Trace the value that may be written and the evidence that may be returned.",
  "diagnose-independent-admission-budgets": "Read admission budgets independently and preserve legitimate service through recovery.",
  "commission-vault-custody": "Separate artifact, workload identity and key custody, then rehearse planned rotation.",
  "commission-two-transport-hops": "Verify independent transport hops and attach each response policy to the operation it controls.",
  "compare-credential-compartments": "Compare retained values, credential delivery and what a document can inspect.",
  "compare-request-intent-proof": "Follow identity and intent as separate evidence across a browser write.",
  "compare-origin-territories": "Compare browser boundaries, follow the request and verify a narrow production rule.",
}
const sessionLifecycleIntroductions: Partial<Record<MissionId, string>> = {
  'compare-tab-and-device-grants': 'Follow shared browser state, distinct device grants and authoritative admission.',
  'disassemble-logout-state': 'Separate browser cleanup, issuer withdrawal and remaining resource access.',
  'schedule-conditional-renewal-workers': 'Interleave two issuer workers and inspect which family change commits.',
  'inspect-opaque-renewal-custody': 'Open the client and issuer artifacts and compare their separate evidence.',
  'measure-independent-session-clocks': 'Compare the resource clock with the issuer’s independent renewal deadline.',
  'observe-sealed-renewal-transaction': 'Follow one renewal through eligibility, storage commit and client delivery.',
}

export function ReadingPage() {
  const { sessionId = '' } = useParams()
  const location = useLocation()
  const requestedRelease = new URLSearchParams(location.search).get('release')
  const fromTopic = location.state?.fromTopic
  const checklist = `/roadmap/sessions/${encodeURIComponent(sessionId)}` +
    (typeof fromTopic === 'string' ? '#topic-' + encodeURIComponent(fromTopic) : '')
  const query = useQuery({
    queryKey: requestedRelease === null ? ['learning', 'lesson', sessionId] : ['learning', 'lesson', sessionId, requestedRelease],
    queryFn: () => getLesson(sessionId, requestedRelease),
    retry: false,
  })
  const anchor = location.hash.slice(1)
  const assessments = useQuery({ queryKey: ['learning','assessment-catalog'], queryFn: getAssessmentCatalog })
  const lesson = query.data
  const workshops = useQuery({
    queryKey: ['learning', 'workshop-code', lesson?.key, lesson?.release],
    queryFn: () => loadReadingWorkshops(lesson!), enabled: Boolean(lesson), staleTime: Infinity, retry: false,
  })
  const chapters = workshops.data ? lesson?.sections : undefined
  const target = chapters?.some(s => s.anchor === anchor ||
    s.blocks.some(b => b.kind === 'passage' && b.text === anchor)) ? anchor : undefined
  const [visibleAnchor, setVisibleAnchor] = useState('')

  // Only deliberate navigation moves focus or scrolls. Tracking the viewport never writes history.
  useEffect(() => {
    if (!chapters) return
    const frame = requestAnimationFrame(() => {
      const heading = target && document.getElementById(target)
      if (heading) {
        heading.focus({ preventScroll: true })
        heading.scrollIntoView?.({ block: 'start', behavior: 'instant' })
      } else {
        document.getElementById('reading-title')?.focus({ preventScroll: true })
        window.scrollTo(0, 0)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [chapters, target, location.key])

  useEffect(() => {
    if (!chapters) return
    const headings = chapters.map(s => document.getElementById(s.anchor)).filter(h => h !== null)
    let frame = 0
    const measure = () => {
      frame = 0
      const first = headings[0]
      if (!first) return
      const offset = (parseFloat(getComputedStyle(first).scrollMarginTop) || 0) + 3
      const active = headings.filter(h => h.getBoundingClientRect().top <= offset).at(-1) ?? first
      setVisibleAnchor(active.id)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined
    const article = headings[0]?.closest('article')
    if (article) observer?.observe(article)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [chapters])

  if (query.isPending) return <p className="empty-state" role="status">Loading lesson…</p>
  if (query.isError) {
    const missing = query.error instanceof ApiError && [400, 404].includes(query.error.status)
    return <section className="empty-state">
      <h1>Lesson unavailable</h1>
      <p role="alert">{missing ? 'There is no published reading for this session in the current curriculum.' : 'The reading could not be loaded. You can retry or return to the checklist.'}</p>
      {!missing && <button className="secondary-button" onClick={() => void query.refetch()}>Retry</button>}
      <Link to={checklist}>Back to checklist</Link>
    </section>
  }

  if (workshops.isError) return <section className="empty-state" role="alert"><h1>Workshop unavailable</h1>
    <p>The lesson activities could not load.</p>
    <button className="secondary-button" onClick={() => window.location.reload()}>Retry workshop</button>
    <Link to={checklist}>Back to checklist</Link></section>
  if (!workshops.data) return <p className="empty-state" role="status">Opening lesson activities…</p>

  return <ReadingContent workshops={workshops.data} key={sessionId + ':' + query.data.release} lesson={query.data} checklist={checklist}
    visibleAnchor={visibleAnchor} missingAnchor={Boolean(anchor && !target)}
    hasAssessment={Array.isArray(assessments.data) && assessments.data.includes(sessionId)}/>
}

function ReadingContent({ workshops, lesson, checklist, visibleAnchor, missingAnchor, hasAssessment }: {
  workshops: ReadingWorkshops
  lesson: Lesson; checklist: string; visibleAnchor: string; missingAnchor: boolean; hasAssessment: boolean
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [replay, setReplay] = useState(0)
  const [toolsOpen, setToolsOpen] = useState(false)
  const reader = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLElement>(null)
  const { session, sections, release, cases, outcomes, request, transport } = lesson
  const lab = labForLesson(lesson.key)
  const index = Math.max(0, sections.findIndex(section => section.anchor === visibleAnchor))
  const current = sections[index]
  const [sessionNumber, title] = session.title.split(' — ', 2)
  const missions = sections.map(section => {
    const id = section.blocks.find(block => block.kind === 'mission')?.text ?? null
    return isMissionId(id) ? id : null
  })
  const missionMode = missions.every(id=>id!==null) && missions.length > 0
  const progress = useReadingProgress(session.id, release, missionMode)
  const states = missions.map((id): MissionState => {
    const state = id ? progress.activity[id] : undefined
    return state === 'COMPLETED' ? 'Activity completed' : state === 'IN_PROGRESS' ? 'In progress' : 'Not explored'
  })
  const completed = missionMode && states.every(state => state === 'Activity completed')
  const labStyle = missions[0] === 'build-export-grants' ? 'policy' : missions[0] === 'build-http-request' ? 'http' :
    missions[0] === 'follow-session-signin' ? 'sessions' : missions[0] === 'triage-security-request' ? 'spring-trace' :
      missions[0] === 'dispatch-token-pair' ? 'token-lifecycle' : missions[0] === 'inspect-jwt-envelope' ? 'jwt' : missions[0] === 'route-mechanism' ? 'mechanisms' : missions[0] === 'triage-auth-signals' ? 'threats' :
        missions[0] === 'cross-spring-boundary' ? 'spring-boundary' : missions[0] === 'follow-servlet-call' ? 'servlet-filters' :
          missions[0] === 'open-auth-context' ? 'security-context' : missions[0] === 'route-auth-provider' ? 'auth-providers' :
            missions[0] === 'build-rest-chain' ? 'initial-rest' : missions[0] === 'audit-config-order' ? 'config-principles' : undefined
  const missionIntro = missions[0] === 'rebuild-account-memberships' ? 'Trace shared grants and protect a public profile through a schema change' :
    missions[0] === 'inspect-identity-graph' ? 'Trace grants, test account conditions and verify the public profile' :
    missions[0] === 'compare-real-verifier-fixtures' ? 'Compare verified fixtures and rehearse a version-checked password format upgrade' :
    missions[0] === 'inspect-password-verifiers' ? 'Inspect password verifiers, budget work and test a safe format upgrade' :
    missions[0] === 'inspect-enrollment-envelope' ? 'Review the request envelope and separate intake from committed enrollment' :
    missions[0] === 'bind-registration-request' ? 'Dispatch DTO fixtures, race duplicate requests and review the enrollment receipt' :
    missions[0] === 'project-detached-userdetails' ? 'Build the provider snapshot and test its lifetime beyond the persistence context' :
    missions[0] === 'inspect-loaded-account' ? 'Inspect UserDetails, repair authority mapping and verify the detached account snapshot' :
    missions[0] === 'issue-bounded-login-receipts' ? 'Separate password verification, the public sign-in receipt and later session identity' :
    missions[0] === 'construct-password-login' ? 'Trace password proof, test account decisions and restore identity across requests' :
    missions[0] === 'route-account-incident-docket' ? 'Assign response ownership and join a safe public receipt to its restricted evidence' :
    missions[0] === 'shape-api-problems' ? 'Route failures, compare public responses and correlate internal evidence' :
    missions[0] === 'review-token-purpose' ? 'Design a JWT trust contract, test clock boundaries and inspect logout behavior' :
    missions[0] === 'compare-jwt-signing-roles' ? 'Trace signing authority, rehearse a key rollover and enforce verifier policy' :
    missions[0] === 'assemble-access-token' ? 'Trace the signing boundary and build a minimal bearer response' :
    missions[0] === 'trace-access-validation' ? 'Trace decoder failures, test claim boundaries and compose verifier policy' :
    missions[0] === 'inspect-bearer-carrier' ? 'Trace bearer evidence to the controller and audit the request boundary' :
    missions[0] === 'inspect-once-dispatch' ? 'Inspect servlet dispatches and repair a custom filter chain' :
    missions[0] === 'wire-resource-server' ? 'Connect a Resource Server and test its authority and failure contracts' :
    missions[0] === 'trace-stateless-requests' ? 'Trace request identity, revoke access, and diagnose stale account state' :
    missions[0] === 'inspect-model-matrix' ? 'Inspect who gets access, trace the decision, and ship a narrower policy' :
    missions[0] === 'inspect-authority-snapshot' ? 'Inspect effective authorities, reproduce a denied access decision, and repair grant mapping' :
    missions[0] === 'inspect-request-gates' ? 'Trace the first matching rule, repair rule order, and verify the request contract' :
    missions[0] === 'activate-method-guard' ? 'Follow managed service calls, inspect policy inputs, and verify method guards' :
    missions[0] === 'trace-ownership-evidence' ? 'Trace trusted ownership, test per-action grants, and verify scoped writes' :
    missions[0] === 'trace-team-roster' ? 'Inspect manager scope, replay a team move, and test the shared policy' :
    missions[0] === 'place-authorization-controls' ? 'Place authorization boundaries, trace the first denial, and review the release' :
    missions[0] === 'measure-refresh-access-window' ? 'Explore expiry, compare sign-in continuity, and choose a bounded renewal lifecycle' :
    missions[0] === 'inspect-refresh-secret-shape' ? 'Inspect opaque credentials, model issuer records, and verify safe retention' :
    missions[0] === 'route-refresh-flow-request' ? 'Trace the first renewal denial, stage issuance, and verify commit before response' :
    missions[0] === 'run-rotation-transition' ? 'Trace one-use rotation, resolve competing writes, and review verified reuse' :
    missions[0] === 'inspect-logout-boundaries' ? 'Compare logout boundaries, scope renewal withdrawal, and test remaining access' :
    missions[0] === 'inspect-device-directory' ? 'Inspect independent grants, control enrollment, and review a device withdrawal' :
    missions[0] === 'compare-cors-origins' ? 'Compare origins, trace preflight, and repair a browser deployment' :
    missions[0] === 'inventory-ambient-credentials' ? 'Trace session-bound proof, compare cookie rules, and review a mixed authentication policy' :
    missions[0] === 'inspect-credential-delivery' ? 'Inspect credential custody, trace both BFF hops, and review browser and native designs' :
    missions[0] === 'inspect-edge-transport' ? 'Trace the edge, inspect browser policy, and verify a production HTTPS release' :
    missions[0] === 'separate-secret-sources' ? 'Evaluate secret custody, stage key rotation, and contain a repository exposure' :
    missions[0] === 'compare-login-budgets' ? 'Compare login budgets, step a recovery clock, and review suspicious outcomes' :
    missions[0] === 'trace-normalized-command' ? 'Trace a write command, inspect a safe response, and verify failure leaves state intact' :
    missions[0] === 'bind-query-values' ? 'Bind data, inspect document boundaries, and keep unverified attachments quarantined' :
    missions[0] === 'classify-security-events' ? 'Classify decisions, trace committed evidence, and investigate through separated log streams' :
    missions[0] === 'trace-independent-layer-paths' ? 'Trace layered decisions, compare trust assumptions, and review release evidence' :
    missions[0] === 'trace-registration-unit' ? 'Trace authentication calls, inspect assertions, and uncover unit-test evidence gaps' :
    missions[0] === 'inspect-security-test-context' ? 'Inspect test identities, trace request decisions, and repair misleading security coverage' :
    missions[0] === 'trace-mvc-endpoint-contract' ? 'Trace protected routes, inspect organizational scope, and verify public errors' :
    missions[0] === 'trace-bearer-resolution' ? 'Trace bearer resolution, compare verifier evidence, and inspect mapped authorities' :
    missions[0] === 'trace-integration-startup' ? 'Trace integration startup, verify database effects, and repair isolation gaps' :
    missions[0] === 'trace-security-decision' ? 'Follow security decisions, isolate the failing layer, and review safe diagnostics' :
    missions[0] === 'repair-request-policy' ? 'Repair configuration defects and prove the allowed and denied contracts' :
    missions[0] === 'inspect-distributed-roles' ? 'Inspect service boundaries and prove how failures affect protected requests' :
    missions[0] === 'trace-issued-grant' ? 'Trace token custody, coordinate key delivery, and test who accepts the grant' :
    missions[0] === 'verify-rsa-evidence' ? 'Inspect verification keys, schedule overlap, and diagnose a key-source outage' :
    missions[0] === 'trace-edge-decisions' ? 'Follow ingress decisions, inspect evidence provenance, and verify downstream policy' :
    missions[0] === 'inspect-propagation-strategies' ? 'Compare identity evidence, validate delegated access, and minimize what crosses each boundary' :
    missions[0] === 'inspect-workload-boundaries' ? 'Trace machine identity, compare service credentials, and review narrow workload permissions' :
    missions[0] === 'trace-oauth-code-flow' ? 'Trace authorization exchanges, verify S256, and test how each resource enforces its grant' :
    missions[0] === 'trace-oidc-login' ? 'Trace login evidence, validate its recipient, and verify the identity boundary' :
    missions[0] === 'trace-identity-lifecycle' ? 'Trace account changes, inspect provider trust, and allocate long-term operating responsibilities' :
    missions[0] === 'classify-architecture-evidence' ? 'Trace a fictional request, classify evidence, and assemble a shareable architecture map' :
    missions[0] === 'audit-release-boundaries' ? 'Audit a release candidate and separate verified controls, blockers and bounded limitations' :
    missions[0] === 'classify-documentation-evidence' ? 'Reconcile source evidence, build request diagrams, and compose a reproducible README preview' :
    missions[0] === 'reconstruct-delivery-environment' ? 'Run a release evidence review, repair a candidate, and explain the security boundaries' :
    missions[0] === 'place-learning-repository-files' ? 'Organize the practice repository, trace Git references, and verify a handoff' :
    missions[0] === 'stage-repository-artifacts' ? 'Prepare a shared snapshot, edit a claim, and verify what a reviewer can clone' :
    missions[0] === 'assemble-boot-layer-bench' ? 'Trace a startup, compare independent probes, and repair an unregistered route' :
    missions[0] === 'align-learning-java-toolchain' ? 'Trace toolchain evidence, resolve dependencies, and diagnose PostgreSQL connectivity' :
    missions[0] === 'assemble-spring-learning-project' ? 'Trace startup, verify liveness and PostgreSQL separately, and review a project baseline' :
    labStyle === 'policy' ? 'Build, break and repair a workspace export policy' :
    labStyle === 'http' ? 'Construct requests, trace transport and diagnose responses' :
      labStyle === 'sessions' ? 'Operate a session from sign-in through expiration and logout' :
        labStyle === 'spring-trace' ? 'Trace Spring Security calls, repair responses and prepare for the Coding Lab' :
          labStyle === 'token-lifecycle' ? 'Trace token issuance, expiration and withdrawal' :
            labStyle === 'jwt' ? 'Inspect a JWT and defend the verifier’s trust decisions' : labStyle === 'mechanisms' ? 'Compare authentication designs against real operating requirements' : labStyle === 'threats' ? 'Classify incident evidence and verify authentication defenses' : labStyle === 'spring-boundary' ? 'Trace the path from the Spring Security boundary to domain policy' : labStyle === 'servlet-filters' ? 'Follow servlet calls, compare filter chains and diagnose an active trace' : labStyle === 'security-context' ? 'Inspect authentication objects and trace context through requests and tasks' : labStyle === 'auth-providers' ? 'Route evidence through providers and inspect the result' : labStyle === 'initial-rest' ? 'Configure a small API and inspect its request and response contract' : labStyle === 'config-principles' ? 'Review matcher order, context policy and browser protections' : 'Trace evidence, inspect a caller and decide access'

  useLayoutEffect(()=>{
    const panel = rail.current
    const page = reader.current
    if (!missionMode || !panel || !page) return
    const measure = ()=>page.style.setProperty('--rd-mobile-rail',Math.ceil(panel.getBoundingClientRect().height+14)+'px')
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    return ()=>observer.disconnect()
  },[missionMode])

  const studio = missions[0] === 'compare-client-paths'
  const accountRecoveryIntro = missions[0] === 'inspect-verifier-cutaway'
    ? 'Open a stored verifier and follow both comparison paths.'
    : missions[0] === 'edit-account-role-paths' ? 'Change the relationships that give an account its grants.'
    : missions[0] === 'feed-registration-stencil' ? 'Follow one address from request to durable account.'
    : missions[0] === 'wire-user-details-snapshot' ? 'Assemble the identity data Spring can safely read.'
    : missions[0] === 'trace-login-receipt-frames' ? 'Follow verified identity over two HTTP requests.'
    : missions[0] === 'rewire-problem-responder' ? 'Trace a response to the component that wrote it.' : undefined
  const accountRecovery = Boolean(accountRecoveryIntro)
  const firstMission = missions[0]
  const tokenLaboratoryIntro = firstMission ? tokenLaboratoryIntroductions[firstMission] : undefined
  const accessCommandIntro = firstMission ? accessCommandIntroductions[firstMission] : undefined
  const sessionLifecycleIntro = firstMission ? sessionLifecycleIntroductions[firstMission] : undefined
  const securityOperationsIntro = firstMission ? securityOperationsIntroductions[firstMission] : undefined
  const engineeringDebuggerIntro = firstMission ? engineeringDebuggerIntroductions[firstMission] : undefined
  const distributedLaboratoryIntro = firstMission ? distributedLaboratoryIntroductions[firstMission] : undefined
  const compactTools = accountRecovery || Boolean(tokenLaboratoryIntro || accessCommandIntro || sessionLifecycleIntro || securityOperationsIntro || engineeringDebuggerIntro || distributedLaboratoryIntro) || missions[0] === 'stage-repository-artifacts' || missions[0] === 'assemble-boot-layer-bench'
    || missions[0] === 'send-identity-evidence' || missions[0] === 'shape-export-perimeter'
    || missions[0] === 'capture-report-exchanges' || missions[0] === 'observe-session-cookie-and-record'
    || missions[0] === 'route-access-and-renewal'
    || missions[0] === 'inspect-protected-jwt-bytes'
    || missions[0] === 'fit-mechanisms-to-client-boundaries' || missions[0] === 'correlate-auth-incident-evidence'
    || missions[0] === 'advance-export-boundary' || missions[0] === 'unwind-servlet-filter-stack'
    || missions[0] === 'capture-authentication-snapshots'
    || missions[0] === 'predict-provider-dispatch'
    || missions[0] === 'compare-rest-route-exposure'
    || missions[0] === 'compare-security-response-writers'
    || missions[0] === 'review-first-matching-rule'
    || missions[0] === 'rebuild-account-memberships' || missions[0] === 'route-account-incident-docket' || missions[0] === 'issue-bounded-login-receipts' || missions[0] === 'project-detached-userdetails' || missions[0] === 'inspect-enrollment-envelope' || missions[0] === 'compare-real-verifier-fixtures'
  return <div ref={reader} className={'reading-page' + (missionMode ? ' mx-reader' : '')}
    data-lab={studio ? 'onboarding-studio' : labStyle} data-west-quay={missions.includes('west-quay-connection-atlas') || undefined}
    data-account-recovery={accountRecovery || undefined}
    data-token-lab={Boolean(tokenLaboratoryIntro) || undefined}
    data-access-command={Boolean(accessCommandIntro) || undefined}
    data-engineering-debugger={Boolean(engineeringDebuggerIntro) || undefined}
    data-distributed-studio={Boolean(distributedLaboratoryIntro) || undefined}
    data-security-operations={Boolean(securityOperationsIntro) || undefined}
    data-session-lifecycle={Boolean(sessionLifecycleIntro) || undefined}
    data-compact-tools={compactTools || undefined}>
    <nav className="rd-crumbs" aria-label="Breadcrumb">
      <Link to="/roadmap">Roadmap</Link><ChevronRight size={13} />
      <Link to={`/roadmap/modules/${session.moduleId}`}>{session.moduleTitle.split(' — ')[0]}</Link><ChevronRight size={13} />
      <Link to={checklist}>{sessionNumber}</Link><ChevronRight size={13} /><span aria-current="page">Reading</span>
    </nav>
    <header className="rd-hero">
      <div><div className="rd-kicker"><BookOpen size={16} aria-hidden="true"/> {missionMode ? 'Interactive reading · ' + sessionNumber : 'Reading workspace'}</div>
        <h1 id="reading-title" tabIndex={-1}>{title ?? session.title}</h1>
        <p>{distributedLaboratoryIntro ?? engineeringDebuggerIntro ?? securityOperationsIntro ?? sessionLifecycleIntro ?? accessCommandIntro ?? tokenLaboratoryIntro ?? accountRecoveryIntro ?? (
          studio ? 'DataGrip connects. The service stops before its first query. Follow the evidence from each client.' : missionMode ? `${missionIntro} across ${missions.length} hands-on missions.` :
          <>{session.moduleTitle.split(' — ').at(-1)} <span> / </span> {sessionNumber}</>)}</p>
      </div>
      {request && transport && <div className="rd-endpoint"><LockKeyhole size={19}/><div><small>{transport}</small><code>{request}</code></div></div>}
    </header>
    <div className="rd-layout">
      <aside ref={rail} className="rd-rail" data-tools-open={toolsOpen || Boolean(progress.failure || progress.blocker.state === 'blocked')}>
        {(studio || compactTools) && <button type="button" className="dq-mobile-tools"
          aria-expanded={toolsOpen || Boolean(progress.failure || progress.blocker.state === 'blocked')}
          disabled={Boolean(progress.failure || progress.blocker.state === 'blocked')}
          onClick={() => setToolsOpen(open => !open)}>
          <ListTree size={17} aria-hidden="true"/>Lesson path &amp; progress
          <span aria-live="polite">{progress.failure ? 'Retry needed' : progress.protecting ? 'Saving…' : progress.loading ? 'Loading…' : progress.snapshot?.updatedAt ? 'Saved · ' : ''}{states.filter(state => state === 'Activity completed').length} / {missions.length}</span>
          <ChevronDown size={15} aria-hidden="true"/>
        </button>}
        <nav aria-label="Lesson path" className="rd-path">
          <h2><ListTree size={17}/> Lesson path</h2>
          <ol>{sections.map((section, i) => <li key={section.anchor}>
            <Link to={{ search: location.search, hash: '#' + section.anchor }} state={location.state} aria-label={section.title}
              aria-describedby={missionMode ? 'activity-' + section.anchor : undefined} aria-current={index === i ? 'step' : undefined}>
              <span className="rd-node" aria-hidden="true">{missionMode && states[i] === 'Activity completed' ? <Check size={14}/> : i + 1}</span>{section.title}
              {missionMode && <small id={'activity-' + section.anchor} className="mx-path-state" data-state={states[i]}>{states[i]}</small>}
            </Link>
          </li>)}</ol>
          <label className="rd-mobile-path"><span className="sr-only">Choose a section</span>
            <select value={current.anchor} aria-describedby={missionMode ? 'current-mission-status' : undefined}
              onChange={e => void navigate({search: location.search, hash: '#' + e.target.value}, {state: location.state})}>
              {sections.map((section, i) => <option value={section.anchor} key={section.anchor}>{i + 1}. {section.title}{missionMode && states[i] === 'Activity completed' ? ' ✓' : ''}</option>)}
            </select><ChevronDown size={16} aria-hidden="true"/>
            {missionMode && <span className="sr-only" id="current-mission-status">{states[index]}</span>}
          </label>
        </nav>
        {missionMode && <ReadingMissionPanel states={states} missions={missions} sections={sections}
          release={release} progress={progress} onReplay={()=>setReplay(previous=>previous+1)}/>}
        <div className="rd-goals" key={current.anchor}><h2><Target size={17}/> Learning objectives</h2>
          <ul>{current.objectives.map(goal => <li key={goal}>{goal}</li>)}</ul>
        </div>
        <Link className="rd-back" to={checklist}><ArrowLeft size={16}/> Back to checklist</Link>
      </aside>
      <article className="rd-article" aria-label={session.title} inert={progress.resetting}>
        {missingAnchor && <p role="status">This bookmark is unavailable. Showing the first section.</p>}
        {sections.map((section, i) => {
          const id = missions[i]
          return <LessonSection workshops={workshops} key={section.anchor} experimentRun={replay + ':' + progress.resetEpoch}
            section={section} number={i + 1} total={sections.length} cases={cases} outcomes={outcomes} request={request}
            mission={id ? { id, state: states[i], report: done => progress.report(id, done ?? false) } : undefined}/>
        })}
        <section className={'rd-ending' + (missionMode ? ' mx-ending' : '')} aria-labelledby="reading-next">
          <h2 id="reading-next">{completed ? 'All mission activities complete' : 'From reading to practice'}</h2>
          {missionMode ? <>
            <p>{completed ? `You completed ${missions.length} formative activities. Take the independent assessment to check your reasoning.` :
              'Continue with independent practice whenever you are ready.'}</p>
            {hasAssessment && <Link className="primary-button" to={`/learn/${session.id}/assessment`}>Practice assessment <ArrowRight size={16} aria-hidden="true"/></Link>}
          </> : <>
            <p>Try explaining these decisions from memory. Then revisit the passage where your explanation needs more evidence.</p>
            <ul>{[...new Set(sections.flatMap(section => section.objectives))].map(goal => <li key={goal}>{goal}</li>)}</ul>
            {hasAssessment && <p>Try the <Link to={`/learn/${session.id}/assessment`}>practice assessment</Link> to explain and check your decisions.</p>}
          </>}
          {lab && <Link className="secondary-button" to={`/learn/${session.id}/lab`}><FlaskConical size={16} aria-hidden="true"/>Open Coding Lab</Link>}
          <nav className="rd-turn" aria-label="After reading">
            <Link to={{ search: location.search, hash: '' }} state={location.state}>Back to top</Link>
            <Link className="rd-next" to={checklist}>Return to session checklist<ArrowRight size={16}/></Link>
          </nav>
        </section>
      </article>
    </div>
  </div>
}

function Inline({ spans }: { spans: Span[] }) {
  return spans.map((span, i) => {
    if (span.kind === 'code') return <code key={i}>{span.text}</code>
    if (span.kind === 'link' && span.href) return <a key={i} href={span.href}>{span.text}</a>
    return span.text
  })
}

function TeachingNote({ title, spans }: { title: string; spans: Span[] }) {
  if (title === 'Implementation details' || title === 'Guided explanation' || title === 'Going deeper') {
    const Icon = title === 'Guided explanation' ? MessageCircle : Layers
    return <details className="rd-disclosure"><summary><Icon size={17}/>{title}<ChevronDown size={16}/></summary>
      <p><Inline spans={spans}/></p></details>
  }
  const warning = title === 'Security warning' || title === 'Common misconception'
  const Icon = warning ? ShieldAlert : title === 'Engineering tip' ? Lightbulb : Flag
  return <aside className={'rd-note ' + (warning ? 'caution' : title === 'Debugger mindset' ? 'rd-debug-note' : 'insight')}><Icon size={19}/>
    <div><h3>{title}</h3><p><Inline spans={spans}/></p></div></aside>
}

function LessonSection({ workshops, section, number, total, cases, outcomes, request, mission, experimentRun }: {
  workshops: ReadingWorkshops
  number: number; total: number; section: ReadingSection; cases: FlowCase[] | null; outcomes: Outcome[] | null; request: string | null
  mission?: { id: MissionId; state: MissionState; report: ReportActivity }
  experimentRun: string
}) {
  const Activity = mission && workshops.activities[mission.id]
  const { SecurityDecision, PolicyWalkthrough } = workshops
  return <section className="rd-chapter" aria-labelledby={section.anchor}>
    <div className="rd-section-meta">{mission ? 'Mission' : 'Section'} {number} / {total}
      {mission && <span className="mx-mission-state" data-state={mission.state}>{mission.state}</span>}</div>
    <h2 id={section.anchor} tabIndex={-1}>{section.title}</h2>
    {section.blocks.map((block, i) => {
      const experimentKey = i + ':' + experimentRun
      switch (block.kind) {
        case 'outcomes': return outcomes && <OutcomeCards key={i} outcomes={outcomes}/>
        case 'request-flow': return cases && request && <RequestFlow key={experimentKey} cases={cases} request={request}/>
        case 'practice': return section.practice && <ReadingPractice key={experimentKey} practice={section.practice}/>
        case 'security-decision': return SecurityDecision && <SecurityDecision key={experimentKey}/>
        case 'mission': return mission && Activity && <Activity key={experimentKey} report={mission.report}/>
        case 'visual': return block.visual && <InstructionFigure key={i} visual={block.visual}/>
        case 'evidence': return <table key={i} className="rd-evidence">
          <caption>Observed responses · hypothetical</caption>
          <thead><tr><th scope="col">Request</th><th scope="col">Status</th><th scope="col">WWW-Authenticate</th></tr></thead>
          <tbody>{section.observations?.map(row => <tr key={row.request}>
            <th scope="row">{row.request}</th><td>{row.status}</td>
            <td className={row.challenge ? 'present' : 'missing'}>{row.challenge ?? 'Header absent'}</td>
          </tr>)}</tbody>
        </table>
        case 'note': return <TeachingNote key={i} title={block.text!} spans={block.spans}/>
        case 'code': return PolicyWalkthrough && mission?.id === 'decide-access' && block.language === 'java'
          ? <PolicyWalkthrough key={experimentKey} text={block.text!}/>
          : <CodeSample key={i} language={block.language!} text={block.text!} wrap={!request}/>
        case 'passage': return <h3 key={i} className="rd-passage" id={block.text!} tabIndex={-1}><Inline spans={block.spans}/></h3>
        case 'heading': return <h3 key={i}><Inline spans={block.spans}/></h3>
        case 'paragraph': return <p key={i}><Inline spans={block.spans}/></p>
      }
    })}
  </section>
}
