## Classify the credentials on each route

~~~mission
compare-request-intent-proof
~~~

~~~passage
study-csrf-model
~~~
### Separate authentication from intent

A signed-in browser can attach credentials without proving the user intended a particular state change. Inspect which engine adds the credential, then check the independent proof before mutating data.

~~~passage
study-csrf-ambient
~~~
### Inventory the credential carrier

Cookie delivery depends on scope, SameSite and browser policy. Other authentication mechanisms may also be attached automatically. Evaluate actual credential delivery for this route.

~~~passage
study-csrf-session
~~~
### Apply the check to session-backed writes

The session cookie identifies the authenticated browser context. A matching cookie alone does not establish that the intended application submitted this write.

~~~passage
study-csrf-cookie-token
~~~
### Inspect renewal endpoints as well as business routes

A JWT carried in an eligible cookie is still ambient. The token’s format does not determine whether the browser attaches it.

~~~passage
study-csrf-bearer
~~~
### Verify an API truly uses only an explicit header

An isolated, cookie-free route that requires an explicitly set bearer header has a different CSRF threat model. Confirm its actual credential rules, including alternate authentication paths.

## Trace the synchronizer check

~~~mission
trace-csrf-token-check
~~~

~~~passage
study-csrf-synchronizer
~~~
### Compare a session-bound value with explicit proof

With a synchronizer, the trusted server stores the expected token. The client returns independent proof. Spring separates the token repository, submitted representation, resolver and validation, so a stale value can fail even after sign-in succeeds.

Spring Security 7.1's Servlet chain enables CSRF protection by default. The default matcher skips GET, HEAD, TRACE and OPTIONS. The default repository is HttpSessionCsrfTokenRepository. The default XOR request handler supports masked representations. Deferred loading and representation handling matter when adapting a browser client. The Java fixture explicitly uses the raw request handler for this offline comparison. It exercises the production library filter through mock Servlet objects. It does not configure a production security chain.

~~~java
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;

class CsrfProofCheck {
    public static void main(String[] args) throws Exception {
        var repository = new HttpSessionCsrfTokenRepository();
        var owner = new MockHttpSession();
        var seed = new MockHttpServletRequest();
        seed.setSession(owner);
        var token = repository.generateToken(seed);
        repository.saveToken(token, seed, new MockHttpServletResponse());

        var filter = new CsrfFilter(repository);
        filter.setRequestHandler(new CsrfTokenRequestAttributeHandler());
        require(runs(filter, owner, "POST", token.getHeaderName(), token.getToken()));
        require(!runs(filter, owner, "POST", token.getHeaderName(), null));
        require(!runs(filter, owner, "POST", token.getHeaderName(), "different-fixture-proof"));
        require(!runs(filter, new MockHttpSession(), "POST", token.getHeaderName(), token.getToken()));
        require(runs(filter, owner, "GET", token.getHeaderName(), null));
    }

    private static boolean runs(CsrfFilter filter, MockHttpSession session, String method,
                                String header, String value) throws Exception {
        var request = new MockHttpServletRequest(method, "/account/settings");
        request.setSession(session);
        if (value != null) {
            request.addHeader(header, value);
        }
        var response = new MockHttpServletResponse();
        var dispatched = new AtomicBoolean();
        filter.doFilter(request, response, (req, res) -> dispatched.set(true));
        require(response.getStatus() == (dispatched.get() ? 200 : 403));
        return dispatched.get();
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("CSRF fixture failed");
        }
    }
}
~~~

[Spring Security Servlet CSRF components](https://docs.spring.io/spring-security/reference/7.1/servlet/exploits/csrf.html).

## Compare origin and site boundaries

~~~mission
compare-cookie-site-policy
~~~

~~~passage
study-csrf-samesite
~~~
### Use SameSite as an additional boundary

SameSite is based on site rather than origin. Two HTTPS sibling subdomains can be same-site. Use explicit cookie attributes and keep the intended server-side protection for state changes.

## Compare locations and trust at validation time

~~~mission
inspect-csrf-token-repositories
~~~

~~~passage
study-csrf-double-submit
~~~
### Distinguish the two proof sources

A cookie-backed token repository changes expected-token custody. A signed, session-bound double-submit design verifies the separately submitted value and trusted binding. Verify your framework’s repository and request handler together.

## Review a mixed authentication deployment

~~~mission
verify-browser-intent-regression
~~~

~~~passage
study-csrf-disable
~~~
### Diagnose before changing the security boundary

Inventory the accepted credentials for every relevant route. Global disabling can remove a needed check even when another route is legitimately bearer-only.

~~~passage
study-csrf-policy
~~~
### Release gates for each route

Exercise an authorized protected write, a missing or outdated proof, and a separately scoped bearer-only route. Verify the refused case leaves protected state unchanged.
