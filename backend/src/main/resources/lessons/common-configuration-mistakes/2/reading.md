## Repair the route policy

~~~mission
stage-protected-configuration-revision
~~~

~~~passage
study-cfg-fallback
~~~
### Protect routes without relying on implicit behavior

Review explicit fallback behavior in every selected chain. An unclassified route should receive the intended fail-closed decision, while known public routes preserve their contract.

~~~passage
study-cfg-match-order
~~~
### Keep narrow rules ahead of wider matches

The first matching rule wins within the active chain. Evaluate the actual request against the rule table, keeping narrow rules ahead of broad fallbacks.

~~~passage
study-cfg-role-prefix
~~~
### Translate roles at the trusted boundary

Compare the exact granted authority with the configured predicate. hasRole applies the applicable prefix convention; hasAuthority compares a specific capability string.

## Restore the verified context

~~~mission
restore-verified-context
~~~

~~~passage
study-cfg-filter-position
~~~
### Place context establishment before its consumer

Place the filter relative to a known reached stage. Verify the selected chain and observe failures before and after placement without weakening the real policy.

~~~passage
study-cfg-context-missing
~~~
### Verify the context handoff

Inspect where verified identity should reach the context and which request needs it. Verify success and an unestablished identity at the same operation.

~~~passage
study-cfg-context-validation
~~~
### Reject unverified identity

Only trusted verified authentication should populate the security context. Building a principal from unvalidated input invalidates later policy evidence.

## Inspect credential configuration

~~~mission
inspect-credential-configuration
~~~

~~~passage
study-cfg-password
~~~
### Match the stored password representation

Use a compatible encoder and stored representation. Check appropriate matching behavior with safe fixtures and plan any storage migration explicitly.

~~~passage
study-cfg-key
~~~
### Check format, type and trusted key independently

Verify the source and encoding contract for trusted cryptographic material. Confirm that the actual decoder resolves the expected key for the configured algorithm.

~~~java
import jakarta.servlet.Filter;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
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

class ConfigurationRepairEvidence {
    public static void main(String[] args) throws Exception {
        verifyFixtures();
        try (var context = new AnnotationConfigWebApplicationContext()) {
            context.setServletContext(new MockServletContext());
            context.register(Fixture.class);
            context.refresh();
            var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
            var reader = user("fixture").authorities(new SimpleGrantedAuthority("ROLE_REVIEWER"));
            mvc.perform(get("/api/reports")).andExpect(status().isUnauthorized())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/api/reports").with(user("fixture").roles("VIEWER")))
                    .andExpect(status().isForbidden()).andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/api/reports").with(reader)).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            mvc.perform(get("/api/unmapped").with(reader)).andExpect(status().isForbidden());
            mvc.perform(get("/health")).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "fallback"));
            mvc.perform(post("/api/reports").with(reader)).andExpect(status().isForbidden())
                    .andExpect(header().doesNotExist("X-Fixture-Chain"));
            mvc.perform(post("/api/reports").with(reader).with(csrf())).andExpect(status().isOk())
                    .andExpect(header().string("X-Fixture-Chain", "api"));
            assertEquals(2, context.getBean(Reports.class).calls);
        }
    }

    static void verifyFixtures() throws Exception {
        var passwords = PasswordEncoderFactories.createDelegatingPasswordEncoder();
        String stored = passwords.encode("fixture-only");
        assertEquals(true, passwords.matches("fixture-only", stored));
        assertEquals(false, passwords.matches("a-different-fixture", stored));
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var key = generator.generateKeyPair().getPublic();
        var text = Base64.getEncoder().encodeToString(key.getEncoded());
        var recovered = KeyFactory.getInstance("RSA")
                .generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(text)));
        assertEquals(key, recovered);
        org.junit.jupiter.api.Assertions.assertThrows(java.security.spec.InvalidKeySpecException.class,
                () -> KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(new byte[16])));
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
                            .requestMatchers("/api/reports").hasRole("REVIEWER")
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

~~~passage
study-cfg-jwt
~~~
### Use claims only after verification

Decode for structure and independently verify signature and required claims before trusting an identity. The resource policy remains a distinct decision.

## Review the browser policy

~~~mission
review-browser-contract
~~~

~~~passage
study-cfg-csrf
~~~
### Retain CSRF protection for ambient credentials

Inventory ambient credentials and state-changing routes before changing the protection. Prove intended browser behavior and missing-proof refusal under the chosen policy.

~~~passage
study-cfg-cors
~~~
### Scope browser access deliberately

Limit browser-sharing policy to the required origins and request properties. A working CORS policy cannot grant identity or resource permission.

## Verify the patched release

~~~mission
verify-candidate-regression-boundaries
~~~

~~~passage
study-cfg-status
~~~
### Assert the public failure contract

Test the configured entry point and access-denied handling against matching causes. Confirm that the response reveals only the intended public evidence.
