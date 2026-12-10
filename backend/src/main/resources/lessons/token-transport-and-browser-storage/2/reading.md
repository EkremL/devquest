## Inspect who places a credential on the wire

~~~mission
compare-credential-compartments
~~~

~~~passage
study-transport-header
~~~
### Explicit bearer delivery

Script or a native client adds the Authorization header explicitly in this fixture. The browser’s generic HTTP engine does not recover an app token from Web Storage and automatically invent this header.

~~~passage
study-transport-http-only
~~~
### Browser-managed cookie delivery

HttpOnly prevents script from reading a cookie value. The browser still includes the cookie when scope and policy allow. A script action and credential extraction are different concerns.

## Measure the lifetime of browser storage

~~~mission
compare-browser-storage-lifecycle
~~~

~~~passage
study-transport-local
~~~
### Origin-wide storage outlives a document

localStorage normally keeps same-origin data across document replacement and tabs. Origin-scoped JavaScript can read it. Persistence and script readability increase what a compromised page can access.

~~~passage
study-transport-session
~~~
### Tab scope shortens lifetime without restricting origin script

sessionStorage is scoped to origin and tab page session, with an initial copy possible from an opener. Reload can retain it. This fixture opens the second tab without an opener.

## Separate credential disclosure from session use

~~~mission
audit-script-visibility
~~~

~~~passage
study-transport-script
~~~
### Plan for script exposure

Script compromise may expose values in script-readable storage. HttpOnly can protect the cookie value while authorized same-origin requests remain possible. Apply safe rendering and other controls where needed.

~~~passage
study-transport-csrf
~~~
### Protect automatic requests and explicit credential flows differently

When browser credentials attach automatically, account for request intent on state-changing routes. Transport changes the threat model, but neither placement removes all risks.

## Trace a browser call through a backend-for-frontend

~~~mission
trace-bff-boundary
~~~

~~~passage
study-transport-bff
~~~
### Keep upstream credentials out of the browser

In a backend-for-frontend, the browser holds a session association while the server holds the resource access credential. Protect cookie-backed browser writes and enforce the API’s own authorization.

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
wire-separated-transport-paths
~~~

~~~passage
study-transport-clients
~~~
### Browser and native clients have different trust boundaries

Browser and native clients have different storage and delivery constraints. Use OS-protected native custody and reason about browser exposure, recovery and the API recipient separately.

~~~passage
study-transport-choice
~~~
### Review the full lifecycle before choosing

Choose the custody, lifetime, delivery and recovery policies for each client. Verify both legitimate requests and refusals. Record the assumptions that would change your decision.
