## Find the first rejected credential stage

~~~mission
trace-bearer-resolution
~~~

~~~passage
study-jwt-missing
~~~
### Start with the configured resolver

Build on the JWT validation lessons and 8.3 test contexts. A resolver can return no candidate for a missing Authorization header. A protected route still requires authentication and ordinarily issues a Bearer challenge in this fixture. Verify the configured entry point and no protected effect. [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html).

~~~passage
study-jwt-scheme
~~~
### Separate unsupported schemes from malformed bearer values

Spring Security's default resolver ignores schemes it does not recognize as Bearer. Other configured mechanisms may still handle them. For a header that purports to carry Bearer but fails the resolver syntax, resolver failure is a separate case. Test the selected chain instead of assuming one status universally.

~~~passage
study-jwt-malformed
~~~
### Distinguish resolution and decoding

Header resolution provides a candidate string. A decoder must still parse the expected structure. Use a plain synthetic non-token fixture for negative coverage and assert no principal is established.

~~~passage
study-jwt-signature
~~~
### Verify against explicitly trusted signing material

Test with a trusted fixture key and a distinct verification key in an isolated decoder. Keep key purpose and allowed algorithm explicit. A parseable artifact supplies claims but the application must independently verify and validate them. [JWT security guidance](https://www.rfc-editor.org/rfc/rfc8725.html).

## Exercise strict timestamp and claim boundaries

~~~mission
verify-jwt-claim-matrix
~~~

~~~passage
study-jwt-expired
~~~
### Test exact expiry with a fixed clock

The fixture explicitly rejects at exp using now.isBefore(exp). Do not infer equality behavior from wording such as expired. Spring Security 7.1.0's JwtTimestampValidator uses an isAfter comparison after subtracting configured skew, so equality under zero skew is not rejected by that comparison. Choose and test a strict policy explicitly if required. [RFC 7519 expiry](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.4).

~~~passage
study-jwt-not-before
~~~
### Exercise activation on each side of the cutoff

The fixture rejects a future nbf and accepts equality. In production make clock skew explicit and test the configured tolerance with the same fixed clock.

~~~passage
study-jwt-issuer
~~~
### Pin the issuer independently of signature

Use the expected issuer defined by the application. A valid signature under a test key does not establish the configured issuer. Verify the decoder's effective validators.

~~~passage
study-jwt-required
~~~
### Treat workspace as an application requirement

The fixture requires a nonblank workspace and both timestamp claims. JWT does not universally require these claims. Assert missing and accepted values with other checks unchanged.

## Separate supplied identity from cryptographic evidence

~~~mission
distinguish-jwt-test-boundaries
~~~

~~~passage
study-jwt-valid
~~~
### Use a positive fixture at each boundary

MockMvc jwt() sets up an authentication fixture. It can measure authorization without proving bearer resolution, signature, timestamps or configured validators. Verify the actual decoder independently and use a separate in-process chain test if extraction-to-authorization wiring is the claim. The example runs a real resolver, Nimbus decoder, explicit validators and Spring's authority converter directly. Its two ephemeral keys and signed fixtures remain in memory. No requests are sent to a server and the example does not invoke a Servlet filter chain.

~~~java
import static org.junit.jupiter.api.Assertions.*;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.List;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;

class JwtEvidence {
    private static final String ISSUER = "https://issuer.example.test";
    private static final String AUDIENCE = "reports";
    private static final Instant NOW = Instant.parse("2031-01-01T00:00:00Z");

    public static void main(String[] args) throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var issuerKeys = generator.generateKeyPair();
        var unrelatedKeys = generator.generateKeyPair();
        var signer = new RSASSASigner(issuerKeys.getPrivate());
        var decoder = decoder((RSAPublicKey) issuerKeys.getPublic(),
                Clock.fixed(NOW, ZoneOffset.UTC));

        var resolver = new DefaultBearerTokenResolver();
        assertNull(resolver.resolve(new MockHttpServletRequest()));
        var unsupported = new MockHttpServletRequest();
        unsupported.addHeader("Authorization", "Fixture sample");
        assertNull(resolver.resolve(unsupported));

        var before = NOW.minusSeconds(1);
        var after = NOW.plusSeconds(1);
        var valid = signed(signer, ISSUER, AUDIENCE, NOW, after, true, "reports.write");
        var request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + valid);
        var decoded = decoder.decode(resolver.resolve(request));
        assertEquals("writer-fixture", decoded.getSubject());
        assertThrows(JwtException.class, () -> decoder.decode("unparseable-fixture"));
        var wrongTrust = decoder((RSAPublicKey) unrelatedKeys.getPublic(),
                Clock.fixed(NOW, ZoneOffset.UTC));
        assertThrows(JwtException.class, () -> wrongTrust.decode(valid));

        assertThrows(JwtException.class, () ->
                decoder.decode(signed(signer, ISSUER, AUDIENCE, before, NOW, true, "reports.write")));
        assertThrows(JwtException.class, () ->
                decoder.decode(signed(signer, ISSUER, AUDIENCE, after, NOW.plusSeconds(2), true, "reports.write")));
        assertThrows(JwtException.class, () ->
                decoder.decode(signed(signer, "https://other.example.test", AUDIENCE, before, after, true, "reports.write")));
        assertThrows(JwtException.class, () ->
                decoder.decode(signed(signer, ISSUER, "other-service", before, after, true, "reports.write")));
        assertThrows(JwtException.class, () ->
                decoder.decode(signed(signer, ISSUER, AUDIENCE, before, after, false, "reports.write")));

        var converter = new JwtAuthenticationConverter();
        var writer = converter.convert(decoded);
        var readToken = decoder.decode(
                signed(signer, ISSUER, AUDIENCE, NOW, after, true, "reports.read"));
        var reader = converter.convert(readToken);
        assertTrue(hasWriteAuthority(writer));
        assertFalse(hasWriteAuthority(reader));

        var permissions = new JwtGrantedAuthoritiesConverter();
        permissions.setAuthoritiesClaimName("permissions");
        var configured = new JwtAuthenticationConverter();
        configured.setJwtGrantedAuthoritiesConverter(permissions);
        assertTrue(hasWriteAuthority(configured.convert(readToken)));
    }

    private static boolean hasWriteAuthority(org.springframework.security.core.Authentication actor) {
        return actor.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("SCOPE_reports.write"));
    }

    private static NimbusJwtDecoder decoder(RSAPublicKey key, Clock clock) {
        var decoder = NimbusJwtDecoder.withPublicKey(key).build();
        OAuth2TokenValidator<Jwt> timestamps = jwt -> {
            Instant instant = clock.instant();
            boolean allowed = jwt.getExpiresAt() != null && instant.isBefore(jwt.getExpiresAt())
                    && jwt.getNotBefore() != null && !instant.isBefore(jwt.getNotBefore());
            return allowed ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        };
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                timestamps,
                new JwtIssuerValidator(ISSUER),
                new JwtClaimValidator<List<String>>("aud", aud -> aud != null && aud.contains(AUDIENCE)),
                new JwtClaimValidator<String>("workspace", value -> value != null && !value.isBlank())));
        return decoder;
    }

    private static String signed(RSASSASigner signer, String issuer, String audience,
                                 Instant start, Instant expiry, boolean workspace, String scope)
            throws Exception {
        var claims = new JWTClaimsSet.Builder().subject("writer-fixture").issuer(issuer)
                .audience(audience).notBeforeTime(Date.from(start)).expirationTime(Date.from(expiry))
                .claim("scope", scope).claim("permissions", List.of("reports.write"));
        if (workspace) {
            claims.claim("workspace", "North");
        }
        var token = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).type(JOSEObjectType.JWT).build(),
                claims.build());
        token.sign(signer);
        return token.serialize();
    }
}
~~~

[Spring Security Resource Server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html). [Spring Security MockMvc OAuth testing](https://docs.spring.io/spring-security/reference/7.1/servlet/test/mockmvc/oauth2.html).

## Trace accepted claims into an authorization decision

~~~mission
trace-jwt-authority-mapping
~~~

~~~passage
study-jwt-authority
~~~
### Check the converter and the route rule independently

Spring's default converter looks for scope or scp and adds SCOPE_. A different claim name needs explicit configuration. If the credential passes validation but conversion grants no matching authority, the illustrated authenticated request can be denied with 403. A required claim validation failure prevents authentication before authorization. Check both the default mapping and any customized mapping with representative accepted claims.

## Detect a missing validator in a passing suite

~~~mission
detect-jwt-validation-regression
~~~

~~~passage
study-jwt-audience
~~~
### Verify the intended recipient in the effective decoder

An audience list names intended recipients. If the configured API identity is missing, reject under the fixture policy even when issuer and signature are valid. Add a real decoder regression using an independently scoped issuer fixture, alongside a positive expected-audience case. A test using jwt() can keep the route check while leaving decoder configuration untested. Continue to Assessment after identifying both kinds of evidence.
