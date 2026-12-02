## Trace the security decision

~~~mission
trace-security-decision
~~~

~~~passage
study-debug-chain-log
~~~
### Read execution in order

Start at FilterChainProxy. In Spring Security, the proxy delegates to the first matching SecurityFilterChain. DEBUG output can identify a secured request. TRACE can show candidate matching and individual filter invocations. Compare the same dispatch and correlation ID. A filter appearing in the configured list does not prove that it ran.

~~~passage
study-debug-authentication
~~~
### Inspect Authentication at the decision point

Read the trusted context at the point of policy evaluation. Compare no context, anonymous authentication and a verified principal. The framework’s trust resolver distinguishes anonymous authentication, so an isAuthenticated flag alone is insufficient. Inspect the principal category and method that populated the context. Do not dump the principal object.

~~~passage
study-debug-authorities
~~~
### Compare exact granted authorities

Inspect Authentication.getAuthorities() after server-side mapping. The report rule calls hasAuthority("report:read"), so REPORT_READ does not satisfy it. hasRole applies the configured role prefix in the corresponding DSL. Check the mapper and exact rule before changing policy.

~~~passage
study-debug-auth-failure
~~~
### Locate authentication failure

In the Basic fixture, provider rejection terminates the authentication path and invokes the configured entry point from the authentication filter. An anonymous request without Basic credentials can continue to an authorization check. ExceptionTranslationFilter then delegates to an entry point for a denial with anonymous authentication. Both fixtures produce 401, through different call paths.

~~~passage
study-debug-access-denial
~~~
### Locate access denial

For the authenticated, non-remember-me fixture, AuthorizationFilter raises AccessDeniedException when the rule denies access. ExceptionTranslationFilter invokes an AccessDeniedHandler. HTTP status depends on configuration and the failure source. A CSRF rejection can also produce 403 without reaching AuthorizationFilter.

## Separate the two matcher lists

~~~mission
compare-security-matchers
~~~

~~~passage
study-debug-active-chain
~~~
### Identify the active chain

