## Trace the security decision

~~~mission
pin-first-security-divergence
~~~

~~~passage
study-debug-chain-log
~~~
### Read execution in order

Trace the same dispatch and correlation reference from FilterChainProxy. DEBUG can identify a secured request and TRACE can reveal matching and filter invocations. A configured filter may be skipped.

~~~passage
study-debug-authentication
~~~
### Inspect Authentication at the decision point

Inspect the trusted context at policy evaluation. An anonymous Authentication can report isAuthenticated as true. Compare principal type and provenance with the framework trust interpretation.

~~~passage
study-debug-authorities
~~~
### Compare exact granted authorities

Read exact authorities after mapping. report:read and REPORT_READ are different strings. hasRole applies the configured role prefix where supported. Verify the mapper and selected rule independently.

~~~passage
study-debug-auth-failure
~~~
### Locate authentication failure

In the Basic fixture, provider rejection can invoke an entry point directly from authentication. Anonymous denial later in the chain can also produce 401 through exception translation. Compare events before interpreting the shared status.

~~~passage
study-debug-access-denial
~~~
### Locate access denial

An authenticated authority denial can reach AccessDeniedHandler through exception translation. CSRF can write 403 earlier. Compare reached stages and unchanged protected state under the configured handlers.

## Separate the two matcher lists

~~~mission
compare-security-matchers
~~~

~~~passage
study-debug-active-chain
~~~
### Identify the active chain

The first matching SecurityFilterChain owns processing for this request. A later chain contributes no filters. Compare chain order, its securityMatcher and the trace for the actual dispatch.

~~~passage
study-debug-matcher-order
~~~
### Find the first matching authorization rule

Within the chosen chain, use the first matching authorization rule and verify the method and path. Keep narrow rules before broad ones and check the explicit fallback.

## Place a diagnostic filter

~~~mission
probe-observer-visibility
~~~

~~~passage
study-debug-filter-order
~~~
### Test filter placement with real MockMvc

Place an observer relative to a known filter. A marker before authorization can see a later denial, while an earlier integrity check can prevent either placement from running. Avoid duplicate servlet registration. The Java 25 fixture uses actual Spring Security 7.1.0 and MockMvc synthetic principals, not real identities or network traffic.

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

Inspect OPTIONS first. It names the origin, method and applicable headers without the application session cookie. Verify the exact scoped CORS policy and inspect the subsequent application request independently.

~~~passage
study-debug-csrf
~~~
### Diagnose CSRF independently

A delivered cookie-backed write still needs the configured request proof. Compare accepted and missing proof under the same authorized principal. Corroborate refusal with the stopping filter and absence of a stored write.

## Resolve a production-like incident safely

~~~mission
reconstruct-redacted-security-incident
~~~

~~~passage
study-debug-logging
~~~
### Enable narrowly scoped security logs

Enable the smallest relevant logger temporarily in a controlled environment. Record correlation, selected chain, reached stage and outcome. Return to normal verbosity after preserving reviewed evidence.

~~~passage
study-debug-safe-logs
~~~
### Keep credentials out of diagnostic output

Use scoped, redacted observations instead of full headers or principal dumps. Include enough provenance to compare the original behavior with the repair and verify the independent refusal case.
