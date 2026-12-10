## Find the first rejected credential stage

~~~mission
inspect-jwt-verification-scope
~~~

~~~passage
study-jwt-missing
~~~
### Start with the configured resolver

Test an absent bearer credential at an endpoint that requires authentication. Confirm the expected entry point and verify that a credential parser or controller did not supply an unintended context.

~~~passage
study-jwt-scheme
~~~
### Separate unsupported schemes from malformed bearer values

Header scheme recognition and the later JWT decoder are different boundaries. Assert exact behavior for the configured resolver and selected route.

~~~passage
study-jwt-malformed
~~~
### Distinguish resolution and decoding

A bearer resolver can accept a credential-shaped header while the decoder rejects its representation. Use controlled fictional fixtures and check the layer that stopped.

~~~passage
study-jwt-signature
~~~
### Verify against explicitly trusted signing material

A running verifier must check trust material and algorithm policy. A synthetically installed Jwt principal skips signature verification. Keep real cryptographic evidence separate from controller and policy tests.

## Exercise strict timestamp and claim boundaries

~~~mission
verify-jwt-claim-matrix
~~~

~~~passage
study-jwt-expired
~~~
### Test exact expiry with a fixed clock

Use a fixed clock and explicit tolerance when checking expiration. A meaningful case demonstrates the acceptance boundary under that configuration rather than the machine’s current time.

~~~passage
study-jwt-not-before
~~~
### Exercise activation on each side of the cutoff

A future nbf can make a credential premature. Check the configured time tolerance and compare an eligible case with the same validator.

~~~passage
study-jwt-issuer
~~~
### Pin the issuer independently of signature

Validate the expected trusted issuer. Merely inspecting the issuer claim or accepting the same credential against every environment does not establish issuer policy.

~~~passage
study-jwt-required
~~~
### Treat workspace as an application requirement

Validate the required claims that support the resource contract. Representation or signature checks alone do not establish every application-specific claim condition.

## Separate supplied identity from cryptographic evidence

~~~mission
distinguish-jwt-test-boundaries
~~~

~~~passage
study-jwt-valid
~~~
### Use a positive fixture at each boundary

Keep a valid integration control. Missing or invalid authentication cases need distinct observations from a valid credential that lacks the requested authority.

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

Authorities follow an explicit conversion contract. A valid token can authenticate and still lack the permission needed for this resource. MockJwt tests can exercise that policy independently.

## Detect a missing validator in a passing suite

~~~mission
prove-complete-validator-evidence
~~~

~~~passage
study-jwt-audience
~~~
### Verify the intended recipient in the effective decoder

Require the intended recipient through the configured validator. Test both an appropriate audience and an unrelated fixture so removing the relevant check cannot leave the suite falsely green.
