## Follow the issued grant

~~~mission
qualify-independent-issuer-chambers
~~~

~~~passage
study-issue-service
~~~
### Assign issuance to Auth

The issuer signs an application grant after applying its own identity and issuance policy. An application request cannot rewrite the signed recipient or lifetime later.

## Compare signing custody

~~~mission
assemble-verifier-key-custody
~~~

~~~passage
study-issue-hmac
~~~
### Shared secrets carry both capabilities

HMAC uses shared secret material. A verifier with that material also has the key capability to produce authentication codes; consider the wider custody boundary.

~~~passage
study-issue-shared-risk
~~~
### Understand the shared custody boundary

A consumer holding HMAC verification material also has MAC creation capability. Separating private signing from public verification changes what compromise of a consumer can expose.

~~~passage
study-issue-asymmetric
~~~
### Separate asymmetric signing and verification

Asymmetric verification distributes only the public key to consumers. The issuer keeps private signing material behind its own restricted signing boundary.

~~~passage
study-issue-private
~~~
### Restrict the private key

Private signing material belongs to the approved issuer or its protected signing service. It never belongs in a public key response.

~~~passage
study-issue-public
~~~
### Bind public verification material to the issuer

A verified public key gives a consumer signature verification capability. Pair it with a trusted issuer and accepted algorithm policy.

## Coordinate the key handoff

~~~mission
coordinate-verification-keys
~~~

~~~passage
study-issue-distribution
~~~
### Publish through a trusted channel

Provision verification material through an authenticated control plane or trusted key endpoint. A token header is a selector within that trust policy, never the bootstrap.

~~~passage
study-issue-rotation
~~~
### Plan a rollover with overlap

Publish the next trusted public key before using it to sign, check propagation and overlap while earlier valid grants remain accepted. Define how retirement or emergency revocation changes the window.

## Verify the consumer contract

~~~mission
validate-service-token
~~~

~~~passage
study-issue-audience
~~~
### Enforce the service audience

Reports and Archive require their own expected recipient. Using one trusted issuer across both services leaves their separate audience requirements in place.

~~~passage
study-issue-issuer
~~~
### Pin issuer and algorithm before authorizing

Bind each allowed issuer to independently trusted verification material and an algorithm policy. A repeated key label across issuers never establishes the trust relationship.

~~~java
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.*;
import java.security.*;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import static org.junit.jupiter.api.Assertions.*;

class ServiceTokenEvidence {
    static final String ISSUER = "https://auth.example.test";
    static final Instant NOW = Instant.parse("2031-01-01T00:00:00Z");

    static String issue(KeyPair keys, JWSAlgorithm algorithm, String issuer, String audience, Instant expiry)
            throws JOSEException {
        var claims = new JWTClaimsSet.Builder().issuer(issuer).subject("fixture-reviewer")
                .audience(audience).expirationTime(Date.from(expiry)).build();
        var token = new SignedJWT(new JWSHeader(algorithm), claims);
        token.sign(new RSASSASigner(keys.getPrivate()));
        return token.serialize();
    }

    static NimbusJwtDecoder consumer(KeyPair keys, String audience) {
        var decoder = NimbusJwtDecoder.withPublicKey((RSAPublicKey) keys.getPublic())
                .signatureAlgorithm(SignatureAlgorithm.RS256).build();
        OAuth2TokenValidator<Jwt> time = jwt -> jwt.getExpiresAt() != null && NOW.isBefore(jwt.getExpiresAt())
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(time, new JwtIssuerValidator(ISSUER),
                new JwtClaimValidator<List<String>>("aud", values -> values != null && values.contains(audience))));
        return decoder;
    }

    public static void main(String[] args) throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var trusted = generator.generateKeyPair();
        var unrelated = generator.generateKeyPair();
        var reports = consumer(trusted, "reports");
        var archive = consumer(trusted, "archive");
        var expiry = NOW.plusSeconds(60);
        var fixture = issue(trusted, JWSAlgorithm.RS256, ISSUER, "reports", expiry);

        var actor = reports.decode(fixture);
        assertEquals("fixture-reviewer", actor.getSubject());
        assertTrue(actor.getSubject().equals("fixture-reviewer")); // owned record
        assertFalse(actor.getSubject().equals("different-owner")); // same token, different resource
        assertThrows(JwtException.class, () -> archive.decode(fixture));
        assertThrows(JwtException.class, () -> consumer(unrelated, "reports").decode(fixture));
        assertThrows(JwtException.class, () -> reports.decode(
                issue(trusted, JWSAlgorithm.RS256, "https://other.example.test", "reports", expiry)));
        assertThrows(JwtException.class, () -> reports.decode(
                issue(trusted, JWSAlgorithm.RS512, ISSUER, "reports", expiry)));
        assertThrows(JwtException.class, () -> reports.decode(
                issue(trusted, JWSAlgorithm.RS256, ISSUER, "reports", NOW)));
    }
}
~~~

## Review the rollout

~~~mission
qualify-signing-rollout
~~~

~~~passage
study-issue-consumers
~~~
### Let each consumer validate

A consumer owns its issuer relationships, audience and next authorization step. Reports can add one vetted issuer while Archive keeps its existing policy.

### Make negative outcomes explicit

The deployment needs an intended owner to proceed, a verified non-owner to be denied and wrong issuer, audience or signature evidence to be rejected before authorization. Verify each boundary separately. A reachable issuer is unnecessary for a correctly provisioned local verification path.
