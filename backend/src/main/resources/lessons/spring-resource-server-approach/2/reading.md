## Wire a JWT resource server

~~~mission
close-resource-server-sockets
~~~

~~~passage
study-resource-starter
~~~
### OAuth2 Resource Server starter

Boot 4.1’s spring-boot-starter-security-oauth2-resource-server brings the receiver support. JWT decoding and verification need the JOSE component. Wire the configured receiver before testing the route. [Boot starter catalog](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

~~~passage
study-resource-decoder
~~~
### `JwtDecoder`

A configured JwtDecoder owns verification and claims validation. Selecting a custom decoder can replace bootstrapped behavior. Check its effective issuer, algorithm, key and validators.

~~~passage
study-resource-bearer-chain
~~~
### Built-in bearer-token processing

Follow the request through the selected chain. The configured bearer filter resolves evidence and delegates authentication. Missing evidence can continue to authorization. Invalid evidence stops the authentication path. [Resource Server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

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
align-resource-claim-gears
~~~

~~~passage
study-resource-converter
~~~
### JWT authentication converter

JwtAuthenticationConverter transforms an already validated Jwt. A custom JwtGrantedAuthoritiesConverter may select a different claim and prefix without changing the token integrity result.

~~~passage
study-resource-authority
~~~
### Authority mapping

The default converter commonly reads scope or scp and prefixes values with SCOPE_. Change the converter while leaving the existing route rule fixed. A verified caller can lose the exact required authority.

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

The protected fixture distinguishes the missing-credential 401, invalid-credential 401 with bearer error and authenticated 403. Entry point and denial handlers govern the exact wire contract. [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html#section-3)

~~~passage
study-resource-validators
~~~
### Custom validators

Retain issuer and timestamp policy when adding audience or claim-shape checks. Verification stays in the configured decoder. Endpoint authorization is a separate test.

## Compare who owns every transition

~~~mission
compare-resource-owners
~~~

~~~passage
study-resource-comparison
~~~
### Comparing built-in support with a custom filter

The built-in mechanism owns extraction, verification handoff and error integration. A separate custom filter adds dispatch, ordering, context and failure obligations.

## Approve this resource server

~~~mission
release-resource-defaults
~~~

~~~passage
study-resource-defaults
~~~
### Choosing production-oriented defaults

Pin issuer, audience and compatible algorithms. Test route selection, trusted material, rotation overlap and bounded failure responses. Keep tokens out of diagnostics.

~~~passage
study-resource-reuse
~~~
### Avoiding unnecessary custom security code

Configure the existing resolver, decoder, converter and response handlers where they meet the contract. Add custom ownership only for a documented, testable gap.
