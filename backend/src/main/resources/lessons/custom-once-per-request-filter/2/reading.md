## Inspect the dispatch boundary

~~~mission
chart-dispatch-marker
~~~

~~~passage
study-once-filter-purpose
~~~
### Purpose of `OncePerRequestFilter`

The Spring Framework base filter uses a request attribute to avoid repeating doFilterInternal when the same filter is re-entered within its covered dispatch.

~~~passage
study-once-filter-guarantees
~~~
### Filter execution guarantees

The marker is removed at exit. Later ASYNC or ERROR dispatches need compatible container mapping and filter hooks. Defaults skip both. Nested ERROR and separate ERROR have different paths.

~~~passage
study-once-filter-skip
~~~
### Skipping public endpoints

Compare GET /health with POST /health. The fixture skip rule covers only the first. permitAll is authorization and does not skip unrelated authentication filters. [OncePerRequestFilter API](https://docs.spring.io/spring-framework/docs/7.0.8/javadoc-api/org/springframework/web/filter/OncePerRequestFilter.html)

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

Resolve the configured carrier once and distinguish absence from a malformed value. Keep credentials out of diagnostics.

~~~passage
study-once-filter-validate
~~~
### Validating the token

Verify through a trusted decoder or authentication manager before using a claim. The custom filter owns a handoff, not the cryptography.

~~~passage
study-once-filter-user
~~~
### Loading the user when required

Load current account state only when the accepted policy requires it. Query by verified identity and refuse an ineligible result under that contract.

## Control the downstream handoff

~~~mission
handoff-once-filter-context
~~~

~~~passage
study-once-filter-authentication
~~~
### Creating `Authentication`

Use the provider’s trusted Authentication or construct it under an explicit policy from verified identity and vetted grants.

~~~passage
study-once-filter-context
~~~
### Setting `SecurityContext`

Install accepted evidence in a fresh context after context setup. The standard chain handles cleanup. Persist only under deliberate repository policy.

~~~passage
study-once-filter-chain
~~~
### Continuing the filter chain

Continue once when appropriate. A terminal authentication response ends the path. A request without evidence can reach authorization without acquiring a new identity.

~~~passage
study-once-filter-double
~~~
### Avoiding double authentication

Two separately registered filters or mechanisms can have separate marker scopes. Avoid unintended container registration alongside the chain and define existing-context behavior explicitly.

## Repair ordering and rejection ownership

~~~mission
order-once-filter-boundary
~~~

~~~passage
study-once-filter-failure
~~~
### Handling validation failures

Use the failure handler or entry point configured for the filter’s position. Downstream exception translation applies only to exceptions it observes.

~~~passage
study-once-filter-order
~~~
### Filter ordering

Place authentication after context setup and before authorization in the selected chain. Check the actual registration and dispatcher mapping. [Spring Security filter ordering](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

## Justify the custom filter

~~~mission
repair-filter-ownership-rail
~~~

~~~passage
study-once-filter-risk
~~~
### Understanding why custom filters can be dangerous

A custom component owns lifecycle, error handling and credential boundaries. Use the built-in mechanism if it covers the protocol. Verify exact skips, duplicate registration, order and failure cleanup.
