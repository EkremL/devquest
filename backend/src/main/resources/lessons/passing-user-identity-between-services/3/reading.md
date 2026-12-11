## Inspect propagation strategies

~~~mission
assemble-delegated-dispatch
~~~

~~~passage
study-prop-forward
~~~
### Forward only to an intended recipient

The Console grant keeps its Reports audience and reports:read scope when forwarded. In this example Archive needs a separately authorized credential for indexing. Send the original envelope first to observe the recipient withholding the operation.

~~~passage
study-prop-exchange
~~~
### Exchange through the authorized issuer

The authorized exchange can obtain a separately issued token when issuer policy permits the requested audience and scope. The example grants index:write for Archive and holds index:admin at issuance. A configured internal signed context is another approved contract here, with the same required boundaries. [OAuth Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html)

~~~passage
study-prop-internal
~~~
### Define a separate internal token purpose

A signed internal credential is an application-specific contract. Require authenticated issuance, strict recipient and scope, explicit lifetime and trusted verification.

## Verify the intended recipient

~~~mission
verify-recipient-and-scope
~~~

~~~passage
study-prop-audience
~~~
### Validate the receiving audience

Archive independently expects its own recipient value. A token intended for Reports remains a Reports grant even when a recognized service sends it.

## Inspect signed delegation

~~~mission
reconcile-delegated-actor
~~~

~~~passage
study-prop-signed
~~~
### Verify signed context and freshness

Verify the artifact’s trusted issuer, intended use and lifetime. Signature verification alone does not establish the current operation permission.

~~~passage
study-prop-actor
~~~
### Preserve actor and subject

The subject is the represented person. The actor is the service carrying out the delegated operation. In the reconciliation station, Archive first checks the modeled signature and lifetime, then requires the signed actor to match the authenticated peer.

## Minimize trace and policy data

~~~mission
minimize-trace-metadata
~~~

~~~passage
study-prop-correlation
~~~
### Keep trace identifiers out of identity decisions

Use an opaque identifier to link bounded records. Correlation evidence establishes neither identity nor delegated permission.

~~~passage
study-prop-privacy
~~~
### Send the minimum useful context

Keep bearer material, user contact fields and unnecessary attributes out of request history and forwarded diagnostics. The receiving service gets only what its contract requires.

## Review the delegated workflow

~~~mission
verify-minimal-delegated-trace
~~~

~~~passage
study-prop-scope
~~~
### Preserve least privilege at every hop

Constrain the downstream grant to the intended operation and check actual resource scope at the receiver. Log decisions with a minimal correlated projection.

~~~java
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.*;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import static org.junit.jupiter.api.Assertions.*;

class DelegationPolicyEvidence {
    static final Instant NOW = Instant.parse("2031-01-01T00:00:00Z");
    static final String ISSUER = "https://issuer.example.test";

    static String issueFixture(KeyPair keys, String issuer, String audience, String scope, Instant expiry)
            throws JOSEException {
        var claims = new JWTClaimsSet.Builder().issuer(issuer).subject("subject-17")
                .audience(audience).expirationTime(Date.from(expiry)).claim("scope", scope)
                .claim("act", Map.of("sub", "service-a")).build();
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), claims);
        jwt.sign(new RSASSASigner(keys.getPrivate()));
        return jwt.serialize();
    }

    static NimbusJwtDecoder receiver(KeyPair trusted) {
        var decoder = NimbusJwtDecoder.withPublicKey((RSAPublicKey) trusted.getPublic())
                .signatureAlgorithm(SignatureAlgorithm.RS256).build();
        OAuth2TokenValidator<Jwt> fixedTime = jwt -> jwt.getExpiresAt() != null && NOW.isBefore(jwt.getExpiresAt())
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(fixedTime, new JwtIssuerValidator(ISSUER),
                new JwtClaimValidator<List<String>>("aud", values -> values != null && values.contains("service-b"))));
        return decoder;
    }

    // verifiedPeer comes from an independent authenticated transport fixture.
    // This local read profile deliberately rejects any wider delegated scope.
    static boolean permitted(Jwt verified, String verifiedPeer, String currentOwner) {
        Map<String, Object> actor = verified.getClaimAsMap("act");
        return "service-a".equals(verifiedPeer) && actor != null && verifiedPeer.equals(actor.get("sub"))
                && "read".equals(verified.getClaimAsString("scope"))
                && currentOwner.equals(verified.getSubject());
    }

    public static void main(String[] args) throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var trusted = generator.generateKeyPair();
        var other = generator.generateKeyPair();
        var decoder = receiver(trusted);
        var expiry = NOW.plusSeconds(60);
        var approved = decoder.decode(issueFixture(trusted, ISSUER, "service-b", "read", expiry));
        assertTrue(permitted(approved, "service-a", "subject-17"));
        assertFalse(permitted(approved, "service-c", "subject-17"));
        assertFalse(permitted(approved, "service-a", "different-owner"));
        var wider = decoder.decode(issueFixture(trusted, ISSUER, "service-b", "read modify", expiry));
        assertFalse(permitted(wider, "service-a", "subject-17"));
        assertThrows(JwtException.class, () -> decoder.decode(issueFixture(trusted, ISSUER, "service-a", "read", expiry)));
        assertThrows(JwtException.class, () -> decoder.decode(
                issueFixture(trusted, "https://other.example.test", "service-b", "read", expiry)));
        assertThrows(JwtException.class, () -> decoder.decode(issueFixture(other, ISSUER, "service-b", "read", expiry)));
        assertThrows(JwtException.class, () -> decoder.decode(issueFixture(trusted, ISSUER, "service-b", "read", NOW)));
    }
}
~~~
