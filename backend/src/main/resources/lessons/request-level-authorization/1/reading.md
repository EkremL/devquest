## Find the rule that gets the request

~~~mission
inspect-request-gates
~~~

~~~passage
study-request-matchers
~~~
### `requestMatchers`

Once the selected Servlet SecurityFilterChain reaches AuthorizationFilter, its authorization manager looks for the first matching request rule. A matcher selects a rule using request properties such as method and path. An authorization manager evaluates that rule using the established Authentication when necessary. Keep chain selection separate from rule selection inside the chain. The fixtures use the application-relative path and a single configured chain. [Spring Security request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

~~~passage
study-request-public
~~~
### Public endpoints

Limit permitAll to explicitly public operations. For example, allow GET /status as a public read. An authorization permit does not disable the rest of the filter chain. Validity checks on credentials that a caller supplies, CSRF policy and application behavior can still affect the response.

~~~passage
study-request-authenticated
~~~
### Authenticated endpoints

Use authenticated() for operations genuinely available to any established caller, such as reading the current account’s own presentation settings. It does not require a role or operation permission. Decide separately whether a request can return a particular business record. This builds on the verified SecurityContext of Session 2.3 and the response boundaries of Session 2.6.

## Separate reads and changes

~~~mission
compare-request-methods
~~~

~~~passage
study-request-method
~~~
### HTTP-method-specific rules

A method-specific matcher includes the HTTP verb. For the same path, GET can require work:read while PATCH requires work:edit. Keep these exact permissions separate. In the exercise the CSRF decision is outside the modeled step, the authentication outcome is supplied, and every allowed endpoint returns 200. In the real application, test CSRF and expected controller status separately where applicable.

## Put specific routes first

~~~mission
order-request-policy
~~~

~~~passage
study-request-manager
~~~
### Manager endpoints

A management queue can require ROLE_MANAGER under the standard hasRole("MANAGER") convention reviewed in 5.2. This gate establishes endpoint eligibility. A service can still require the manager to belong to the record’s team. A generic work permission does not make a caller a manager.

~~~passage
study-request-admin
~~~
### Administrator endpoints

An administration endpoint can require ROLE_ADMIN. In this fixture there is no role hierarchy. A manager cannot enter the administrator endpoint unless the required authority is separately assigned. If the job contract lets another role in, express and test that choice explicitly.

~~~passage
study-request-order
~~~
### Rule ordering

The first matching rule wins. If /work/** precedes /work/manage, the broader rule owns /work/manage even when the later rule expresses the desired policy. Move a specialized rule above a matching general rule and verify both routes. Changing authority mapping is not a repair for a wrongly selected rule.

## Close the route inventory

~~~mission
verify-request-fallback
~~~

~~~passage
study-request-fallback
~~~
### Fallback deny rule

End this chain’s policy with anyRequest().denyAll() to make unlisted requests explicitly ineligible. A request outside the selected chain has a different chain-selection problem. Cover the full application boundary separately. Test an unlisted path and an unlisted method on a listed path. Under this lab’s handlers, an anonymous denied request gets a challenge and an authenticated denial returns 403.

## Sign off the request contract

~~~mission
release-request-regression
~~~

~~~passage
study-request-testing
~~~
### Testing matcher behavior

A useful regression case states the method, path, verified authority, expected selected rule and expected outcome. Test actual Spring matchers with local MockHttpServletRequest inputs, then exercise the full filter chain with MockMvc to check installed configuration, authentication exception handling and responses. Compare eligible and ineligible roles over the same route, two supported HTTP methods over the same path, and the fallback. Avoid asserting only a successful controller response.

### Run the actual matcher manager offline

This example uses Spring Security 7.1.0 and Spring Test mock requests. It exercises only authorization and supplies authentication from a fixture. A positive decision permits further processing in the real chain. The code makes no request to a running service.

~~~java
import java.util.List;

import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.access.intercept.RequestMatcherDelegatingAuthorizationManager;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

class RequestPolicyExample {
    public static void main(String[] args) {
        var paths = PathPatternRequestMatcher.withDefaults();
        var policy = RequestMatcherDelegatingAuthorizationManager.builder()
            .requestMatchers(paths.matcher(HttpMethod.GET, "/work/manage")).hasRole("MANAGER")
            .requestMatchers(paths.matcher(HttpMethod.GET, "/work/**")).hasAuthority("work:read")
            .requestMatchers(paths.matcher(HttpMethod.PATCH, "/work/items")).hasAuthority("work:edit")
            .anyRequest().denyAll()
            .build();

        expect(policy, "GET", "/work/manage", "ROLE_MANAGER", true);
        expect(policy, "GET", "/work/manage", "work:read", false);
        expect(policy, "GET", "/work/items", "work:read", true);
        expect(policy, "PATCH", "/work/items", "work:read", false);
        expect(policy, "PATCH", "/work/items", "work:edit", true);
        expect(policy, "DELETE", "/work/items", "work:edit", false);
    }

    static void expect(RequestMatcherDelegatingAuthorizationManager policy,
                       String method, String path, String grant, boolean expected) {
        var caller = UsernamePasswordAuthenticationToken.authenticated(
            "demo-subject", null, List.of(new SimpleGrantedAuthority(grant)));
        var request = new MockHttpServletRequest(method, path);
        if (policy.authorize(() -> caller, request).isGranted() != expected) {
            throw new AssertionError(method + " " + path + " with " + grant);
        }
    }
}
~~~
