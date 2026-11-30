## Trace two requests

~~~mission
trace-stateless-requests
~~~

~~~passage
study-stateless-policy
~~~
### `SessionCreationPolicy`

With STATELESS, Spring Security does not use an HttpSession to obtain the SecurityContext and does not create one for that purpose. Other application code can still use sessions. NEVER differs because it can use an existing session when the security configuration allows it. Verify the selected chain and repositories in the actual application.

~~~passage
study-stateless-request-auth
~~~
### Stateless request authentication

The next protected request must independently provide accepted evidence when no session restores identity. Issuer trust and claim validation still apply. Stateless security-context handling does not describe the entire application architecture.

~~~passage
study-stateless-context
~~~
### Security context per request

A verified caller can be visible during the current request even though a session never restores the result. The chain owns request-scoped setup and cleanup. An unrelated next request must not inherit the previous Authentication from a reused thread. [Spring session management](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/session-management.html)

### Configure a stateless Servlet security chain

This excerpt assumes the resource uses an approved JWT decoder and supplies its route authorization separately.

~~~java
http.sessionManagement(session -> session
    .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
    .oauth2ResourceServer(resource -> resource.jwt(Customizer.withDefaults()));
~~~

## Separate session and application storage

~~~mission
inspect-stateless-storage
~~~

~~~passage
study-stateless-database
~~~
### Why a database can still be used

A database can hold domain records, current user status, grant versions or revocation state. Looking up a verified account or authorizing a stored resource can be necessary for each call. None of those checks requires session-backed security-context persistence. Decide availability and freshness requirements separately.

## Observe logout and refresh state

~~~mission
compare-stateless-logout
~~~

~~~passage
study-stateless-refresh
~~~
### Why refresh-token storage introduces state

Refresh-token rotation, replay detection and grant revocation typically require durable issuer information about active and retired credentials. A stateless resource server can consume short-lived access tokens while the issuer keeps refresh state. Keep refresh credential storage and resource request authentication in their respective boundaries. [OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html)

~~~passage
study-stateless-logout
~~~
### Logout limitations for pure self-contained tokens

Client-side logout can remove its local token copy, and the issuer can revoke refresh. A still-valid access token checked only from trusted keys and claims does not learn about logout. Access already issued can remain usable until its acceptance window ends unless the verifier checks a revocation signal.

### Test the independent lifetimes with a fixed clock

The example models an already validated access credential and an issuer-owned refresh flag. It performs no token or network operations.

~~~java
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

class StatelessLogoutExample {
    static boolean accessStillValid(Clock clock, Instant expiresAt) {
        return clock.instant().isBefore(expiresAt);
    }

    public static void main(String[] args) {
        var now = Instant.parse("2026-01-01T00:00:00Z");
        var expiresAt = now.plusSeconds(60);
        record IssuerGrant(boolean refreshAllowed) {}
        var revoked = new IssuerGrant(false);
        if (revoked.refreshAllowed()
                || !accessStillValid(Clock.fixed(now, ZoneOffset.UTC), expiresAt)
                || accessStillValid(Clock.fixed(expiresAt, ZoneOffset.UTC), expiresAt)) {
            throw new AssertionError("Incorrect token lifetime model");
        }
    }
}
~~~

## Choose a revocation boundary

~~~mission
choose-stateless-revocation
~~~

~~~passage
study-stateless-revocation
~~~
### Revocation trade-offs

Short access lifetimes bound staleness without a per-request network dependency. A denylist or introspection check can enforce earlier revocation when reachable, at operational and latency cost. Specify whether dependency failure blocks access. Fail-open behavior weakens an immediate-revocation promise. Document cache propagation and key retirement separately.

## Investigate stale user state

~~~mission
test-stateless-freshness
~~~

~~~passage
study-stateless-cache
~~~
### Caching and user-state trade-offs

Caching user status or revocation responses lowers lookup cost while delaying changes until invalidation or expiry. State the source of truth and the maximum allowed staleness. Test rare failures such as stale replicas, unavailable dependencies and late invalidation. A stateless security session does not guarantee fresh role or account state.
