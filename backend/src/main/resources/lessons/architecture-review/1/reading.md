## Audit protected boundaries

~~~mission
audit-release-boundaries
~~~

~~~passage
study-review-trust
~~~
### Map ingress, evidence and state boundaries

Identify untrusted input, acquired credential, trusted verifier, authenticated subject, resource decision and protected record store. Write an assumption for each dependency and distinguish client, service and provider. A credential crossing a boundary does not grant permission by itself.

~~~passage
study-review-authentication
~~~
### Review the deployed credential mechanism

Confirm acceptable algorithm, trusted issuer and recipient, validity and purpose at the actual verifier. A mocked principal can test policy but bypasses verification. Check the deployed Spring Security chain or verified fixture appropriate to the requirement. [Spring Security JWT Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~passage
study-review-authorization
~~~
### Prove independent authorization

Test an approved owner and an equally authenticated non-owner with the same route permission. Verify the protected effect only in the positive case. Check route order and fallback independently when multiple matchers or chains exist. [Spring request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

## Evaluate token lifetime and custody

~~~mission
evaluate-release-token-lifecycle
~~~

~~~passage
study-review-lifetime
~~~
### Derive the access lifetime from the withdrawal requirement

The candidate allows at most five minutes of existing access-token validity after withdrawal under its zero-tolerance fixture. With local JWT verification and no online revocation, a token issued immediately before the event can remain eligible for its full lifetime plus tolerated clock skew. Resource policies may separately deny the request earlier. Choose the lifetime from the requirement and actual validator behavior rather than a universal value.

~~~passage
study-review-refresh
~~~
### Review refresh independently from access

Renewal should bind a credential to the intended client and respect expiry and revocation. Review rotation, atomic state transitions, concurrency, re-use response and audit evidence. Revoking renewal does not automatically cut already-issued offline access. [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700.html)

~~~passage
study-review-secrets
~~~
### Assign key custody and withdrawal ownership

Confirm signing material stays in approved storage with controlled access. Check controlled provisioning, staged rotation and emergency withdrawal separately. Evidence includes who can use material, which verifiers need updates, and how usage and retirement are verified. [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

## Review resilience and privacy

~~~mission
review-resilience-evidence
~~~

~~~passage
study-review-logs
~~~
### Minimize operational evidence

Keep correlation, decision category and bounded context. Do not capture bearer tokens, signing material or excessive personal fields. Limit retention and access. Separate prevention at the verification boundary from detection, remediation and incident recovery. [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

~~~passage
study-review-failure
~~~
### Test failure with explicit dependency assumptions

An offline discovery or verification source affects consumers differently based on required lookups and usable material. When the owner store is unavailable, this application withholds access rather than substituting route permission. Distinguish an observed outage rehearsal from a predicted behavior and keep status handling under the declared contract.

## Verify security test evidence

~~~mission
verify-release-test-evidence
~~~

~~~passage
study-review-tests
~~~
### Verify the actual requirement behind every test

Create evidence for the actual verifier, wrong recipient and expiry, authenticated non-owner and no effect, concurrent renewal, unavailable dependencies and sanitized diagnostics. A mocked principal and a passing owner test prove only a portion of the release contract. Record infrastructure cases that still need isolated execution.

## Decide the release

~~~mission
decide-architecture-release
~~~

~~~passage
study-review-dependencies
~~~
### Review resolved dependency evidence and the decision gate

Record direct and transitive versions, approved advisory sources, applicability, owner and recheck date. Age alone does not prove a vulnerability. Mandatory controls require verified evidence. An optional capability can be deferred only when excluded from deployment and tracked. The Java 25 fixture runs the candidate policy with a fixed clock and checks blockers, conditional release, review expiry and token lifetime tolerance. It does not scan dependencies or certify a release. [NIST Secure Software Development Framework](https://pages.nist.gov/800-218/)

~~~java
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;

class ReleasePolicyEvidence {
    enum Gate { ACCESS, LIFECYCLE, DIAGNOSTICS, REGRESSION }
    enum Decision { BLOCKED, READY, CONDITIONAL }

    record Limit(boolean disabled, String owner, Instant reviewBy) {}

    static Decision decide(Set<Gate> verified, boolean optional, Limit limit, Instant now) {
        if (!verified.containsAll(EnumSet.allOf(Gate.class))) return Decision.BLOCKED;
        if (!optional) return Decision.READY;
        return limit != null && limit.disabled() && !limit.owner().isBlank()
                && now.isBefore(limit.reviewBy()) ? Decision.CONDITIONAL : Decision.BLOCKED;
    }

    static boolean meetsLocalExpiryBudget(Duration lifetime, Duration tolerance, Duration budget) {
        return lifetime.plus(tolerance).compareTo(budget) <= 0;
    }

    static void assertDecision(Decision actual, Decision expected) {
        if (actual != expected) throw new AssertionError(actual + " expected " + expected);
    }

    public static void main(String[] args) {
        var now = Instant.parse("2031-01-01T00:00:00Z");
        var all = EnumSet.allOf(Gate.class);
        var valid = new Limit(true, "release-owner-fixture", now.plusSeconds(60));
        assertDecision(decide(all, false, null, now), Decision.READY);
        assertDecision(decide(all, true, valid, now), Decision.CONDITIONAL);
        assertDecision(decide(all, true, valid, valid.reviewBy()), Decision.BLOCKED);
        assertDecision(decide(all, true, new Limit(false, "owner-fixture", now.plusSeconds(60)), now),
                Decision.BLOCKED);
        var incomplete = EnumSet.copyOf(all);
        incomplete.remove(Gate.ACCESS);
        assertDecision(decide(incomplete, true, valid, now), Decision.BLOCKED);
        if (!meetsLocalExpiryBudget(Duration.ofMinutes(5), Duration.ZERO, Duration.ofMinutes(5))
                || meetsLocalExpiryBudget(Duration.ofMinutes(5), Duration.ofSeconds(30), Duration.ofMinutes(5))) {
            throw new AssertionError("Unexpected lifetime budget result");
        }
    }
}
~~~
