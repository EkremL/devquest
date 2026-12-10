## Follow the two production transport hops

~~~mission
commission-two-transport-hops
~~~

~~~passage
study-tls-purpose
~~~
### Identify what TLS protects

TLS protects the connection between its two endpoints when verification succeeds. It supplies confidentiality, integrity and authenticated peer evidence for that hop. Application permission remains separate.

~~~passage
study-edge-proxy
~~~
### Locate the TLS termination point

The edge terminates the browser connection. Verify the browser-to-edge and edge-to-service links independently, including trust material, server identity and the private network policy.

~~~passage
study-edge-forwarded
~~~
### Establish trust before consuming forwarded metadata

A trusted proxy can replace incoming forwarding fields with normalized connection evidence. The backend must trust only the configured peer and its boundary, not an arbitrary client header.

## Track the browser’s stored upgrade policy

~~~mission
measure-hsts-lifetime
~~~

~~~passage
study-hsts-clock
~~~
### Read the effective lifetime and scope

A supporting browser learns HSTS from a valid HTTPS response and applies its configured lifetime. It upgrades eligible future navigation. TLS still performs the actual transport protection.

## Compose independent browser response controls

~~~mission
apply-response-header-layers
~~~

~~~passage
study-declared-types
~~~
### Pair correct types with nosniff

Return an accurate Content-Type and use X-Content-Type-Options: nosniff for supporting clients. It constrains relevant type sniffing and does not turn unsafe application output into safe data.

~~~passage
study-source-policy
~~~
### Give executable content an explicit source policy

CSP can restrict where a page loads or executes script. Keep the allowed functionality and verify observed blocks. Safe context-specific output handling remains a primary control.

~~~passage
study-frame-policy
~~~
### Decide who may embed the document

frame-ancestors controls which parents may embed a response. X-Frame-Options supplies a narrower legacy framing policy. Neither directive selects script sources.

~~~passage
study-referrer-policy
~~~
### Limit the URL information carried to destinations

Referrer-Policy controls how much referrer information accompanies eligible requests. Avoid placing private values in URLs even if a response uses a stricter policy.

## Separate response storage from cookie transport

~~~mission
compare-cache-cookie-scope
~~~

~~~passage
study-cache-scope
~~~
### Choose the stronger storage directive for sensitive responses

Cache-Control: no-store instructs HTTP caches against storing the response. It does not change cookie delivery or erase an already recorded clipboard, history or server log.

~~~passage
study-cookie-attributes
~~~
### Review Secure, HttpOnly, SameSite and scope together

Secure restricts cookie delivery to secure contexts under browser rules. HttpOnly limits script access. SameSite changes cross-site delivery. Each affects a different decision.

## Test the deployed public response

~~~mission
check-https-release
~~~

~~~passage
study-production-https
~~~
### Make production HTTPS explicit on both links

Verify the actual public response and both configured proxy hops. Spring emits a default set of headers under applicable conditions. CSP and application-specific controls require explicit verification.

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
