## Follow the two production transport hops

~~~mission
inspect-edge-transport
~~~

~~~passage
study-tls-purpose
~~~
### Identify what TLS protects

HTTPS carries HTTP over TLS. A client verifies the server certificate and expected name, and the established channel protects confidentiality and integrity in transit. That channel ends where TLS terminates. Application authentication and permission checks still govern access to the data. This diagram is a model of transport boundaries. It performs no handshake. [TLS 1.3, RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html).

~~~passage
study-edge-proxy
~~~
### Locate the TLS termination point

A reverse proxy receives the browser connection and makes a new origin request. Public HTTPS and a downstream local HTTP scheme are compatible with TLS termination. That difference can affect generated public redirects, secure-context decisions and header writers. Verify certificates, proxy reachability and the final response as served externally.

~~~passage
study-edge-forwarded
~~~
### Establish trust before consuming forwarded metadata

Forwarded conveys information such as the original scheme and host. X-Forwarded-Proto and related headers are common alternatives. Strip incoming forwarding headers at the trust boundary, write normalized metadata there, and restrict direct origin access. Spring Framework’s ForwardedHeaderFilter can adapt the Servlet request for downstream consumers. It relies on the surrounding trusted deployment to establish provenance. Boot can delegate processing to supported native infrastructure or the Spring framework according to its configured strategy. Inspect the actual deployment before assuming effective scheme. [RFC 7239](https://www.rfc-editor.org/rfc/rfc7239.html). [Spring Framework ForwardedHeaderFilter](https://docs.spring.io/spring-framework/docs/7.0.x/javadoc-api/org/springframework/web/filter/ForwardedHeaderFilter.html).

## Track the browser’s stored upgrade policy

~~~mission
measure-hsts-lifetime
~~~

~~~passage
study-hsts-clock
~~~
### Read the effective lifetime and scope

HSTS is a browser policy learned from a valid HTTPS response. A matching stored policy upgrades HTTP attempts before sending and prevents continuing through TLS errors. max-age is measured from receipt, and a later valid response can refresh it. A response over plaintext cannot establish the policy. With no preload, the first visit before learning remains a separate concern. Only enable includeSubDomains once every affected host is ready for HTTPS. Preload is a separate ecosystem commitment. [HTTP Strict Transport Security, RFC 6797](https://www.rfc-editor.org/rfc/rfc6797.html).

## Compose independent browser response controls

~~~mission
compose-browser-response-policy
~~~

~~~passage
study-declared-types
~~~
### Pair correct types with nosniff

Set accurate Content-Type on responses. X-Content-Type-Options: nosniff restricts interpretation of mislabeled content, including script and stylesheet fetches under browser MIME checks. An API JSON response and a JavaScript asset need different valid types.

~~~passage
study-source-policy
~~~
### Give executable content an explicit source policy

Content Security Policy controls browser behavior through directives such as script-src. Start from the page’s known requirements, and evaluate actual reports before enforcing a rollout policy. Report-Only reports policy violations without enforcing them. A simple self policy illustrates source constraints. Production may need nonce- or hash-based policies and careful directive selection. Preserve safe output handling and test page functionality independently.

~~~passage
study-frame-policy
~~~
### Decide who may embed the document

X-Frame-Options supports DENY and SAMEORIGIN. CSP frame-ancestors expresses modern embedding policy and supports more granular ancestor constraints. The two policies should express the same intent where both are emitted. A script-source policy alone does not set the embedding rule.

~~~passage
study-referrer-policy
~~~
### Limit the URL information carried to destinations

Referrer-Policy controls the information sent in Referer. With strict-origin-when-cross-origin, ordinary same-origin navigation can include the full referrer URL minus restricted parts, cross-origin navigation without a downgrade sends only its origin, and a secure-to-insecure downgrade sends none. Choose no-referrer for a policy that suppresses it entirely. Keep credentials out of URLs under any policy. Spring Security includes certain response headers by default. CSP and Referrer-Policy need explicit configuration when required. [Spring Security 7.1 Servlet response headers](https://docs.spring.io/spring-security/reference/7.1/servlet/exploits/headers.html).

## Separate response storage from cookie transport

~~~mission
compare-cache-cookie-scope
~~~

~~~passage
study-cache-scope
~~~
### Choose the stronger storage directive for sensitive responses

Cache-Control: private prevents storage by shared caches but permits private caches. Cache-Control: no-cache permits storage and requires successful validation before reuse. Use no-store when the response must not be stored by HTTP caches. Check edge rules and application overrides on successful and error responses. The directive is a cache instruction, not a guarantee that information disappears from every client surface. [HTTP caching, RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2).

~~~passage
study-cookie-attributes
~~~
### Review Secure, HttpOnly, SameSite and scope together

Secure constrains cookie transport to a secure channel under the browser’s policy. HttpOnly limits script access to the cookie value. SameSite constrains eligible cross-site use. Domain and Path influence where the cookie is sent. Prefer the narrowest workable scope and apply expiry, logout, and server-side checks independently. Browser cookie transport does not determine response caching. [HTTP state management, RFC 6265](https://www.rfc-editor.org/rfc/rfc6265.html#section-4.1.2).

## Test the deployed public response

~~~mission
check-https-release
~~~

~~~passage
study-production-https
~~~
### Make production HTTPS explicit on both links

Serve the public origin over HTTPS with a valid certificate and automated renewal. Treat internal transport as a separate risk decision. Use certificate-validated TLS to the origin when traffic crosses a shared or untrusted network. If an explicitly isolated link uses plaintext, verify isolation and restrict reachability. A public redirect and HSTS influence browser behavior. Neither protects the proxy-to-origin connection.

Use three kinds of evidence: network path, application scheme, and the response reaching the browser. Retest HTTPS success and errors after changes at the edge. Keep one clear owner for headers that should have a single coherent policy. Diagnose TLS and forwarding with synthetic data and inspect headers without logging credentials.

This Java 25 example calls the real Spring Security 7.1.0 header writers through Spring mock Servlet objects. It verifies HSTS on a secure request and its absence from the insecure fixture, nosniff, and the cache writer’s preservation of a deliberately set policy. The fixture does not terminate TLS or run a browser.

~~~java
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.web.header.writers.CacheControlHeadersWriter;
import org.springframework.security.web.header.writers.HstsHeaderWriter;
import org.springframework.security.web.header.writers.XContentTypeOptionsHeaderWriter;

class EdgeHeaders {
    public static void main(String[] args) {
        var hsts = new HstsHeaderWriter(300, false);
        var request = new MockHttpServletRequest();
        var plaintext = new MockHttpServletResponse();
        hsts.writeHeaders(request, plaintext);
        require(!plaintext.containsHeader("Strict-Transport-Security"));

        request.setSecure(true);
        var response = new MockHttpServletResponse();
        hsts.writeHeaders(request, response);
        new XContentTypeOptionsHeaderWriter().writeHeaders(request, response);
        var cache = new CacheControlHeadersWriter();
        cache.writeHeaders(request, response);
        require("max-age=300".equals(response.getHeader("Strict-Transport-Security")));
        require("nosniff".equals(response.getHeader("X-Content-Type-Options")));
        require(response.getHeader("Cache-Control").contains("no-store"));

        var explicit = new MockHttpServletResponse();
        explicit.setHeader("Cache-Control", "private");
        cache.writeHeaders(request, explicit);
        require("private".equals(explicit.getHeader("Cache-Control")));
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Response header contract failed");
        }
    }
}
~~~

Continue to the independent Assessment after the deployment checks pass.
