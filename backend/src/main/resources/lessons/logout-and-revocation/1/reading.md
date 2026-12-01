## Locate the logout boundary

~~~mission
inspect-logout-boundaries
~~~

~~~passage
study-logout-session
~~~
### Logout in a session-based system

For an HTTP session-backed application, invalidate the server session and clear its security context. Clearing a browser cookie alone does not destroy the server session. In Spring Security Servlet’s configured logout flow, the default SecurityContextLogoutHandler invalidates the session and clears local security context state. CSRF and cookie clearing are configuration concerns. [Spring Security logout handling](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/logout.html)

~~~passage
study-logout-stateless
~~~
### Logout in a stateless access-token system

A token client's sign-out clears its local session materials. Issuer-side refresh withdrawal is a separate mutation. Local resource-side JWT validation may still accept an already issued, independently valid access credential until expiry. These are three different boundaries. Do not present Servlet logout as a default revocation flow for a custom issuer.

## Measure what remains after logout

~~~mission
measure-logout-access-window
~~~

~~~passage
study-logout-refresh
~~~
### Revoking refresh sessions

The issuer can withdraw the selected session or the relevant grant family. Later refresh attempts must respect that state. OAuth token revocation is an authorization-server mechanism with policy-dependent related-token invalidation. Keep endpoint success and the eventual resource-server enforcement contract distinct. [RFC 7009 token revocation](https://www.rfc-editor.org/rfc/rfc7009.html)

~~~passage
study-logout-lifetime
~~~
### Existing access-token lifetime

An access credential already issued follows the verifier's own validity rule. The exercise uses local validation and no clock skew. It accepts a valid access credential before the exclusive cutoff and rejects it at expiry, even if the issuer withdrew renewal earlier. A browser clearing its copy does not interrupt independently evaluated resource-side validity.

## Inspect current access revocation

~~~mission
compare-logout-denylist
~~~

~~~passage
study-logout-denylist
~~~
### Access-token deny lists

A resource server can check current revocation in addition to signature and claims. Define a unique, issuer-scoped token identity such as a trusted issuer and token ID pair. Retain the revocation entry for the remaining acceptance window, including configured clock tolerance. Only verified token data should identify the revocation lookup. This is a custom policy and isn't an automatic JWT Resource Server behavior.

~~~passage
study-logout-tradeoffs
~~~
### Trade-offs of deny lists

A shared lookup adds latency and dependency health requirements. A cached decision may become stale, so define an enforcement deadline and propagation behavior. For the exercise's sensitive API, an unknown revocation answer fails closed as a temporary unavailability outcome. A different policy may trade security for availability, but document that choice and test the consequences.

## Choose the logout scope

~~~mission
apply-logout-device-scope
~~~

~~~passage
study-logout-one-device
~~~
### Logout from one device

Verify the stable issuer session association and revoke the current device's renewal grant. Another independently signed-in device keeps its own renewal eligibility. A device name alone is not authority. Existing access remains subject to the resource policy.

~~~passage
study-logout-all-devices
~~~
### Logout from all devices

Revoke all refresh grants that belong to the authenticated account when the product promises account-wide logout. Apply separate server-session and resource-side controls as required by that promise. Do not target unrelated accounts. Use tests with multiple independent grants to verify the difference.

## Review account events and recovery

~~~mission
release-logout-policy
~~~

~~~passage
study-logout-disable
~~~
### Account disablement

A disabled account should not receive new authentication or renewal under this example policy. Apply current account state at the relevant decision points. Independently validated access already issued can survive until expiry unless the protected resource also observes the account disablement or applicable revocation state.

~~~passage
study-logout-password
~~~
### Password-change effects

State the password-change contract. The fictional product revokes all issuer renewal grants after a password change and requires fresh login. A changed password alone does not automatically alter existing tokens or sessions across every service. Coordinate credential and session invalidations with resource-side enforcement requirements. The incident review tests the controls independently. [OAuth security best practice](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14.2)

### Check Spring session logout and a separate access policy offline

This Java example uses the Spring Security 7.1.0 logout handler with Spring mock servlet objects. The local access-time function is an independent fixture. No HTTP server, token parser, or real credential is involved.

~~~java
import java.time.Instant;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;

class LogoutBoundaryExample {
    static boolean accessAllowed(Instant now, Instant expiry, boolean denied) {
        return now.isBefore(expiry) && !denied;
    }

    public static void main(String[] args) {
        var request = new MockHttpServletRequest();
        request.getSession();
        var expiry = Instant.parse("2026-01-01T12:05:00Z");
        var justBefore = expiry.minusSeconds(1);
        try {
            new SecurityContextLogoutHandler().logout(request, new MockHttpServletResponse(), null);
            if (request.getSession(false) != null
                    || !accessAllowed(justBefore, expiry, false)
                    || accessAllowed(justBefore, expiry, true)
                    || accessAllowed(expiry, expiry, false)) {
                throw new AssertionError("Unexpected logout or access policy");
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
~~~
