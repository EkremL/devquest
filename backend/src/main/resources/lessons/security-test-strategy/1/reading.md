## Inspect which components a test runs

~~~mission
explore-security-test-boundaries
~~~

~~~passage
study-test-unit
~~~
### Test a policy directly when its logic is the claim

Start from 7.10's layered report write. A unit test can exercise an ownership rule with a writer, a viewer and an in-memory collaborator. It is fast and gives clear feedback about the policy logic. A passing unit test offers no direct evidence about HTTP matcher selection, the filter chain, actual credentials, or the database engine. Name the assertion and its boundary.

~~~passage
study-test-slice
~~~
### Load the smallest useful part of the application

A slice configures a focused set of framework components. Spring Boot's @WebMvcTest targets MVC and replaces collaborators as needed. A slice may auto-configure security where available. Inspect the actual configuration and filters before claiming coverage. The pictured slice explicitly excludes them so it can focus on routing and validation. [Spring Boot 4.1 application testing](https://docs.spring.io/spring-boot/4.1/reference/testing/spring-boot-applications.html).

~~~passage
study-test-integration
~~~
### Use real collaborators for cross-component claims

A real storage constraint, locking rule or serialization contract needs an appropriate integration setup. Load the intended application and an isolated PostgreSQL database with the right schema. An integration test can use MockMvc without opening an HTTP port. Spring Boot's default @SpringBootTest web mode is mock. A random-port setup uses a real server and separate client and server transactions. Verify which dependencies are real even in an integration test.

## Find the security behavior a green test skipped

~~~mission
detect-missing-auth-evidence
~~~

~~~passage
study-test-mockmvc
~~~
### Inspect the configured chain and identity source

MockMvc drives Spring MVC with mock Servlet requests. Configure Spring Security's MockMvc integration when the test needs the security chain. A request post-processor that supplies a user supports controlled authorization tests. It does not exercise verification of the credential that would establish the principal in production. Use separate integration tests with the actual configured verifier and controlled fixtures when that is the claim.

This Java 25 example starts an in-process MVC context with Spring Security 7.1.0. Spring Security's MockMvc integration and JUnit assertions exercise challenge, authorization and CSRF outcomes. The supplied identities bypass verification of credential material. The counter records handler reachability only. No database or HTTP server is started.

~~~java
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

class ReportSecurityEvidence {
    public static void main(String[] args) throws Exception {
        try (var context = new AnnotationConfigWebApplicationContext()) {
            context.setServletContext(new MockServletContext());
            context.register(TestWeb.class);
            context.refresh();
            var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
            var writes = context.getBean(AtomicInteger.class);
            var writer = user("writer-fixture")
                    .authorities(new SimpleGrantedAuthority("report:write"));

            mvc.perform(post("/reports").with(csrf())).andExpect(result -> {
                assertEquals(401, result.getResponse().getStatus());
                assertNotNull(result.getResponse().getHeader("WWW-Authenticate"));
            });
            mvc.perform(post("/reports").with(csrf()).with(user("viewer-fixture")))
                    .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
            mvc.perform(post("/reports").with(writer))
                    .andExpect(result -> assertEquals(403, result.getResponse().getStatus()));
            assertEquals(0, writes.get());

            mvc.perform(post("/reports").with(csrf()).with(writer)).andExpect(result -> {
                assertEquals(204, result.getResponse().getStatus());
                assertEquals("", result.getResponse().getContentAsString());
            });
            assertEquals(1, writes.get());
        }
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    static class TestWeb {
        @Bean
        SecurityFilterChain reportChain(HttpSecurity http) throws Exception {
            return http
                    .authorizeHttpRequests(rules -> rules
                            .requestMatchers(HttpMethod.POST, "/reports").hasAuthority("report:write")
                            .anyRequest().denyAll())
                    .httpBasic(Customizer.withDefaults())
                    .build();
        }

        @Bean
        UserDetailsService users() {
            return new InMemoryUserDetailsManager(User.withUsername("unused-fixture")
                    .password("{noop}unused-local-fixture").roles("FIXTURE").build());
        }

        @Bean
        AtomicInteger writes() {
            return new AtomicInteger();
        }

        @Bean
        ReportEndpoint reportEndpoint(AtomicInteger writes) {
            return new ReportEndpoint(writes);
        }
    }

    @RestController
    static class ReportEndpoint {
        private final AtomicInteger writes;

        ReportEndpoint(AtomicInteger writes) {
            this.writes = writes;
        }

        @PostMapping("/reports")
        ResponseEntity<Void> write() {
            writes.incrementAndGet();
            return ResponseEntity.noContent().build();
        }
    }
}
~~~

[Spring Security MockMvc integration](https://docs.spring.io/spring-security/reference/7.1/servlet/test/mockmvc/index.html). [Spring Framework MockMvc](https://docs.spring.io/spring-framework/reference/7.0/testing/mockmvc.html).

## Build a scenario matrix with observable assertions

~~~mission
verify-security-scenario-matrix
~~~

~~~passage
study-test-positive
~~~
### Verify the intended happy path actually succeeds

Use a precisely authorized fixture that can reach the business operation. Confirm the agreed status, approved response shape and the expected write. Positive coverage prevents a suite from passing merely because every request is rejected.

~~~passage
study-test-negative
~~~
### Exercise each expected reason for rejection

Examples include missing credentials, wrong workspace, and invalid data. The entry point and selected chain can affect status and challenge. Test 401, 403 and 400 under explicitly stated fixture contracts. Confirm safe details and unchanged protected state. Include controlled stubs only where they preserve the boundary under test.

~~~passage
study-test-abuse-case
~~~
### Test defensive invariants with controlled fixtures

Define which policy must hold under duplicate operations, unavailable authoritative state, or an already-expired session. A duplicate revision fixture should assert the documented response and no second durable write. Keep such regression tests isolated and bounded. The workbench compares requirements and sends no requests.

## Review fixture and diagnostic boundaries

~~~mission
inspect-isolated-test-fixtures
~~~

~~~passage
study-test-data
~~~
### Make tests safe to repeat

Use synthetic accounts, scoped fixture credentials and isolated databases. Keep test secrets out of versioned values and diagnostic output. Verify the target before starting, especially for parallel tests, cleanup, and migration checks. Use stable fixture relationships and a deliberate reset or rollback policy. Avoid copying personal records into test data. Redact request bodies, credentials and externally shared screenshots.

## Choose a release evidence plan

~~~mission
review-security-evidence-plan
~~~

~~~passage
study-test-e2e
~~~
### Check a realistic client journey and state its substitutions

A browser-driven end-to-end test can exercise routing, session behavior, response handling and a deployed interaction through its intended components. Keep the test environment isolated. Decide whether proxies, identity services, storage or third parties are real, substituted or out of scope. A representative end-to-end test is slower to diagnose than a targeted test and provides a complementary signal. Use lower layers for dense policy and boundary coverage. Check configured identity and deployment separately wherever your release claim needs them. Continue to the independent Assessment after reviewing the combined plan.
