## Trace a public and protected request

~~~mission
inspect-endpoint-response-and-effect
~~~

~~~passage
study-mvc-public
~~~
### Prove intended public access

Verify intended public reads without a principal. A successful public route does not establish that adjacent protected routes use the expected policy.

~~~passage
study-mvc-protected
~~~
### Test the chain and handler separately

Load the intended security filters, hold the request route fixed and compare allowed and refused callers. Check controller invocation or the durable effect when relevant.

~~~passage
study-mvc-401
~~~
### Assert the configured authentication entry point

An unestablished caller can receive the configured entry-point response. Assert the selected path, relevant challenge and safe public body for the chosen contract.

## Build role and permission pairs

~~~mission
build-endpoint-authority-matrix
~~~

~~~passage
study-mvc-roles
~~~
### Cover the role and its near miss

Exercise the application’s role names and exact Spring authority mapping. A role fixture helps construct the context and does not itself establish every required capability.

~~~passage
study-mvc-permission
~~~
### Check exact route permissions

Represent the individual capability required by the operation. Verify a role-shaped identity without that capability using the same request.

## Test real organizational decisions

~~~mission
test-organizational-scope
~~~

~~~passage
study-mvc-owner
~~~
### Keep authority fixed and vary ownership

Read ownership from trusted fixture state. Keep the authority fixed and compare the entitled owner with a peer who has the same capability.

~~~passage
study-mvc-manager
~~~
### Test boundaries of the assigned team

Use a current scoped relationship when testing a manager. Role presence alone cannot prove that this particular report belongs to the managed scope.

~~~passage
study-mvc-admin
~~~
### Treat administrator behavior as an explicit rule

Make any administrator override explicit and test its limits. A fixture can still require write capability and an appropriate policy path.

## Inspect the entire public error contract

~~~mission
inspect-endpoint-error-evidence
~~~

~~~passage
study-mvc-errors
~~~
### Assert response and the protected effect

Assert stable public status, error shape, relevant headers and a minimal body. Independently verify the effect of refused writes. Test the difference between the response and its origin.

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
assert-endpoint-scope-effects
~~~

~~~passage
study-mvc-403
~~~
### Detect a denied action that still writes

The same 403 can describe a request-integrity refusal or a denied authorization. Confirm the actual deciding component and absence of the protected effect.
