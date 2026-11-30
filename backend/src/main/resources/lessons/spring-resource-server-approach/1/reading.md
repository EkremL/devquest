## Wire a JWT resource server

~~~mission
wire-resource-server
~~~

~~~passage
study-resource-starter
~~~
### OAuth2 Resource Server starter

Spring Boot 4.1 supplies spring-boot-starter-security-oauth2-resource-server. JWT verification uses Spring Security's Resource Server and JOSE support. DevQuest only illustrates this configuration. [Boot starter catalog](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

~~~passage
study-resource-decoder
~~~
### `JwtDecoder`

A configured JwtDecoder verifies the cryptographic artifact using trusted issuer keys and applies claim validation. Choose the approved algorithm and trusted source. A JwtDecoder bean or explicit DSL decoder can replace auto-configured behavior, so review the resulting validators.

~~~passage
study-resource-bearer-chain
~~~
### Built-in bearer-token processing

In a Servlet resource server, bearer authentication resolves the configured carrier, delegates to an authentication manager and provider, and populates the request context on success. Missing evidence can continue to authorization, while an invalid supplied token is rejected. The required components must be active in the selected chain. [Resource Server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

### Inspect the Servlet DSL boundary

This is a configuration excerpt for an application with the starter and an approved decoder. The matcher installs the rule for the example API. It does not configure DevQuest.

~~~java
http.authorizeHttpRequests(auth -> auth
    .requestMatchers("/tickets/**").hasAuthority("SCOPE_ticket:read")
    .anyRequest().denyAll())
    .oauth2ResourceServer(resource -> resource.jwt(Customizer.withDefaults()));
~~~

## Translate verified grants

~~~mission
map-resource-authorities
~~~

~~~passage
study-resource-converter
~~~
### JWT authentication converter

JwtAuthenticationConverter turns a verified Jwt into an authentication result. The default principal name normally uses sub. To read a custom permissions claim or change the prefix, configure JwtGrantedAuthoritiesConverter explicitly. The converter is after validation and should use only approved claims.

~~~passage
study-resource-authority
~~~
### Authority mapping

The default mapping uses scope or scp and adds SCOPE_. If you opt into another mapped vocabulary, the configured route needs the corresponding exact name. Keep resource ownership checks separate.

### Exercise exact authority names without a server

This offline example uses Spring Security 7.1.0's authority type to test the route contract. It receives fictional scopes that have already been verified and models the prefix only.

~~~java
import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class ResourceAuthorityExample {
    static List<SimpleGrantedAuthority> map(List<String> scopes) {
        return scopes.stream().distinct()
            .map(scope -> new SimpleGrantedAuthority("SCOPE_" + scope)).toList();
    }

    public static void main(String[] args) {
        var granted = map(List.of("ticket:read", "ticket:read"));
        if (granted.size() != 1 || !granted.contains(new SimpleGrantedAuthority("SCOPE_ticket:read"))
                || granted.contains(new SimpleGrantedAuthority("ticket:read"))
                || !map(List.of()).isEmpty()) {
            throw new AssertionError("Unexpected authority contract");
        }
    }
}
~~~

## Test the wire contract

~~~mission
audit-resource-rejections
~~~

~~~passage
study-resource-errors
~~~
### Standard error behavior

For the protected Bearer-only fixture, missing evidence receives a 401 challenge, invalid credentials produce 401 with a bearer error, and authenticated denial produces 403. Exact challenge metadata depends on the configured entry point and access-denied handler. Keep secrets and diagnostic exception details out of public responses. [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html#section-3)

~~~passage
study-resource-validators
~~~
### Custom validators

Compose application-specific audience and required-claim checks with issuer and time validation. Replacing a decoder's validator with only a custom predicate may discard earlier checks. Signature verification remains part of decoder configuration. Keep policy tests separate from endpoint authorization.

## Compare who owns every transition

~~~mission
compare-resource-owners
~~~

~~~passage
study-resource-comparison
~~~
### Comparing built-in support with a custom filter

Built-in Resource Server includes bearer extraction, authentication handoff and mechanism error integration. A custom filter owns ordering, dispatch, failure, context and operational behavior. Choose customization only to solve a documented need. Keep one credential-mechanism owner per route.

## Approve this resource server

~~~mission
release-resource-defaults
~~~

~~~passage
study-resource-defaults
~~~
### Choosing production-oriented defaults

Pin the issuer, intended audience and approved algorithms for the token profile. Use trusted key material, exact protected routes and explicit policy tests. Test key availability and rotation, avoid logging tokens, and set service timeouts and operational diagnostics deliberately.

~~~passage
study-resource-reuse
~~~
### Avoiding unnecessary custom security code

Configure the framework resolver, decoder, converter and failure handlers when those components cover the need. Avoid adding a second parser, signature implementation or authentication owner. Retain a documented testable boundary when a genuine exception calls for custom behavior.
