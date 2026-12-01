## Inspect who places a credential on the wire

~~~mission
inspect-credential-delivery
~~~

~~~passage
study-transport-header
~~~
### Explicit bearer delivery

An API client sets Authorization with the Bearer scheme on a request to its intended resource server. Storage is a separate choice. The header carries a value the server must validate, including expiry and intended audience where applicable. Limit the destinations your client can authorize, use HTTPS, and redact headers from logs. Keep bearer values out of URLs. Spring Security's default bearer resolver reads the Authorization header. Alternative query and form-body transport are disabled by default. [RFC 6750, section 2](https://www.rfc-editor.org/rfc/rfc6750.html#section-2). [Spring Security Servlet bearer token resolution](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/bearer-tokens.html).

~~~passage
study-transport-http-only
~~~
### Browser-managed cookie delivery

Set-Cookie is a response instruction. The browser chooses whether to send an eligible cookie on a later request. HttpOnly prevents script from reading that value through browser cookie APIs. Secure restricts transport to secure contexts under browser policy. Domain, Path and SameSite influence eligibility. A host-only cookie is scoped to the setting host. A cookie can hold an opaque session reference or a credential, so document which boundary owns the underlying token. The earlier CSRF lesson explains why reads and writes must have independent controls. [RFC 6265, HttpOnly](https://www.rfc-editor.org/rfc/rfc6265.html#section-4.1.2.6).

## Measure the lifetime of browser storage

~~~mission
compare-browser-storage-lifecycle
~~~

~~~passage
study-transport-local
~~~
### Origin-wide storage outlives a document

localStorage is accessible to script in the origin and typically survives a page reload and browser restarts. Same-origin tabs can access the same storage area under the modeled conditions. Browser storage policy or user clearing can change availability. It is not a credential vault. Avoid storing reusable secrets there. If the application keeps only a short-lived value in memory, reload behavior and reauthentication need an explicit design.

~~~passage
study-transport-session
~~~
### Tab scope shortens lifetime without restricting origin script

sessionStorage is scoped to the origin and top-level browsing context. It typically survives reloads in that context, while an independent tab has its own area. An opener can initially provide a copy in some window-opening flows. Here the tab has no opener. Closing a tab normally ends its session, subject to browser restoration behavior. Shorter availability does not prevent scripts running in the allowed origin from reading the value. Web Storage never attaches these values to HTTP automatically.

## Separate credential disclosure from session use

~~~mission
audit-script-visibility
~~~

~~~passage
study-transport-script
~~~
### Plan for script exposure

Cross-site scripting means unintended script runs with the application’s privileges. It can read same-origin Web Storage and can interact with application functions. A disclosed bearer credential may remain usable within its validity and scope until expiry or effective revocation. Keeping OAuth tokens server-side removes direct browser-script access to those token values. An active browser session can still authorize actions from its own origin, so maintain safe rendering, dependency controls, and authorization at the application boundary.

~~~passage
study-transport-csrf
~~~
### Protect automatic requests and explicit credential flows differently

A cookie-backed write or renewal route needs request-intent protection, as in 7.2. HttpOnly changes whether page script can read the cookie. Cookie delivery and CSRF protections follow independent rules. A strictly explicit bearer-only route has no ambient cookie fallback under that assumption, but bearer disclosure remains a separate risk. CORS governs browser response sharing and preflight permission independently.

## Trace a browser call through a backend-for-frontend

~~~mission
trace-bff-boundary
~~~

~~~passage
study-transport-bff
~~~
### Keep upstream credentials out of the browser

In a backend-for-frontend design, the browser sends a session cookie to its own application backend. The BFF owns the upstream OAuth credentials and sends an explicit Authorization header to a scoped resource API. It validates its browser session, CSRF proof for protected writes, and the operation and destination before forwarding. The resource API verifies its own token and domain authorization. Restrict upstream targets to approved services and never return upstream tokens to the browser. Decide how to expire and invalidate the BFF session and coordinate server-side renewal without extending the client session unexpectedly.

The Java 25 example runs offline with the actual Spring Framework 7.0.8 header and cookie builders. It verifies that its fictional session marker and upstream fixture token stay in their designated messages. It does not contact a server, authenticate a request, or configure a Spring Security chain.

~~~java
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

class CredentialHops {
    public static void main(String[] args) {
        var session = ResponseCookie.from("browser_session", "session-fixture")
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/")
                .build();
        var browserResponse = new HttpHeaders();
        browserResponse.add(HttpHeaders.SET_COOKIE, session.toString());

        var resourceRequest = new HttpHeaders();
        resourceRequest.setBearerAuth("upstream-fixture");
        require(browserResponse.getFirst(HttpHeaders.SET_COOKIE).contains("HttpOnly"));
        require(browserResponse.getFirst(HttpHeaders.SET_COOKIE).contains("Secure"));
        require(session.getSameSite().equals("Lax"));
        require(!browserResponse.getFirst(HttpHeaders.SET_COOKIE).contains("upstream-fixture"));
        require(browserResponse.getFirst(HttpHeaders.AUTHORIZATION) == null);
        require(resourceRequest.getFirst(HttpHeaders.COOKIE) == null);
        require(resourceRequest.getFirst(HttpHeaders.AUTHORIZATION).equals("Bearer upstream-fixture"));
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Credential boundary check failed");
        }
    }
}
~~~

[RFC 10017, browser-based application architectures](https://www.rfc-editor.org/rfc/rfc10017.html#section-6.1).

## Choose a design for each client

~~~mission
verify-client-transport-design
~~~

~~~passage
study-transport-clients
~~~
### Browser and native clients have different trust boundaries

A browser app runs in an origin and inherits browser cookie, script and storage rules. A native app can use OS-backed credential storage and explicitly attach a token to a resource request. Native OAuth clients are generally public clients and cannot treat a distributed application secret as confidential. Use an external user-agent and PKCE for native OAuth authorization code flows. Protect persisted credentials from logs, backups and unintended export, and check expiry and sign-out behavior. Hybrid apps should classify their actual runtime and embedded web surfaces. [RFC 8252, native app authorization](https://www.rfc-editor.org/rfc/rfc8252.html#section-6).

~~~passage
study-transport-choice
~~~
### Review the full lifecycle before choosing

Inventory the direct callers, destinations, credential owners, lifetime, refresh and revocation assumptions. A browser with a first-party backend and a requirement to keep OAuth tokens outside JavaScript can use a BFF, at the cost of maintaining server sessions, a forwarding policy and CSRF controls. A native client with protected OS storage and direct resource access can use an explicit bearer header. If browser-side tokens are unavoidable, minimize exposure and lifetime and define reload behavior. One storage choice alone cannot protect the full lifecycle. Verify no sensitive values appear in URLs, browser-readable responses or logs. Continue to Assessment after reviewing both clients.
