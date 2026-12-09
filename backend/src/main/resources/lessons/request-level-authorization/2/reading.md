## Find the rule that gets the request

~~~mission
route-request-switchyard
~~~

~~~passage
study-request-matchers
~~~
### `requestMatchers`

First pick a Servlet security chain through its configured securityMatcher. Inside that chain, the first matching request rule owns the authorization decision. The switchyard isolates two GET rules in one chain. [Spring Security request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

~~~passage
study-request-public
~~~
### Public endpoints

Reserve permitAll for the declared public operation, such as GET /status. The authorization rule permits processing to continue. Earlier filters and application behavior still apply.

~~~passage
study-request-authenticated
~~~
### Authenticated endpoints

Use authenticated() when any established caller can enter, such as an account preferences route scoped to that caller. Object-specific policy belongs at its own boundary.

## Separate reads and changes

~~~mission
compare-method-overlay
~~~

~~~passage
study-request-method
~~~
### HTTP-method-specific rules

GET and PATCH on one path can require different exact grants. Switch the verb with the same reader, then compare an editor. The overlay isolates authorization after authentication. Real tests can independently exercise CSRF and response handling.

## Put specific routes first

~~~mission
order-request-policy
~~~

~~~passage
study-request-manager
~~~
### Manager endpoints

The fixture’s queue uses the default role prefix, so hasRole("MANAGER") checks ROLE_MANAGER. Resource ownership and team scope may still narrow what this manager can access.

~~~passage
study-request-admin
~~~
### Administrator endpoints

The fixture requires ROLE_ADMIN at the administration endpoint and configures no hierarchy. Assign or derive exactly the grant that the stated job requires.

~~~passage
study-request-order
~~~
### Rule ordering

A broad GET /work/** rule can select the management path before the narrower GET /work/manage rule is reached. Move the narrower rule earlier and check both callers as well as an ordinary work read.

## Close the route inventory

~~~mission
verify-request-fallback
~~~

~~~passage
study-request-fallback
~~~
### Fallback deny rule

End the selected chain with anyRequest().denyAll(). Verify an unlisted path and a near-miss method, then verify coverage across chains. The entry point handles an anonymous caller while configured denial handling applies to established callers.

## Sign off the request contract

~~~mission
verify-request-contract-diff
~~~

~~~passage
study-request-testing
~~~
### Testing matcher behavior

For every fixture record method, path, established authority, the first selected rule and permit or deny. Exercise rights and refusals with the same path. Follow the offline matcher test with MockMvc when proving response handlers and installed filters.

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