Inspect all SecurityFilterChain beans and their order. securityMatcher scopes an entire chain. A catch-all chain belongs after narrowly scoped chains because later chains do not contribute their filters to a request already matched. Confirm selection using per-request trace output or a controlled fixture marker. [Servlet architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

~~~passage
study-debug-matcher-order
~~~
### Find the first matching authorization rule

Within the selected chain, authorizeHttpRequests evaluates request matchers in declaration order and uses the first match. A matcher can include path and method. The workbench’s broad rule denies by design. Inspect both the actual request and the configured rule list, and end each policy with an explicit fallback. [Request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

## Place a diagnostic filter

~~~mission
position-observation-filter
~~~

~~~passage
study-debug-filter-order
~~~
### Test filter placement with real MockMvc

addFilterBefore and addFilterAfter refer to a known filter’s position. Inspect the active chain and test short-circuit paths. An observer before AuthorizationFilter can see a request later denied by that check, yet a prior CSRF check may stop it first. In Boot, avoid duplicate registration if a security filter is also a servlet Filter bean. The following executable Java 25 fixture uses Spring Security 7.1.0. MockMvc injects fictional principals and CSRF test proof. It verifies two actual chains and counts controller calls without network traffic. The header is for this test fixture only.

~~~java
import jakarta.servlet.Filter;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ChainDebugEvidence {
    public static void main(String[] args) throws Exception {
        try (var context = new AnnotationConfigWebApplicationContext()) {
            context.setServletContext(new MockServletContext());
            context.register(Fixture.class);
            context.refresh();
            var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
            var reader = user("fixture").authorities(new SimpleGrantedAuthority("report:read"));
            mvc.perform(get("/api/reports")).andExpect(status().isUnauthorized())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/api/reports").with(user("fixture").roles("VIEWER")))
                    .andExpect(status().isForbidden()).andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/api/reports").with(reader)).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/health")).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "fallback"));
            mvc.perform(post("/api/reports").with(reader)).andExpect(status().isForbidden())
                    .andExpect(header().doesNotExist("X-Fixture-Chain"));
            mvc.perform(post("/api/reports").with(reader).with(csrf())).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            assertEquals(2, context.getBean(Reports.class).calls);
        }
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    static class Fixture {
        @Bean @Order(1)
        SecurityFilterChain api(HttpSecurity http) throws Exception {
            return http.securityMatcher("/api/**")
                    .addFilterBefore(mark("api"), AuthorizationFilter.class)
                    .exceptionHandling(errors -> errors.authenticationEntryPoint((req, res, ex) -> {
                        res.setHeader("WWW-Authenticate", "Basic realm=\"fixture\"");
                        res.setStatus(401);
                    }))
                    .authorizeHttpRequests(rules -> rules
                            .requestMatchers("/api/reports").hasAuthority("report:read")
                            .anyRequest().denyAll())
                    .build();
        }

        @Bean @Order(2)
        SecurityFilterChain fallback(HttpSecurity http) throws Exception {
            return http.addFilterBefore(mark("fallback"), AuthorizationFilter.class)
                    .authorizeHttpRequests(rules -> rules
                            .requestMatchers(HttpMethod.GET, "/health").permitAll()
                            .anyRequest().denyAll())
                    .build();
        }

        private static Filter mark(String name) {
            return (request, response, chain) -> {
                ((jakarta.servlet.http.HttpServletResponse) response).setHeader("X-Fixture-Chain", name);
                chain.doFilter(request, response);
            };
        }

        @Bean Reports reports() { return new Reports(); }
    }

    @RestController
    static class Reports {
        int calls;
        @RequestMapping(path = "/api/reports", method = {RequestMethod.GET, RequestMethod.POST})
        String reports() { calls++; return "fixture reports"; }
        @GetMapping("/health") String health() { return "ok"; }
    }
}
~~~

## Read browser security evidence

~~~mission
diagnose-browser-security
~~~

~~~passage
study-debug-cors
~~~
### Diagnose the preflight

Look at the browser’s OPTIONS record, including origin, requested method and requested header names. Browsers do not attach the application session to preflight. Process CORS before a check that requires that session. Verify the intended origin, method and headers against the scoped server-side CORS policy, then inspect the actual request separately. [Spring Security CORS integration](https://docs.spring.io/spring-security/reference/7.1/servlet/integrations/cors.html)

~~~passage
study-debug-csrf
~~~
### Diagnose CSRF independently

For an authenticated state-changing request requiring CSRF protection, inspect the configured CsrfTokenRepository and request handler. Missing or invalid proof stops processing at CsrfFilter, even with a permitted origin and the correct authority. Verify a missing-proof case and a valid-proof case. Earlier filters may prevent the request-authorization observer from running. [Spring Security CSRF protection](https://docs.spring.io/spring-security/reference/7.1/servlet/exploits/csrf.html)

## Resolve a production-like incident safely

~~~mission
review-debug-incident
~~~

~~~passage
study-debug-logging
~~~
### Enable narrowly scoped security logs

In an isolated reproduction, use logging.level.org.springframework.security=DEBUG to start. For ambiguous chain selection, briefly raise logging.level.org.springframework.security.web.FilterChainProxy=TRACE. Reproduce a single synthetic request and return to baseline. These Spring Boot logger settings differ from turning on broad web security debug mode.

~~~passage
study-debug-safe-logs
~~~
### Keep credentials out of diagnostic output

Allowlist operational fields such as route template, request correlation ID, selected fixture chain and decision outcome. Never record Authorization, Cookie, passwords, raw tokens, CSRF values, or entire request bodies or Authentication objects. Redact before output, including exception handling. Keep recordings private, time-bound, and restricted. Reproduce issues with fictional principals and synthetic input.
