## Repair the route policy

~~~mission
repair-request-policy
~~~

~~~passage
study-cfg-fallback
~~~
### Protect routes without relying on implicit behavior

A SecurityFilterChain must first cover the request. Inside that chain, explicitly end a deliberately enumerated policy with anyRequest().denyAll(). In Spring Security 7.1 the request-matcher authorization manager denies if no mapping matches. That behavior differs from an unmatched security chain. Test an unknown route and check the selected chain rather than inferring policy from a single 403.

~~~passage
study-cfg-match-order
~~~
### Keep narrow rules ahead of wider matches

authorizeHttpRequests considers the first matching entry. A broad deny before the intended GET blocks a valid reviewer. Move the narrow matcher earlier, keep its authority requirement, and verify that adjacent routes remain denied. [Request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

~~~passage
study-cfg-role-prefix
~~~
### Translate roles at the trusted boundary

The default hasRole expression adds ROLE_ to its argument. A policy requiring hasRole("REVIEWER") expects ROLE_REVIEWER under the default prefix. hasAuthority checks an exact string. Prefer an explicit mapping owned by the server. Do not translate arbitrary input into a granted role.

## Restore the verified context

~~~mission
restore-verified-context
~~~

~~~passage
study-cfg-filter-position
~~~
### Place context establishment before its consumer

Inspect the active chain and dispatch. The authentication step must finish before the relevant authorization check. A filter registered in the servlet container and again in the security chain can run unexpectedly. Keep the responsibility in one registration and assert observed order. [Servlet security](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

~~~passage
study-cfg-context-missing
~~~
### Verify the context handoff

A successful AuthenticationManager call yields the trusted authentication. A custom integration must correctly put it in the active SecurityContext for that request. Cross-request persistence is separate and depends on the configured repository and policy. Use supported authentication mechanisms and test absence as well as success.

~~~passage
study-cfg-context-validation
~~~
### Reject unverified identity

An Authentication object can represent input to verification, anonymous identity or a verified result. Constructing or reading an object cannot establish trust. Require successful verification before creating the trusted context and derive authority from approved server-side inputs. Test that rejected evidence never results in an authenticated principal.

## Inspect credential configuration

~~~mission
inspect-credential-configuration
~~~

~~~passage
study-cfg-password
~~~
### Match the stored password representation

A DelegatingPasswordEncoder selects the verifier by the stored identifier. BCrypt uses a salt, so comparing two independently generated encodings is wrong. Use matches, retain the approved legacy verifier during a planned migration, and handle malformed representations separately from genuine mismatches. [Password storage](https://docs.spring.io/spring-security/reference/7.1/features/authentication/password-storage.html)

~~~passage
study-cfg-key
~~~
### Check format, type and trusted key independently

Base64 converts bytes to text. It provides neither encryption nor identity assurance. A certificate and an X.509 SubjectPublicKeyInfo public-key structure have distinct parsers. Identify the approved algorithm and trust source first. The executable Java 25 and Spring Security 7.1.0 fixture verifies a BCrypt match and mismatch, an ephemeral RSA public-key round trip and a wrong key format. Its in-process MockMvc checks exercise a scoped role, fallback, 401 challenge handler, CSRF boundary and controller reachability. It uses synthetic identities and no live services.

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

Parsing JWT claims yields untrusted data. A configured JWT resource server verifies signatures and applies validators for expected issuer, time constraints and intended audience as appropriate. Trust inputs come from the configured verifier, not token-driven configuration. A validated claim can then be mapped to authority by an explicit policy. [JWT resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Review the browser policy

~~~mission
review-browser-contract
~~~

~~~passage
study-cfg-csrf
~~~
### Retain CSRF protection for ambient credentials

If the browser automatically attaches a session cookie, assess the state-changing request independently of its origin controls. For this editor, retain CSRF protection and test matching requests with and without proof. A bearer-only application with explicit header transport needs its own threat analysis. [CSRF](https://docs.spring.io/spring-security/reference/7.1/servlet/exploits/csrf.html)

~~~passage
study-cfg-cors
~~~
### Scope browser access deliberately

Approve only the origins, methods and header names that the browser workflow needs. Credentialed cross-origin requests require precise configuration. CORS governs browser behavior and preflight decisions. The server still needs authorization on the actual operation. [CORS](https://docs.spring.io/spring-security/reference/7.1/servlet/integrations/cors.html)

## Verify the patched release

~~~mission
verify-configuration-repair
~~~

~~~passage
study-cfg-status
~~~
### Assert the public failure contract

In this API, no valid identity requires a 401 and challenge from the configured AuthenticationEntryPoint. A verified principal denied by policy gets 403 from the AccessDeniedHandler. An authentication filter or CsrfFilter may terminate earlier by its own failure path. Confirm both the HTTP contract and the absence of protected controller effects.
