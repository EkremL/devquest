## Trace a public and protected request

~~~mission
trace-mvc-endpoint-contract
~~~

~~~passage
study-mvc-public
~~~
### Prove intended public access

Start from 8.1–8.3 and earlier authorization lessons. Exercise the intended anonymous method and route with filters installed and assert the public response. Verify that public routing does not unintentionally make adjacent protected routes public.

~~~passage
study-mvc-protected
~~~
### Test the chain and handler separately

MockMvc drives Servlet request handling in process. Use webAppContextSetup with springSecurity() and verify the matching chain. A seeded user verifies the chain's treatment of the supplied identity. It does not prove credential verification. Use CSRF fixtures where required to isolate other checks. [Spring MVC Test](https://docs.spring.io/spring-framework/reference/7.0/testing/mockmvc.html).

~~~passage
study-mvc-401
~~~
### Assert the configured authentication entry point

A missing identity on a protected route can reach a Basic entry point when earlier checks pass. This fixture sends 401 with a Basic challenge. Other entry points may redirect. Verify challenge, safe body and absence of protected writes rather than assuming all denied requests are 401.

## Build role and permission pairs

~~~mission
build-endpoint-authority-matrix
~~~

~~~passage
study-mvc-roles
~~~
### Cover the role and its near miss

With the default prefix, hasRole EDITOR checks ROLE_EDITOR. Verify both a matching role and a fixture with only literal EDITOR. Avoid broad admin fixtures for normal role coverage.

~~~passage
study-mvc-permission
~~~
### Check exact route permissions

An editor role does not imply report:write unless the policy explicitly maps it. Test the exact write authority and a plausible caller without it. Run against the intended method and matching rule rather than assuming the same outcome on every path.

## Test real organizational decisions

~~~mission
test-organizational-scope
~~~

~~~passage
study-mvc-owner
~~~
### Keep authority fixed and vary ownership

Two test identities can have the same route permission while only one owns the target. Keep the policy implementation real and control the stored relationship. Assert one write for the owner and no writes for the non-owner.

~~~passage
study-mvc-manager
~~~
### Test boundaries of the assigned team

Verify a manager with the correct permission inside and outside the assigned team. Manager status alone is not a global bypass. Test the authoritative relationship used by the service and avoid using a request field as the source of scope.

~~~passage
study-mvc-admin
~~~
### Treat administrator behavior as an explicit rule

In the fixture the administrator may act across both known teams and still requires the write permission. Test allowed override and independently cover requirements that continue to apply. Avoid interpreting any role name as an automatic exemption from all policies.

## Inspect the entire public error contract

~~~mission
inspect-endpoint-error-evidence
~~~

~~~passage
study-mvc-errors
~~~
### Assert response and the protected effect

Check the HTTP status, applicable authentication challenge, content type and approved problem shape. Include a negative assertion for disallowed fields. Implement the contract in the intended entry point or handler. The offline example uses actual Spring MVC and Spring Security with seeded identities, a map substituting stored relationships and a counter for writes. Its JSON is exact by fixture design. For production contracts, prefer field assertions and absence checks over order-dependent string equality. Test persistent state separately in isolated PostgreSQL.

~~~java
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

class EndpointEvidence {
    private static final String PROBLEM =
            "{\"type\":\"urn:fixture:authentication-required\",\"status\":401}";

