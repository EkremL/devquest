## Locate the logout boundary

~~~mission
disassemble-logout-state
~~~

~~~passage
study-logout-session
~~~
### Logout in a session-based system

A configured Spring Security logout invalidates server session state and clears the stored context. Clearing a browser reference is another operation. Exercise the two separately, then verify the actual application’s logout handlers and cookie policy. [Spring Security logout](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/logout.html)

~~~passage
study-logout-stateless
~~~
### Logout in a stateless access-token system

Client sign-out can remove its local reference. The issuer and resource still make their own decisions. A redirect does not withdraw an issuer grant or change another resource’s checks.

## Measure what remains after logout

~~~mission
measure-logout-access-window
~~~

~~~passage
study-logout-refresh
~~~
### Revoking refresh sessions

Withdraw renewal at the issuer to prevent new access under that grant. The retained, locally verified access fixture still follows its own lifetime.

~~~passage
study-logout-lifetime
~~~
### Existing access-token lifetime

Compare an issuer withdrawal with the exact access deadline. A self-contained credential can be accepted while valid unless the resource has another required current check.

## Inspect current access revocation

~~~mission
compare-live-access-refusal
~~~

~~~passage
study-logout-denylist
~~~
### Access-token deny lists

A resource can consult an authoritative access refusal list in addition to local checks. A locally accepted credential can then be refused within its signed lifetime.

~~~passage
study-logout-tradeoffs
~~~
### Trade-offs of deny lists

A dynamic refusal depends on evidence freshness, availability and the route’s outage policy. The sensitive fixture withholds the operation when its required source is unavailable.

## Choose the logout scope

~~~mission
apply-logout-device-scope
~~~

~~~passage
study-logout-one-device
~~~
### Logout from one device

Withdraw the owner-scoped grant selected for this device. Other grants remain active unless policy explicitly chooses a wider scope.

~~~passage
study-logout-all-devices
~~~
### Logout from all devices

Enumerate and withdraw all applicable renewal grants for the account. Verify remaining access and independent scope at the resource.

## Review account events and recovery

~~~mission
release-logout-policy
~~~

~~~passage
study-logout-disable
~~~
### Account disablement

Account disablement can prevent new login or renewal where current eligibility is checked. Existing local access remains governed by credential expiry and resource policy.

~~~passage
study-logout-password
~~~
### Password-change effects

Define whether a password update invalidates sessions or grants and how that decision is propagated. Verify the identities and already-issued access covered by the declared contract.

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
