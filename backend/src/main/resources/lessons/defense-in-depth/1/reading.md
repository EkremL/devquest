## Trace enforcement across the report write

~~~mission
trace-independent-layer-paths
~~~

~~~passage
study-network-boundary
~~~
### Limit which callers can reach the origin

Restrict the origin to the intended gateway and approved workload paths. Separate public connectivity from private service and administration paths, and verify ingress, egress, and transport security at each trust boundary. These restrictions reduce exposure. A caller on an approved network still needs authorization.

~~~passage
study-gateway-boundary
~~~
### Bound work at ingress

The gateway owns routing, size and rate limits, TLS termination where configured, and trusted forwarding metadata. The service should accept forwarding information only under the edge trust contract from 7.4. A request that passes admission has permission to reach the next check. The application still owns decisions about a particular report.

~~~passage
study-domain-authorization
~~~
### Authorize the action and resource in the service

Use verified identity, authority, and current resource scope. For a report write, check both the permission and the authoritative workspace ownership. Apply the rule to each path that writes. Structure application checks before side effects and avoid assuming that a gateway’s broad route authorization establishes domain ownership. [Spring Security Servlet authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html).

~~~passage
study-database-invariants
~~~
### Enforce durable facts where records are committed

A database can apply constraints such as NOT NULL, foreign keys and uniqueness across all relevant writers. A uniqueness constraint over workspace and revision rejects duplicates even when competing requests each pass application validation. Define nullability and equality semantics deliberately. A database constraint protects the fact it expresses. Ordinary uniqueness does not authorize a caller. [PostgreSQL 18 constraints](https://www.postgresql.org/docs/18/ddl-constraints.html).

## Compare independent and shared decision inputs

~~~mission
compare-control-independence
~~~

~~~passage
study-independent-layers
~~~
### Ask what happens when the shared input is wrong

Two guards using the same stale ownership record can both make the same incorrect decision. Preserve independent controls that have different responsibilities or independently trustworthy evidence. For sensitive operations verify the current authoritative ownership where policy requires it. Confirm failure behavior for unavailable state as in 7.7. Monitoring provides additional evidence and does not itself reject a write in this model.

The offline Java example uses Spring Security 7.1.0's AuthorityAuthorizationManager for the authority check and a separate verified workspace comparison. The synchronized collection represents the distinct uniqueness invariant inside one process. It is not a substitute for a production database constraint or a Servlet security chain.

~~~java
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.core.Authentication;

class LayeredReportPolicy {
    record Revision(String workspace, int number) {}
    enum Outcome { DENIED, DUPLICATE, CREATED }

    private final AuthorityAuthorizationManager<Revision> authority =
            AuthorityAuthorizationManager.hasAuthority("report:write");
    private final Set<Revision> committed = new HashSet<>();

    synchronized Outcome create(Authentication actor, String trustedWorkspace, Revision revision) {
        if (!authority.authorize(() -> actor, revision).isGranted()
                || !revision.workspace().equals(trustedWorkspace)) {
            return Outcome.DENIED;
        }
        return committed.add(revision) ? Outcome.CREATED : Outcome.DUPLICATE;
    }

    public static void main(String[] args) {
        var policy = new LayeredReportPolicy();
        var writer = UsernamePasswordAuthenticationToken.authenticated(
                "writer-fixture", null, List.of(new SimpleGrantedAuthority("report:write")));
        var viewer = UsernamePasswordAuthenticationToken.authenticated(
                "viewer-fixture", null, List.of(new SimpleGrantedAuthority("report:read")));
        var north = new Revision("North", 4);
        require(policy.create(viewer, "North", north) == Outcome.DENIED);
        require(policy.create(writer, "South", north) == Outcome.DENIED);
        require(policy.create(writer, "North", north) == Outcome.CREATED);
        require(policy.create(writer, "North", north) == Outcome.DUPLICATE);
        require(policy.create(writer, "South", new Revision("South", 4)) == Outcome.CREATED);
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Layered report policy failed");
        }
    }
}
~~~

## Use monitoring to drive proportionate action

~~~mission
route-security-operations
~~~

~~~passage
study-monitoring-signals
~~~
### Measure prevention and outcomes independently

Collect attributable, redacted observations about gateway decisions, service denials, dependencies and committed operations. Monitor the monitoring path itself. A missing collector interval is uncertainty. Compare protected audit outcomes, latency and denial rates instead of treating a single metric as proof of security.

~~~passage
study-incident-handling
~~~
### Contain, investigate, recover, and learn

Use the application’s incident process to establish scope, preserve necessary evidence, identify accountable owners and contain ongoing risk. Restore trusted operation with relevant verification. Record decisions and follow up on corrective work. Containment, remediation and recovery can overlap. Monitoring alerts inform the process, while reliable authorization still needs enforcement. See NIST SP 800-61 Rev. 3 for incident response recommendations.

## Review dependencies using deployment evidence

~~~mission
prioritize-dependency-review
~~~

~~~passage
study-dependency-updates
~~~
### Update, verify, and confirm deployment

Inventory exact direct and transitive versions in the built artifact. Confirm a supported fix, plan rollout and rollback, execute relevant tests, and verify the running version. A change to a build manifest alone does not establish remediation. Keep tooling and dependency sources trusted, including development-only build tools.

~~~passage
study-vulnerability-triage
~~~
### Separate a finding from a risk decision

An automated advisory match is a signal. Review affected component and version, configuration, reachability in the deployed application or build, impact, available fixes and production exposure. Assign ownership and a deadline. Document temporary mitigations and revisit assumptions. Scanners have incomplete coverage and do not verify product-specific authorization or operations.

## Connect each release assertion to evidence

~~~mission
verify-layered-release
~~~

~~~passage
study-deny-default
~~~
### Make newly added paths safe by default

Require an explicit decision before granting access or forwarding to a new destination. In a Servlet security chain, configure the intended matchers and a deliberate fallback such as denyAll for requests outside the declared policy. Verify applicable chain selection. A default policy also covers dependency failure, cookie scope and sensitive response caching. Treat a required decision that is unavailable as a failure under the documented contract.

~~~passage
study-security-checklist
~~~
### Turn a review checklist into a test plan

Identify asset, action, trust boundary, enforcing owner, expected failure and observable evidence. Review CORS and CSRF, credential transport, TLS and headers, secret custody, admission, validation, data access and audit separately where applicable. For every control choose a permitted case and a case that must stop. Include effects such as denied writes, rejected duplicate revisions and observable audit outcomes. After this review, Session 8.1 turns those claims into evidence gathered at the appropriate test layer.