    public static void main(String[] args) throws Exception {
        try (var context = new AnnotationConfigWebApplicationContext()) {
            context.setServletContext(new MockServletContext());
            context.register(Fixture.class);
            context.refresh();
            var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
            var writes = context.getBean(AtomicInteger.class);

            mvc.perform(get("/health")).andExpect(result ->
                    assertEquals(200, result.getResponse().getStatus()));
            mvc.perform(get("/editor").with(user("editor").roles("EDITOR"))).andExpect(result ->
                    assertEquals(200, result.getResponse().getStatus()));
            mvc.perform(get("/editor").with(user("editor")
                    .authorities(new SimpleGrantedAuthority("EDITOR")))).andExpect(result ->
                    assertEquals(403, result.getResponse().getStatus()));

            mvc.perform(post("/reports/north").with(csrf())).andExpect(result -> {
                var response = result.getResponse();
                assertEquals(401, response.getStatus());
                assertEquals("Basic realm=\"reports\"", response.getHeader("WWW-Authenticate"));
                assertEquals("application/problem+json", response.getContentType());
                assertEquals(PROBLEM, response.getContentAsString());
            });
            mvc.perform(post("/reports/north").with(csrf()).with(user("owner")))
                    .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
            mvc.perform(post("/reports/north").with(csrf()).with(writer("outsider")))
                    .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
            mvc.perform(post("/reports/south").with(csrf()).with(writer("manager")))
                    .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
            assertEquals(0, writes.get());

            mvc.perform(post("/reports/north").with(csrf()).with(writer("owner")))
                    .andExpect(result -> assertEquals(204, result.getResponse().getStatus()));
            mvc.perform(post("/reports/north").with(csrf()).with(writer("manager")))
                    .andExpect(result -> assertEquals(204, result.getResponse().getStatus()));
            mvc.perform(post("/reports/south").with(csrf()).with(writer("administrator")))
                    .andExpect(result -> assertEquals(204, result.getResponse().getStatus()));
            assertEquals(3, writes.get());
        }
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor writer(String name) {
        return user(name).authorities(new SimpleGrantedAuthority("report:write"));
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    static class Fixture {
        @Bean
        SecurityFilterChain endpoints(HttpSecurity http) throws Exception {
            return http.authorizeHttpRequests(rules -> rules
                    .requestMatchers(HttpMethod.GET, "/health").permitAll()
                    .requestMatchers(HttpMethod.GET, "/editor").hasRole("EDITOR")
                    .requestMatchers(HttpMethod.POST, "/reports/*").hasAuthority("report:write")
                    .anyRequest().denyAll())
                    .exceptionHandling(errors -> errors.authenticationEntryPoint((req, res, failure) -> {
                        res.setStatus(401);
                        res.setHeader("WWW-Authenticate", "Basic realm=\"reports\"");
                        res.setContentType("application/problem+json");
                        res.getWriter().write(PROBLEM);
                    })).build();
        }
        @Bean AtomicInteger writes() { return new AtomicInteger(); }
        @Bean ReportController reportController(AtomicInteger writes) { return new ReportController(writes); }
    }

    @RestController
    static class ReportController {
        private final AtomicInteger writes;
        private final Map<String, String> owners = Map.of("north", "owner", "south", "other");
        ReportController(AtomicInteger writes) { this.writes = writes; }
        @GetMapping({"/health", "/editor"}) String read() { return "fixture"; }

        @PostMapping("/reports/{team}")
        ResponseEntity<Void> update(@PathVariable("team") String team, Authentication actor) {
            String name = actor.getName();
            if (!owners.containsKey(team)
                    || !(name.equals(owners.get(team))
                    || (name.equals("manager") && team.equals("north"))
                    || name.equals("administrator"))) {
                throw new AccessDeniedException("Denied by fixture scope");
            }
            writes.incrementAndGet();
            return ResponseEntity.noContent().build();
        }
    }
}
~~~

## Reconstruct missing regression evidence

~~~mission
repair-endpoint-regression
~~~

~~~passage
study-mvc-403
~~~
### Detect a denied action that still writes

An authenticated caller with insufficient authority receives 403 in this contract. A domain scope failure also receives 403, but the controller can be reached in that case. Isolate CSRF by supplying valid proof. Assert which guard was exercised and inspect protected state. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5). Add anonymous, wrong-team and no-write checks when an allowed-owner test passes by itself. Keep real policy in the test if the claim concerns organizational scope. Continue to Assessment after the regression review.
