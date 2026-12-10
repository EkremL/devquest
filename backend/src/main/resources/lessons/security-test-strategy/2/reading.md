## Inspect which components a test runs

~~~mission
compare-assertion-survival
~~~

~~~passage
study-test-unit
~~~
### Test a policy directly when its logic is the claim

A unit test isolates a decision and its direct dependencies. A fake headless service can prove an input or call contract but supplies no evidence about servlet dispatch or database enforcement.

~~~passage
study-test-slice
~~~
### Load the smallest useful part of the application

A slice loads a selected framework boundary. Inspect the active configuration and mocked dependencies so the claim matches what actually executes.

~~~passage
study-test-integration
~~~
### Use real collaborators for cross-component claims

Integration verifies interactions across real configured boundaries, such as the repository, database schema and transaction. Use isolated data and observe committed effects.

## Find the security behavior a green test skipped

~~~mission
detect-missing-auth-evidence
~~~

~~~passage
study-test-mockmvc
~~~
### Inspect the configured chain and identity source

MockMvc exercises the Servlet MVC layer without a network listener. Include the intended Spring Security filter chain and check the reached boundary. An injected principal skips credential authentication.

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

Prove legitimate access and its intended effect. A suite that only expects refusals can pass while every normal request is blocked.

~~~passage
study-test-negative
~~~
### Exercise each expected reason for rejection

Change one meaningful condition at a time. Assert the response, deciding mechanism where useful and unchanged protected state.

~~~passage
study-test-abuse-case
~~~
### Test defensive invariants with controlled fixtures

Choose a controlled regression that matches the threat model, such as a write outside the trusted scope. Keep cases fictional and check the expected refusal and absence of mutation.

## Review fixture and diagnostic boundaries

~~~mission
inspect-isolated-test-fixtures
~~~

~~~passage
study-test-data
~~~
### Make tests safe to repeat

Use disposable identities and scoped fixtures. Never depend on production accounts, credentials or personal records. Verify isolation and cleanup across reruns.

## Choose a release evidence plan

~~~mission
assemble-security-evidence-plan
~~~

~~~passage
study-test-e2e
~~~
### Check a realistic client journey and state its substitutions

End-to-end evidence includes deployment or client boundaries absent from a slice. Keep a small set for application-critical behavior, using narrower checks for fast diagnosis.
