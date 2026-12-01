## Classify the credentials on each route

~~~mission
inventory-ambient-credentials
~~~

~~~passage
study-csrf-model
~~~
### Separate authentication from intent

CSRF describes an unwanted state-changing action attributed to an authenticated browser user. A valid cookie can identify a session even when the user never intended the operation. Earlier lessons established the session and token lifecycles. This lesson adds a second question for browser writes: what evidence shows the request came through an intended application flow? CORS from 7.1 governs response exposure and some request dispatch. A server-side intent check protects the operation independently.

~~~passage
study-csrf-ambient
~~~
### Inventory the credential carrier

A browser selects eligible cookies based on request and cookie policy. Other browser-managed credentials can also be ambient, such as cached HTTP authentication. Inspect effective authentication on each route and every fallback. Credentials intentionally supplied by the client itself have a different delivery boundary.

~~~passage
study-csrf-session
~~~
### Apply the check to session-backed writes

A session cookie normally identifies a server-side authentication session. Its successful lookup proves that the request carried a valid session reference. An independent CSRF proof protects state changes. Keep state changes out of safe methods such as GET. An HttpOnly cookie can still be attached to a request by the browser.

~~~passage
study-csrf-cookie-token
~~~
### Inspect renewal endpoints as well as business routes

Changing the value of a cookie from a session ID to a signed access or refresh token leaves the browser transport unchanged. If the API accepts that cookie, treat protected writes and cookie-backed renewal as ambient-authenticated operations. A stateless service can still need CSRF protection.

~~~passage
study-csrf-bearer
~~~
### Verify an API truly uses only an explicit header

If a route authenticates exclusively from an explicitly supplied Authorization bearer header and accepts no ambient credential, the usual ambient-credential CSRF concern does not apply to that route. Verify cookie and HTTP authentication fallbacks before making that decision. Protect the token from disclosure and rely on the normal server-side authorization checks.

## Trace the synchronizer check

~~~mission
trace-csrf-token-check
~~~

~~~passage
study-csrf-synchronizer
~~~
### Compare a session-bound value with explicit proof

A synchronizer repository holds a value associated with the session. The intended client receives a representation through an authorized application flow and submits it explicitly in a configured header or form field. The filter loads the expected value, resolves the submitted form, and denies malformed, missing or mismatched proof. Never put proof values in URLs or logs. Handle a stale proof by restoring the intended token flow, then retry according to application semantics.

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

Site comparisons consider scheme and registrable domain, whereas origins also distinguish hosts and ports. HTTPS subdomains can be cross-origin and same-site. Strict restricts cross-site delivery. Explicit Lax generally permits cross-site top-level safe navigations and withholds cookies for the cross-site POSTs modeled here. None permits cross-site eligibility and requires Secure in modern browser cookie policy. Browser storage policy and the other cookie attributes can still limit delivery. Avoid relying on incidental browser defaults. SameSite can reduce exposure while a proof check protects eligible cookie requests.

## Compare locations and trust at validation time

~~~mission
inspect-csrf-token-repositories
~~~

~~~passage
study-csrf-double-submit
~~~
### Distinguish the two proof sources

A synchronizer keeps the expected proof in server session state. A double-submit design supplies a separate CSRF cookie and a matching explicit request value, so the server can validate without storing an expected proof per request. Prefer an authenticated, session-bound double-submit design with safe cookie scope. Bare equality between client-side values does not establish that the application issued them. Spring’s CookieCsrfTokenRepository provides cookie-based storage and explicit request resolution through the configured handler. Its use alone does not implement the signed policy illustrated in the inspector. Review token exposure carefully. A CSRF value made accessible to script for a required protocol is separate from the HttpOnly authentication credential. [OWASP CSRF prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## Review a mixed authentication deployment

~~~mission
verify-csrf-route-policy
~~~

~~~passage
study-csrf-disable
~~~
### Diagnose before changing the security boundary

A legitimate 403 can indicate stale or missing proof. Inspect the effective filter chain, the expected repository, the request carrier and the handler representation. Verify token refresh after authentication or logout where your client architecture requires it. A blanket disable applies to matching routes and can remove protections for browser forms, API writes or renewal. Retain protection while correcting the integration.

~~~passage
study-csrf-policy
~~~
### Release gates for each route

Document which routes can change state, which credentials each accepts, and whether a browser supplies them automatically. Include login, logout, and refresh where relevant. Keep CSRF proof validation on ambient-authenticated state changes. A narrowly scoped bearer-only chain can use a different policy after confirming there is no ambient fallback. Test authentication and authorization independently of proof handling. In fixture-based Spring tests, check that missing and incorrect proof fail and valid proof reaches subsequent checks. Continue to the independent Assessment after the route review.
