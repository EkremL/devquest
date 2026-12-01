## Measure the access window

~~~mission
measure-refresh-access-window
~~~

~~~passage
study-refresh-short-access
~~~
### Short-lived access tokens

A resource-server credential has a limited acceptance window. The fixture assumes a verified audience, scope and signature and uses a clock with no configured skew. It accepts the credential before its expiry and rejects it at expiry. Real verifiers may have explicit clock tolerances. Session 4.4 covered validation before authorization.

~~~passage
study-refresh-compromise-window
~~~
### Access-token compromise window

With validation fixed, decreasing the access lifetime limits the remaining time a disclosed bearer credential can be accepted. The remaining time depends on when disclosure occurred. Short lifetimes do not prevent disclosure and do not provide immediate revocation on their own. The exercise displays only timestamps and purpose labels.

## Compare session continuity

~~~mission
compare-refresh-continuity
~~~

~~~passage
study-refresh-login-session
~~~
### Long-lived login sessions

The duration of a user's sign-in experience need not equal the duration of an individual API credential. An issuer can keep a separate renewal grant or a trusted application can use a server session. In the OAuth fixture, one short access token expires while the authorized client still has a valid renewal grant. The issuer can deny renewal even when some outstanding access remains valid. This extends Session 4.8.

## Route credentials to their boundary

~~~mission
inspect-refresh-credential-purpose
~~~

~~~passage
study-refresh-privilege
~~~
### Refresh-token privilege

In OAuth 2.0, a refresh token is used by the client with the authorization server to obtain new access tokens under the authorized grant. A resource server expects an appropriate access token instead. A renewal cannot expand the original scope on its own. Access can continue after access expiry only when the client actually receives another valid access credential. [RFC 6749 refresh tokens](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

~~~passage
study-refresh-high-value
~~~
### Why refresh tokens are high-value credentials

A valid, longer-lived renewal grant can lead to multiple access grants over time. Keep refresh credentials out of application logs and resource calls. Authorize refresh for the client and scope explicitly, protect it during storage and transport, and define expiry and revocation rules. Later lessons cover how the issuer implements those controls. [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14)

## Review renewal by client type

~~~mission
review-refresh-client-types
~~~

~~~passage
study-refresh-client-types
~~~
### Client-type differences

A confidential server-side client can maintain credentials in a controlled server environment and authenticate itself to the issuer as configured. Typical native apps and browser-only clients are public clients. Distributing an embedded shared secret does not make them confidential. A browser frontend backed by a confidential server can keep issuer credentials on that server while giving the browser its own session contract. If refresh tokens are issued to public clients, RFC 9700 requires sender-constrained refresh tokens or rotation to detect replay. The lifecycle model below assumes all client and grant checks already succeeded when renewal is eligible. It implements neither technique.

## Choose a session strategy

~~~mission
release-refresh-foundations
~~~

~~~passage
study-refresh-unnecessary
~~~
### When refresh tokens are unnecessary

An application already using a server-side session does not need a separate refresh token merely to maintain its own login. A short client-credentials job can obtain access using its own authorized client credentials. For that OAuth grant type, the authorization server should not ordinarily issue a refresh token. Direct interactive sign-in can also suit a deliberately short workflow. Issue refresh tokens only when the continuity need justifies the added credential and lifecycle. [RFC 6749 client credentials](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.4.3)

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
