## Trace two requests

~~~mission
trace-request-scope-timeline
~~~

~~~passage
study-stateless-policy
~~~
### `SessionCreationPolicy`

STATELESS prevents Spring Security from creating or using an HttpSession to obtain the security context. Other application components can still use sessions. Compare fixtures with explicit session context loading. [Session management](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/session-management.html)

~~~passage
study-stateless-request-auth
~~~
### Stateless request authentication

Trace two protected requests. Under the bearer fixture, the second needs its own accepted evidence. The first request’s success cannot fill the second request’s security context.

~~~passage
study-stateless-context
~~~
### Security context per request

The chain binds the context for request work and clears the holder at exit. A session-backed repository can store or reload a context separately. Follow the two boundaries in the trace. [Servlet authentication architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/architecture.html)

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

The API still reads authoritative account, ownership and business records. Choose which store owns each bit of data. None of these reads implies an HTTP-session-backed security context.

## Observe logout and refresh state

~~~mission
compare-stateless-logout
~~~

~~~passage
study-stateless-refresh
~~~
### Why refresh-token storage introduces state

An issuer can store renewal grants, expiration, rotation and revocation records. A recipient API can still verify access independently per request. Inspect the two lifetimes.

~~~passage
study-stateless-logout
~~~
### Logout limitations for pure self-contained tokens

Local sign-out removes the client copy. Cancelling issuer renewal blocks new access from that grant. A retained credential remains usable while a purely local resource decision still accepts it.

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

An online denylist or eligibility lookup can deny earlier. A local access decision avoids that dependency. The design must specify behavior on outage, expiration and withdrawal of authorization.

## Investigate stale user state

~~~mission
compare-continuity-clocks
~~~

~~~passage
study-stateless-cache
~~~
### Caching and user-state trade-offs

The fixture cache stays usable until t=4. At that boundary the next check must fetch fresh evidence. During a lookup outage the operation is withheld. The independent access expires at t=8. Compare the paths across the two boundaries.
