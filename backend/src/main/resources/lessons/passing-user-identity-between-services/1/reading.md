## Inspect propagation strategies

~~~mission
inspect-propagation-strategies
~~~

~~~passage
study-prop-forward
~~~
### Forward only to an intended recipient

Forwarding presents the same signed access credential to another accepting boundary. It does not narrow privileges, change audiences or add an actor. With bearer credentials, possession matters. Limit propagation to an approved recipient and protect credential transport. [Bearer token security](https://www.rfc-editor.org/rfc/rfc6750.html)

~~~passage
study-prop-exchange
~~~
### Exchange through the authorized issuer

OAuth token exchange is a protocol defined by RFC 8693. An authorized client can request a new token under the server’s policy using verified source evidence and requested target information. An exchange does not grant arbitrary audience or scope. A custom authentication service must explicitly implement or integrate exchange before the design can rely on it. [OAuth token exchange](https://www.rfc-editor.org/rfc/rfc8693.html)

~~~passage
study-prop-internal
~~~
### Define a separate internal token purpose

An internal credential comes from a designated producer under a local trust contract. Declare its issuer, algorithm, type, intended recipient, expiration and permitted operations. It is not necessarily an OAuth token or an exchange result. A consumer distinguishes different token purposes to prevent accepting one credential in the wrong context. [JWT best current practice](https://www.rfc-editor.org/rfc/rfc8725.html)

## Verify the intended recipient

~~~mission
verify-recipient-and-scope
~~~

~~~passage
study-prop-audience
~~~
### Validate the receiving audience

Service B verifies that the credential is for B, not merely that Service A or the gateway was willing to process it. A correctly signed A-only grant fails B’s configured audience policy. Require intended audience separately from issuer, type, and signature checks. [JWT claims](https://www.rfc-editor.org/rfc/rfc7519.html)

## Inspect signed delegation

~~~mission
inspect-delegation-evidence
~~~

~~~passage
study-prop-signed
~~~
### Verify signed context and freshness

Signing protects the integrity of the covered data. It does not hide the data or prove every claim is current. Require approved producer, intended recipient, validity and the policy’s replay controls. A short expiry narrows the replay window. One-time use, sender binding or idempotency require additional mechanisms. This lab accepts an explicit profile and does not define a production authentication protocol.

~~~passage
study-prop-actor
~~~
### Preserve actor and subject

The subject represents the user. The actor represents the party acting on the user’s behalf. RFC 8693 defines an act claim for delegation semantics. In this fixture, policy requires the authenticated peer to match the authorized actor and enforces the user’s current record access. This peer binding is an application rule, not automatic decoding. Track actor and subject independently to prevent unintended use of a service’s own authority.

## Minimize trace and policy data

~~~mission
minimize-trace-metadata
~~~

~~~passage
study-prop-correlation
~~~
### Keep trace identifiers out of identity decisions

Correlation IDs connect an event across components. Generate or validate them as operational metadata under a bounded format and retention policy. Do not use them as credentials or authorize based on their presence. Treat logs separately from authenticated context.

~~~passage
study-prop-privacy
~~~
### Send the minimum useful context

Use a stable opaque subject reference where the policy only needs an identifier. Preserve a verified actor when accountability requires it. Omit unnecessary names, contact details and complete user profiles. Do not copy credential contents into traces. Define how legitimate diagnostics remain reviewable without increasing the identity data surface.

## Review the delegated workflow

~~~mission
review-propagation-contract
~~~

~~~passage
study-prop-scope
~~~
### Preserve least privilege at every hop

Only propagate allowed permissions for the intended operation and recipient. The example's policy rejects anything beyond a read grant rather than silently ignoring extra privilege. This requirement belongs to this explicit profile. The executable Java 25 fixture verifies real RSA signatures, issuer, audience and strong expiry with a fixed effective time, then checks scope, peer binding and record ownership separately. No service or issuer is contacted. [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700.html)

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
