## Locate the browser origin boundary

~~~mission
compare-cors-origins
~~~

~~~passage
study-cors-origin
~~~
### Compare scheme, host and port

For normal HTTP and HTTPS URLs, the browser uses scheme, host and effective port as the origin tuple. A change in path or query does not change that tuple. An explicit default port is equivalent to an omitted one. Pages at different subdomains have distinct origins, even when they are same-site for a separate cookie policy. The browser can treat other kinds of origins as opaque. This comparator models ordinary URL origins only. [RFC 6454, section 4](https://www.rfc-editor.org/rfc/rfc6454.html#section-4).

~~~passage
study-cors-sharing
~~~
### Separate transmission from response sharing

CORS is the Fetch protocol for sharing a cross-origin response with browser code. The server chooses whether and how to opt in through response headers, and the browser evaluates them. For requests that require preflight, it also consults the server’s permission before sending the actual request.

~~~passage
study-cors-boundaries
~~~
### Keep application controls independent

A matching origin never establishes a principal or authorizes a domain operation. Non-browser clients use their own network stack and are still subject to the API’s authentication and authorization. Some browser requests can reach a server even if JavaScript cannot read the response. Keep CSRF defenses according to the app’s credential policy. This diagram models only one browser boundary. Mixed content and cookie policy can impose independent restrictions.

## Read the request on the wire

~~~mission
trace-cors-exchange
~~~

~~~passage
study-cors-simple
~~~
### Recognize a safelisted request

For ordinary Fetch requests without special preflight triggers, GET, HEAD and POST with only CORS-safelisted author request headers can go directly. When Content-Type is set by the caller, the safelist includes text/plain, application/x-www-form-urlencoded and multipart/form-data MIME types subject to the Fetch header-value restrictions. A typical application/json Content-Type or X-Request-Id is not safelisted. Direct sending and permission to read the response are separate decisions.

~~~passage
study-cors-preflight
~~~
### Read the OPTIONS transcript

The browser sends OPTIONS with Origin, Access-Control-Request-Method and, when needed, Access-Control-Request-Headers. A cross-origin preflight has no session cookie. The browser checks the successful preflight and may cache the permission within Fetch’s bounds and the server’s Access-Control-Max-Age. This model starts with an empty preflight cache and no extra network failures. On failure it does not send the modeled actual request. On success it still checks CORS on the actual response.

~~~http
OPTIONS /api/tasks HTTP/1.1
Host: api.example
Origin: https://desk.example
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type, x-request-id
~~~

## Repair the preflight allowlists

~~~mission
repair-cors-allowlists
~~~

~~~passage
study-cors-origins
~~~
### Allow the serialized origin

Configure the trusted page origins as exact scheme, host and optional non-default port. An origin value does not include the page path, and the response carries a single allowed origin value. When a response varies by requesting origin, account for Origin in HTTP cache behavior. Spring’s default processor adds Vary for the relevant CORS request fields.

~~~passage
study-cors-methods
~~~
### Evaluate the actual method

Access-Control-Request-Method describes the upcoming method. The preflight uses OPTIONS as the transport for this permission check. Access-Control-Allow-Methods covers the intended methods according to the policy; permitting an OPTIONS route by itself does not allow POST.

~~~passage
study-cors-headers
~~~
### Evaluate caller-supplied header names

Access-Control-Allow-Headers controls which author request headers pass the preflight check. Compare names case-insensitively. Include content-type for JSON and authorization for browser requests that set the Authorization header. Access-Control-Expose-Headers serves a different purpose: it determines which otherwise non-safelisted response headers browser code can inspect. The workbench reports a deterministic first missing rule for a text/plain POST with X-Request-Id.

## Compare credentialed response rules

~~~mission
check-cors-credential-exposure
~~~

~~~passage
study-cors-credentials
~~~
### Track two separate checks for credential mode include

Fetch’s default same-origin credential mode omits ambient credentials on cross-origin requests. With include, the browser evaluates a matching Access-Control-Allow-Origin and the case-sensitive value true in Access-Control-Allow-Credentials. The browser still applies cookie eligibility rules before transmitting any cookies. Include mode alone proves neither that a cookie was sent nor that the server authorized an action. A credentialed actual request can require a preflight, which still omits ambient credentials.

~~~passage
study-cors-wildcards
~~~
### Use wildcard sharing only for intentionally public responses

For a credential-omitting read, a wildcard may be intentional for public data. The browser never accepts a wildcard Access-Control-Allow-Origin value for mode include. Explicit names are easier to audit for sensitive routes. In the Fetch protocol, the wildcard handling for method and header response lists also depends on credentials, and Authorization requires an explicit allow-header value in the resulting protocol exchange. Spring’s allowed configuration is distinct from literal response headers. Spring rejects allowedOrigins containing an asterisk with allowCredentials enabled. A matching allowedOriginPatterns entry can emit the concrete request origin. Only trust patterns whose entire matching namespace you control.

## Prove the deployment keeps both gates

~~~mission
verify-cors-deployment
~~~

~~~passage
study-cors-environments
~~~
### Validate the deployed origin policy

In development the UI might be http://localhost:5173, while production uses https://desk.example. Inject allowlists from environment-specific configuration and validate the production list at startup. Keep local entries out of production. Match the browser’s address after proxies or routing, and avoid adding a second CORS policy at the edge that emits conflicting headers. Ensure intermediaries respect Vary when they cache responses.

~~~passage
study-cors-order
~~~
### Process preflight before authentication

In Spring Security’s Servlet stack, integrate CORS with the security chain using HttpSecurity.cors and the appropriate CorsConfigurationSource. For example, http.cors(cors -> cors.configurationSource(source)) selects a source whose UrlBasedCorsConfigurationSource registers an explicit policy for the route. When there are multiple chains, verify the source and matching for each. Processing preflight before a gate that requires a session allows it to be answered without a principal. The actual request still goes through the configured authentication and authorization. Permitting all OPTIONS requests alone does not produce preflight headers.

The offline Java example uses the actual Spring Framework 7.0.8 CORS processor with mock Servlet objects. It verifies permission for a configured origin, cookie-free preflight, rejection for an unlisted origin, missing custom header and disallowed method, and invalid credentialed wildcard configuration. It does not run a Spring Security filter chain. The deployment workbench models filter order and its own 401 and 200 outcomes. The live app issuing those statuses depends on its configured entry point and application behavior.

~~~java
import java.util.List;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.DefaultCorsProcessor;

class CorsPreflight {
    private static final String DESK = "https://desk.example";

    public static void main(String[] args) throws Exception {
        var rules = new CorsConfiguration();
        rules.setAllowedOrigins(List.of(DESK));
        rules.setAllowedMethods(List.of("POST"));
        rules.setAllowedHeaders(List.of("Content-Type", "X-Request-Id"));
        rules.setAllowCredentials(true);

        var accepted = new MockHttpServletResponse();
        require(process(rules, DESK, "POST", "content-type, x-request-id", accepted));
        require(accepted.getStatus() == 200);
        require(DESK.equals(accepted.getHeader("Access-Control-Allow-Origin")));
        require("true".equals(accepted.getHeader("Access-Control-Allow-Credentials")));

        var rejected = new MockHttpServletResponse();
        require(!process(rules, "https://preview.example", "POST", "content-type", rejected));
        require(rejected.getStatus() == 403);
        require(!process(rules, DESK, "DELETE", "content-type", new MockHttpServletResponse()));
        require(!process(rules, DESK, "POST", "x-unlisted", new MockHttpServletResponse()));

        var broad = new CorsConfiguration(rules);
        broad.setAllowedOrigins(List.of("*"));
        try {
            broad.validateAllowCredentials();
            throw new AssertionError("Wildcard policy accepted");
        } catch (IllegalArgumentException expected) {
            // Invalid credentialed origin configuration.
        }
    }

    private static boolean process(CorsConfiguration rules, String origin, String method,
                                   String headers, MockHttpServletResponse response) throws Exception {
        var request = new MockHttpServletRequest("OPTIONS", "/api/tasks");
        request.setScheme("https");
        request.setSecure(true);
        request.setServerName("api.example");
        request.setServerPort(443);
        request.addHeader("Origin", origin);
        request.addHeader("Access-Control-Request-Method", method);
        request.addHeader("Access-Control-Request-Headers", headers);
        require(request.getCookies() == null);
        return new DefaultCorsProcessor().processRequest(rules, request, response);
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("CORS configuration check failed");
        }
    }
}
~~~

[Spring Security 7.1 Servlet CORS integration](https://docs.spring.io/spring-security/reference/7.1/servlet/integrations/cors.html). [Spring Framework 7.0 CorsConfiguration](https://docs.spring.io/spring-framework/docs/7.0.x/javadoc-api/org/springframework/web/cors/CorsConfiguration.html). Continue to Assessment after the two environments pass.
