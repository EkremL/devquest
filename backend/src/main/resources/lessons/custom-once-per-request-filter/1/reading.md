## Inspect the dispatch boundary

~~~mission
inspect-once-dispatch
~~~

~~~passage
study-once-filter-purpose
~~~
### Purpose of `OncePerRequestFilter`

OncePerRequestFilter is a Spring Framework servlet filter base class. It uses a request attribute to avoid repeated doFilterInternal execution in the covered dispatch when the same filter is re-entered. This supports lifecycle behavior; it does not establish authentication itself.

~~~passage
study-once-filter-guarantees
~~~
### Filter execution guarantees

Servlet REQUEST, ASYNC and ERROR dispatches may occur independently. Default hooks skip async and error dispatches. Override those hooks only when the design needs such dispatches, and arrange compatible container dispatcher mapping. The already-filtered marker is cleared when processing exits. Nested error dispatch and separate error dispatch are not identical.

~~~passage
study-once-filter-skip
~~~
### Skipping public endpoints

Use a deliberate endpoint matching policy for shouldNotFilter when skipping a custom component is appropriate. Skipping the component is distinct from configuring authorization. Check exact method and path matches and near-misses. A permitAll rule does not by itself prevent other filters from running. [OncePerRequestFilter API](https://docs.spring.io/spring-framework/docs/7.0.8/javadoc-api/org/springframework/web/filter/OncePerRequestFilter.html)

### Exercise the real dispatch marker without an HTTP server

The example uses Spring Test's mock servlet objects and Spring Framework 7.0.8. It measures nested re-entry for one configured filter, a separate request, and default ASYNC and ERROR behavior. The counter belongs to the single-threaded test.

~~~java
import java.io.IOException;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

class OnceDispatchExample {
    static final class Probe extends OncePerRequestFilter {
        int executions;
        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                        FilterChain chain) throws ServletException, IOException {
            executions++;
            chain.doFilter(request, response);
        }
    }

    public static void main(String[] args) throws Exception {
        var filter = new Probe();
        var response = new MockHttpServletResponse();
        FilterChain end = (request, output) -> {};
        filter.doFilter(new MockHttpServletRequest(), response,
            (request, output) -> filter.doFilter(request, output, end));
        if (filter.executions != 1) throw new AssertionError("Nested re-entry ran twice");

        filter.doFilter(new MockHttpServletRequest(), response, end);
        for (var behavior : new DispatcherType[]{DispatcherType.ASYNC, DispatcherType.ERROR}) {
            var request = new MockHttpServletRequest();
            request.setDispatcherType(behavior);
            if (behavior == DispatcherType.ERROR) {
                request.setAttribute("jakarta.servlet.error.request_uri", "/fictional");
            }
            filter.doFilter(request, response, end);
        }
        if (filter.executions != 2) throw new AssertionError("Unexpected dispatcher behavior");
    }
}
~~~

## Own each credential decision

~~~mission
route-once-filter-evidence
~~~

~~~passage
study-once-filter-extract
~~~
### Extracting the bearer token

Resolve the configured bearer carrier once. A custom filter can delegate extraction to a framework resolver. Distinguish absence from malformed input, and keep credentials out of diagnostics.

~~~passage
study-once-filter-validate
~~~
### Validating the token

Pass evidence to a trusted verifier or AuthenticationManager before using any claims. The custom filter owns a handoff and a failure boundary rather than implementing its own cryptographic protocol.

~~~passage
study-once-filter-user
~~~
### Loading the user when required

A deployment can use verified self-contained attributes or explicitly load current account state when its policy requires it. Load only after accepted proof, using the verified identifier. A missing or ineligible account under a required lookup policy fails without establishing a context. Decide how infrastructure errors are reported.

## Control the downstream handoff

~~~mission
handoff-once-filter-context
~~~

~~~passage
study-once-filter-authentication
~~~
### Creating `Authentication`

Use the provider's accepted Authentication or construct the result only from a validated identity and trusted grants under a deliberate design. Avoid retaining the credential in the installed principal or logs.

~~~passage
study-once-filter-context
~~~
### Setting `SecurityContext`

On accepted proof, place the result in a fresh context for the configured strategy. In a standard Spring Security chain, context loading precedes authentication and lifecycle cleanup belongs to the chain. Persist only if your repository and application policy explicitly require it.

~~~passage
study-once-filter-chain
~~~
### Continuing the filter chain

Call chain.doFilter once when processing should continue and stop after committing a rejection response. A route without bearer evidence can pass to authorization with no new identity. Passing a request through a filter does not make a protected route public.

~~~passage
study-once-filter-double
~~~
### Avoiding double authentication

A request marker does not coordinate two independent authentication mechanisms or separate filter registrations. A Spring bean implementing Filter can be registered by Boot in the servlet container as well as by Spring Security. Keep a single intentional owner and define what happens to an already-authenticated context. Do not let an unverified token overwrite a verified identity.

## Repair ordering and rejection ownership

~~~mission
order-once-filter-boundary
~~~

~~~passage
study-once-filter-failure
~~~
### Handling validation failures

Choose the rejection owner for this filter position. A custom authentication filter positioned outside the downstream boundary of ExceptionTranslationFilter should use its configured authentication failure handler or entry point. Do not assume an arbitrary exception reaches MVC or that every downstream exception is an authentication failure.

~~~passage
study-once-filter-order
~~~
### Filter ordering

Locate the filter in the intended SecurityFilterChain after context setup and before authorization. Select one meaningful reference filter for the actual configuration and verify the resulting chain and dispatcher mapping. Avoid accidental duplicate servlet registration. [Spring Security filter ordering](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

## Justify the custom filter

~~~mission
review-once-filter-design
~~~

~~~passage
study-once-filter-risk
~~~
### Understanding why custom filters can be dangerous

A custom authentication filter owns sensitive boundaries for credential extraction, verification, context, response and dispatch. Errors can widen routing, lose cleanup, or create inconsistent behavior. Prefer Spring's bearer resource-server support when it covers the protocol. If a custom path is needed, document the gap, use proven components and verify negative cases and unusual dispatches.
