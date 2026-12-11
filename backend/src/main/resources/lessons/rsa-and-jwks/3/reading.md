## Verify signed evidence

~~~mission
operate-independent-jwk-caches
~~~

~~~passage
study-jw-rsa
~~~
### Split private and public RSA material

RSA gives the issuer a private signing key and consumers a public verification key. The public key does not supply signing capability.

~~~passage
study-jw-sign
~~~
### Sign the defined representation

The issuer signs with its approved private key and algorithm. A new key requires an explicit publication and activation plan.

~~~passage
study-jw-verify
~~~
### Verify a cryptographic result before evaluating claims

The validator checks the signature using a trusted public key and the configured algorithm. It separately validates issuer, time and recipient.

## Inspect the public key set

~~~mission
qualify-trusted-jwk-candidate
~~~

~~~passage
study-jw-jwk
~~~
### Read a JWK as one public key representation

A JSON Web Key represents key material and related metadata. Distribute only the public RSA parameters and appropriate metadata for verification.

~~~passage
study-jw-set
~~~
### Read a JWK Set as a collection

A JWKS bundles the currently published keys. The set can include several candidates during overlap. Consumers keep the configured issuer and algorithm policy.

~~~passage
study-jw-endpoint
~~~
### Configure the endpoint as a trust input

Use an authenticated, preconfigured key source for the issuer. The request’s credential does not establish a new source of trust.

~~~passage
study-jw-kid
~~~
### Treat kid as a lookup hint

A key identifier selects candidates within a trusted namespace. Compare issuer, approved algorithm and intended use before considering the actual signature.

## Trace a key lookup

~~~mission
verify-rsa-evidence
~~~

~~~passage
study-jw-cache
~~~
### Specify what a cached set can establish

Each verifier stores a local snapshot with its own fetch time and deadline. A newer publication does not automatically replace either cached set. A miss may fetch the configured source under the chosen library policy.

~~~passage
study-jw-unknown
~~~
### Withhold verification on unknown keys

An unfamiliar selector may trigger an approved refresh depending on configuration. With no eligible trusted key, withhold acceptance and observe the distinction from an unavailable endpoint.

## Schedule key overlap

~~~mission
schedule-key-overlap
~~~

~~~passage
study-jw-rotation
~~~
### Publish, switch, overlap, retire

Prepublish and verify the new public key, switch signing, then retire the old key after the expected acceptance interval. State any emergency revocation exception explicitly.

## Resolve a key-availability incident

~~~mission
stage-key-publication-window
~~~

~~~passage
study-jw-availability
~~~
### Measure cold and warm availability with the real adapter

A warm consumer can continue with usable cached material during an outage. A cold instance needs a successful approved fetch. Cache lifetime, signature eligibility and grant expiration are separate facts.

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
