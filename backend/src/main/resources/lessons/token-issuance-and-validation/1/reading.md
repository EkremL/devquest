## Follow the issued grant

~~~mission
trace-issued-grant
~~~

~~~passage
study-issue-service
~~~
### Assign issuance to Auth

The application auth service first establishes the grant under its configured authentication and authorization policy. It signs a short-lived Reports token for the fictional client. Both resource services receive application requests independently. Auth does not decide record ownership.

## Compare signing custody

~~~mission
compare-signing-capability
~~~

~~~passage
study-issue-hmac
~~~
### Shared secrets carry both capabilities

With HS256 the producer and verifier use the same secret to compute and verify the keyed MAC. Distribute it only to deliberately trusted participants. This is not an RSA signature. [Algorithm definitions](https://www.rfc-editor.org/rfc/rfc7518.html)

~~~passage
study-issue-shared-risk
~~~
### Understand the shared custody boundary

Every holder of a shared secret has the same MAC capability. If a holder loses custody, review all consumers that accept that key, revoke its trust and replace it through a coordinated channel. Per-consumer inventories and auditable ownership aid incident handling.

~~~passage
study-issue-asymmetric
~~~
### Separate asymmetric signing and verification

The issuer signs with a private key. Consumers verify with the matching public key under the selected algorithm and policy. Signatures protect authenticity and integrity. The signed payload is not encrypted by this operation. [JSON Web Signature](https://www.rfc-editor.org/rfc/rfc7515.html)

~~~passage
study-issue-private
~~~
### Restrict the private key

Use separate signing custody, an appropriate protected storage or signing service and narrowly scoped permissions. Resource services have no operational need for the private signing key. Never publish private signing parameters.

~~~passage
study-issue-public
~~~
### Bind public verification material to the issuer

Verifiable signatures show that a matching signing key produced the signed bytes. The configured trust channel establishes whose key it is. A public key being readable does not make any copy authoritative.

## Coordinate the key handoff

~~~mission
coordinate-verification-keys
~~~

~~~passage
study-issue-distribution
~~~
### Publish through a trusted channel

Provision the public key from approved configuration or a trusted issuer location. Bind the expected issuer and accepted algorithm in resource configuration. Reject an unverifiable key relationship rather than expanding trust at runtime.

~~~passage
study-issue-rotation
~~~
### Plan a rollover with overlap

Provision the next public key before switching the signer. Keep the previous public key eligible until valid old tokens are no longer accepted. Derive retention from token lifetime and allowed clock skew. A suspected compromised signing key requires an incident response and may interrupt valid grants.

## Verify the consumer contract

~~~mission
validate-service-token
~~~

~~~passage
study-issue-audience
~~~
### Enforce the service audience

In this profile each resource configures its own expected audience. A Reports grant may have a valid signature yet fail the Archive audience check. JWT audience is recipient intent, while a role or scope represents permission within an accepted contract. [JWT claims](https://www.rfc-editor.org/rfc/rfc7519.html)

~~~passage
study-issue-issuer
~~~
### Pin issuer and algorithm before authorizing

Bind issuer, time and audience to explicit validators and choose the allowed algorithm in configuration. Use verified claims for subsequent policy. The executable example uses Java 25, Nimbus and Spring Security 7.1.0. It generates two ephemeral RSA key pairs and uses a fixed effective clock. It exercises wrong key, algorithm, issuer, audience, expiration equality and a separate record decision without any server or real credentials. [JWT resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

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
review-distributed-grant
~~~

~~~passage
study-issue-consumers
~~~
### Let each consumer validate

Reports can verify locally using already provisioned material, a configured trust policy and a valid token. A consumer with an online introspection dependency has a different failure domain. After validation, each destination applies its own operation and resource policy.

### Make negative outcomes explicit

The deployment needs an intended owner to proceed, a verified non-owner to be denied and wrong issuer, audience or signature evidence to be rejected before authorization. Verify each boundary separately. A reachable issuer is unnecessary for a correctly provisioned local verification path.
