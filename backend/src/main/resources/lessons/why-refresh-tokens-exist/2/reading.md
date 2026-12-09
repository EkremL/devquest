## Measure the access window

~~~mission
measure-independent-session-clocks
~~~

~~~passage
study-refresh-short-access
~~~
### Short-lived access tokens

A short validity window limits when the resource can accept a particular access credential. Its expiry is an exclusive boundary in the instrument. The resource still checks its own profile.

~~~passage
study-refresh-compromise-window
~~~
### Access-token compromise window

The remaining access lifetime bounds acceptance under this local validation model. An independent revocation check can narrow it further. Shortening access lifetime alone leaves renewal protection a separate concern.

## Compare session continuity

~~~mission
compare-refresh-continuity
~~~

~~~passage
study-refresh-login-session
~~~
### Long-lived login sessions

The longer grant is the issuer’s policy for continued renewal. Check both clocks at the same instant. Fresh access can have a new deadline while the absolute renewal deadline stays fixed.

## Route credentials to their boundary

~~~mission
inspect-refresh-credential-purpose
~~~

~~~passage
study-refresh-privilege
~~~
### Refresh-token privilege

Send access evidence to the intended resource and renewal proof to the issuer. The latter can authorize fresh access within approved scope. [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749.html#section-6)

~~~passage
study-refresh-high-value
~~~
### Why refresh tokens are high-value credentials

A reusable renewal privilege can outlive any access credential. Protect it through the appropriate lifecycle, client policy and evidence checks. [OAuth security guidance](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14)

## Review renewal by client type

~~~mission
review-refresh-client-types
~~~

~~~passage
study-refresh-client-types
~~~
### Client-type differences

A browser with a trusted backend, a native app and a confidential service have different custody constraints. The issuer decides whether to grant renewal and how to bind or rotate it. This comparison names the owner of continuity for each workload.

## Choose a session strategy

~~~mission
review-client-renewal-custody
~~~

~~~passage
study-refresh-unnecessary
~~~
### When refresh tokens are unnecessary

Avoid retaining renewal when the workload can sign in again or authenticate directly as the service. A server-managed session can also hide renewal from the browser under a separate delegated design.

### Verify access and renewal boundaries with a fixed clock

The example models an already verified access token, an independent renewal grant, and a five-minute new access lifetime. It creates no credential or HTTP request. The issuer in the fixture decides whether a new access expiry may be issued. No clock skew is allowed.

~~~java
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

class RefreshLifetimeExample {
    static boolean accepted(Clock time, Instant expiry) {
        return time.instant().isBefore(expiry);
    }

    static Optional<Instant> renew(Clock time, Instant renewalExpiry, boolean active) {
        if (!active || !time.instant().isBefore(renewalExpiry)) return Optional.empty();
        return Optional.of(time.instant().plusSeconds(300));
    }

    public static void main(String[] args) {
        var start = Instant.parse("2026-01-01T00:00:00Z");
        var accessExpiry = start.plusSeconds(300);
        var renewalExpiry = start.plusSeconds(1800);
        var justBefore = Clock.fixed(accessExpiry.minusSeconds(1), ZoneOffset.UTC);
        var atExpiry = Clock.fixed(accessExpiry, ZoneOffset.UTC);
        var atCutoff = Clock.fixed(renewalExpiry, ZoneOffset.UTC);
        var renewedExpiry = renew(atExpiry, renewalExpiry, true).orElseThrow();

        if (!accepted(justBefore, accessExpiry) || accepted(atExpiry, accessExpiry)
                || !accepted(atExpiry, renewedExpiry)
                || renew(atExpiry, renewalExpiry, false).isPresent()
                || renew(atCutoff, renewalExpiry, true).isPresent()) {
            throw new AssertionError("Unexpected access or renewal boundary");
        }
    }
}
~~~
