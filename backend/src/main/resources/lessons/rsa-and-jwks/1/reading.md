## Verify signed evidence

~~~mission
verify-rsa-evidence
~~~

~~~passage
study-jw-rsa
~~~
### Split private and public RSA material

An RSA key pair has distinct public and private material. A verification-only consumer can check approved signatures with the public part without holding the signing capability. The private key stays with the issuer. [JWA RSA algorithms](https://www.rfc-editor.org/rfc/rfc7518.html)

~~~passage
study-jw-sign
~~~
### Sign the defined representation

In an RSA-signed JWS, the private key signs the defined signing input, including the protected header and payload in compact serialization. Signing protects authenticity and integrity. A JWS does not hide the claims. [JWS](https://www.rfc-editor.org/rfc/rfc7515.html)

~~~passage
study-jw-verify
~~~
### Verify a cryptographic result before evaluating claims

Use the configured signature algorithm and matching public key. A different message or verification key must fail the controlled check. A signature pass establishes integrity under that key, while issuer, audience, expiration and application permission remain separate decisions.

## Inspect the public key set

~~~mission
inspect-public-key-set
~~~

~~~passage
study-jw-jwk
~~~
### Read a JWK as one public key representation

A JWK represents a cryptographic key using JSON fields. This RSA public profile has kty, modulus n and exponent e. Selection metadata can include kid, alg, and use. Never publish private RSA parameters. [JWK](https://www.rfc-editor.org/rfc/rfc7517.html)

~~~passage
study-jw-set
~~~
### Read a JWK Set as a collection

A JWK Set holds key entries in the keys array. A controlled rotation temporarily publishes both public verification keys. Filtering by type, purpose, algorithm and identifier produces eligible candidates, while signature verification decides whether the signed data matches an eligible key.

~~~passage
study-jw-endpoint
~~~
### Configure the endpoint as a trust input

The JWKS endpoint exposes verification material. Configure an approved HTTPS endpoint and its association with the expected issuer. A token must not choose a trust endpoint. Keep timeouts and retry policy explicit. Discovery is a separate delivery mechanism and can add an availability dependency.

~~~passage
study-jw-kid
~~~
### Treat kid as a lookup hint

The token header key ID is untrusted until verification has succeeded. It helps find a candidate inside the already trusted key set. It cannot authorize a key, establish issuer identity, or change the accepted algorithm policy. [JWT best current practice](https://www.rfc-editor.org/rfc/rfc8725.html)

## Trace a key lookup

~~~mission
trace-key-cache
~~~

~~~passage
study-jw-cache
~~~
### Specify what a cached set can establish

Our browser model uses an eligible fresh hit without retrieval and allows one refresh from the trusted endpoint after a miss or stale set. Real cache retention and refresh behavior depend on the selected decoder and cache settings. A warm verifier with matching material and a cold verifier can differ during the same outage.

~~~passage
study-jw-unknown
~~~
### Withhold verification on unknown keys

If approved refresh cannot supply an eligible key, reject or withhold verification. Record a sanitized key-selection category and investigate publication, the configured source and rollout order. Avoid treating every miss as evidence of the same fault.

## Schedule key overlap

~~~mission
schedule-key-overlap
~~~

~~~passage
study-jw-rotation
~~~
### Publish, switch, overlap, retire

Publish the new verification key and allow for acquisition before activating the signer. Retain the previous public key until earlier tokens can no longer be accepted under your clock and lifetime policy. Removing a public key at the source does not instantly evict all cached copies. An emergency response for compromised keys has different priorities and may invalidate otherwise timely grants.

## Resolve a key-availability incident

~~~mission
review-key-incident
~~~

~~~passage
study-jw-availability
~~~
### Measure cold and warm availability with the real adapter

The Java 25 example runs JCA RSA on generated fixture keys and Spring Security 7.1.0 NimbusJwtDecoder with an in-process HTTP mock, so no network or external issuer is used. The overlap fixture verifies both generations. A cold retired snapshot refuses the old key. A cold endpoint outage blocks verification. The warm matching case uses the set already fetched. The example does not claim cache TTL, refresh-ahead behavior, DNS/TLS behavior, or cache eviction in a deployed cluster. [Spring Security resource-server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~java
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.*;
import com.nimbusds.jwt.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class JwkRotationEvidence {
    static final String ISSUER = "https://auth.example.test";
    static final String KEY_URI = ISSUER + "/keys";
    static final Instant NOW = Instant.parse("2031-01-01T00:00:00Z");

    static RSAKey publicKey(KeyPair pair, String id) {
        return new RSAKey.Builder((RSAPublicKey) pair.getPublic()).keyID(id)
                .keyUse(KeyUse.SIGNATURE).algorithm(JWSAlgorithm.RS256).build();
    }

    static String grant(KeyPair pair, String id, String audience) throws JOSEException {
        var token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(id).build(),
                new JWTClaimsSet.Builder().issuer(ISSUER).audience(audience).subject("report-fixture")
                        .expirationTime(Date.from(NOW.plusSeconds(30))).build());
        token.sign(new RSASSASigner(pair.getPrivate()));
        return token.serialize();
    }

    record DecoderFixture(NimbusJwtDecoder decoder, MockRestServiceServer endpoint) {
        static DecoderFixture create() {
            var http = new RestTemplate();
            var endpoint = MockRestServiceServer.bindTo(http).build();
            var decoder = NimbusJwtDecoder.withJwkSetUri(KEY_URI)
                    .jwsAlgorithm(SignatureAlgorithm.RS256).restOperations(http).build();
            OAuth2TokenValidator<Jwt> time = jwt -> jwt.getExpiresAt() != null && NOW.isBefore(jwt.getExpiresAt())
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
            decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(time, new JwtIssuerValidator(ISSUER),
                    new JwtClaimValidator<List<String>>("aud", aud -> aud != null && aud.contains("reports"))));
            return new DecoderFixture(decoder, endpoint);
        }
    }

    static byte[] bytes(String value) { return value.getBytes(StandardCharsets.UTF_8); }

    public static void main(String[] args) throws Exception {
        var keys = KeyPairGenerator.getInstance("RSA");
        keys.initialize(2048);
        var first = keys.generateKeyPair();
        var second = keys.generateKeyPair();
        var operation = Signature.getInstance("SHA256withRSA");
        operation.initSign(first.getPrivate());
        operation.update(bytes("fixture-original"));
        byte[] proof = operation.sign();

        operation.initVerify(first.getPublic());
        operation.update(bytes("fixture-original"));
        assertTrue(operation.verify(proof));
        operation.initVerify(first.getPublic());
        operation.update(bytes("fixture-different"));
        assertFalse(operation.verify(proof));
        operation.initVerify(second.getPublic());
        operation.update(bytes("fixture-original"));
        assertFalse(operation.verify(proof));

        var r1 = publicKey(first, "reports-r1");
        var r2 = publicKey(second, "reports-r2");
        assertFalse(r1.isPrivate());
        assertFalse(r2.isPrivate());
        var overlap = new JWKSet(List.of(r1, r2)).toString();
        var oldGrant = grant(first, r1.getKeyID(), "reports");
        var newGrant = grant(second, r2.getKeyID(), "reports");

        var ready = DecoderFixture.create();
        ready.endpoint.expect(requestTo(KEY_URI)).andRespond(withSuccess(overlap, MediaType.APPLICATION_JSON));
        assertEquals("report-fixture", ready.decoder.decode(oldGrant).getSubject());
        assertEquals("report-fixture", ready.decoder.decode(newGrant).getSubject());
        assertThrows(JwtException.class, () -> ready.decoder.decode(grant(second, r2.getKeyID(), "archive")));
        // The second known-key decode and signed wrong-audience case used the warm set.
        ready.endpoint.verify();

        var retired = DecoderFixture.create();
        retired.endpoint.expect(ExpectedCount.between(1, 2), requestTo(KEY_URI))
                .andRespond(withSuccess(new JWKSet(r2).toString(), MediaType.APPLICATION_JSON));
        assertThrows(JwtException.class, () -> retired.decoder.decode(oldGrant));
        assertEquals("report-fixture", retired.decoder.decode(newGrant).getSubject());
        retired.endpoint.verify();

        var offline = DecoderFixture.create();
        offline.endpoint.expect(ExpectedCount.between(1, 2), requestTo(KEY_URI))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));
        assertThrows(JwtException.class, () -> offline.decoder.decode(newGrant));
        offline.endpoint.verify();
    }
}
~~~
