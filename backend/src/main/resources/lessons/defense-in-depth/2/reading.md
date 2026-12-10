## Trace enforcement across the report write

~~~mission
inspect-independent-enforcement-path
~~~

~~~passage
study-network-boundary
~~~
### Limit which callers can reach the origin

Network controls constrain which clients or services can reach a boundary. They can reduce exposure, but do not prove a caller is entitled to modify a particular resource.

~~~passage
study-gateway-boundary
~~~
### Bound work at ingress

Use the gateway for the checks it actually owns, like trusted route and identity boundaries. An admitted request may still fail application authorization.

~~~passage
study-domain-authorization
~~~
### Authorize the action and resource in the service

Authorize using the verified caller and current report policy at the service that owns the operation. Stale reused evidence can defeat nominally separate checks.

~~~passage
study-database-invariants
~~~
### Enforce durable facts where records are committed

Database constraints enforce properties such as uniqueness within their scope. They remain valuable when independent application checks succeed, and they do not replace domain authorization.

## Compare independent and shared decision inputs

~~~mission
compare-control-independence
~~~

~~~passage
study-independent-layers
~~~
### Ask what happens when the shared input is wrong

Controls at two stages can share a dependency and fail together. Seek different authoritative evidence or a different invariant when broader coverage is required.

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

Observe expected and refused outcomes with documented provenance and scope. Treat signals as information for investigation, not as proof of root cause or prevention.

~~~passage
study-incident-handling
~~~
### Contain, investigate, recover, and learn

Define owners, preserve evidence, contain the affected scope and verify recovery. Differentiate remediation of the immediate boundary from correcting the underlying control.

## Review dependencies using deployment evidence

~~~mission
prioritize-dependency-review
~~~

~~~passage
study-dependency-updates
~~~
### Update, verify, and confirm deployment

Verify the deployed artifact and dependency graph, then exercise the actual changed behavior. An updated lockfile alone does not prove a running version changed.

~~~passage
study-vulnerability-triage
~~~
### Separate a finding from a risk decision

Confirm package, affected versions, usage and exposure before prioritizing remediation. Track a scoped decision and evidence for the latest deployed state.

## Connect each release assertion to evidence

~~~mission
verify-independent-release-evidence
~~~

~~~passage
study-deny-default
~~~
### Make newly added paths safe by default

Unclassified resource paths fail closed. Independently verify that a legitimate configured path still works and that held or refused cases do not mutate data.

~~~passage
study-security-checklist
~~~
### Turn a review checklist into a test plan

Tie each release assertion to a testable outcome and deciding component. Require the normal path, boundary refusals and evidence that validates the deployment’s actual assumptions.
