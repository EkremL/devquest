## Locate the browser origin boundary

~~~mission
compare-origin-territories
~~~

~~~passage
study-cors-origin
~~~
### Compare scheme, host and port

Compare scheme, host and effective port. Path and query are outside that tuple, and an explicit default port equals an omitted one. A sibling subdomain can be same-site for cookie policy and still cross this origin boundary.

~~~passage
study-cors-sharing
~~~
### Separate transmission from response sharing

Follow the server and page observations separately. The server opts in through CORS headers. The browser can withhold a response after the application has already received and handled the request.

~~~passage
study-cors-boundaries
~~~
### Keep application controls independent

A matching Origin does not establish identity or domain permission. Keep endpoint authorization and any needed CSRF controls. Cookie, mixed-content and other browser policies can refuse independently of this model.

## Read the request on the wire

~~~mission
follow-cors-observation-path
~~~

~~~passage
study-cors-simple
~~~
### Recognize a safelisted request

GET, HEAD and POST can go directly if the caller only sets safelisted headers under the standard’s value constraints. Typical JSON or X-Request-Id triggers preflight. Direct sending still leaves a separate response-exposure decision.

~~~passage
study-cors-preflight
~~~
### Read the OPTIONS transcript

OPTIONS names the actual method and applicable headers. This cross-origin preflight has no ambient cookie. In the empty-cache fixture, refusal prevents the actual request. Approval still requires a CORS check on the actual response.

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

Allow an exact serialized origin. Return one origin value and account for Origin in caches when the response varies. Spring’s default CORS processor adds the relevant Vary values.

~~~passage
study-cors-methods
~~~
### Evaluate the actual method

Test the actual method named in Access-Control-Request-Method. Accepting OPTIONS alone supplies no permission for the actual POST or PATCH.

~~~passage
study-cors-headers
~~~
### Evaluate caller-supplied header names

Allow-Headers answers which author request headers may cross. Expose-Headers answers which non-safelisted response headers browser script may read. Permission in one direction does not grant the other.

## Compare credentialed response rules

~~~mission
check-cors-credential-exposure
~~~

~~~passage
study-cors-credentials
~~~
### Track two separate checks for credential mode include

Mode include makes credentials eligible subject to independent cookie policy. The response must contain the matching explicit allow-origin and Allow-Credentials: true. The credential-free preflight can still be required.

~~~passage
study-cors-wildcards
~~~
### Use wildcard sharing only for intentionally public responses

Use a wildcard only for intentional public sharing without credentialed exposure. Spring rejects allowedOrigins wildcard plus allowCredentials. Its allowedOriginPatterns matches and emits the concrete origin, so constrain the namespace.

## Prove the deployment keeps both gates

~~~mission
commission-cors-policy
~~~

~~~passage
study-cors-environments
~~~
### Validate the deployed origin policy

Check the production URL after routing. Select only its exact origin, keep local entries separate and use one authority for CORS response headers.

~~~passage
study-cors-order
~~~
### Process preflight before authentication

Process CORS before the authentication gate for the selected Servlet chain. HttpSecurity.cors can use a route-scoped CorsConfigurationSource. The actual request still goes through authentication and authorization.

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
