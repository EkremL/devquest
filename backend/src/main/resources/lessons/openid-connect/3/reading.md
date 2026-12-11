## Trace the login exchange

~~~mission
route-and-compare-oidc-evidence
~~~

~~~passage
study-oidc-layer
~~~
### Add identity to the Authorization Code flow

OpenID Connect adds relying-party authentication to OAuth using the openid scope and ID-token contract. Delegated API access remains a separate consumer decision.

~~~passage
study-oidc-format
~~~
### Distinguish OAuth, OIDC and JWT

OIDC is a protocol. JWT is an encoding and security format for claims. The ID token uses JWT representation; the access token can use a different form.

## Route the identity and access evidence

~~~mission
route-oidc-credentials
~~~

~~~passage
study-oidc-id
~~~
### Use the ID token at the relying party

The relying party validates the ID token for its own client and checked issuer. Verify applicable signature, time, audience, authorized party and nonce under the chosen OIDC flow and policy.

~~~passage
study-oidc-access
~~~
### Use the access token for its intended resource

The wallet models separate, intended grants for Reports and UserInfo. Each recipient follows its own access contract. An opaque Reports grant has an issuer-side binding and grants only the operation that Reports independently authorizes.

~~~passage
study-oidc-authz
~~~
### Keep authentication and permission separate

Console establishes a local session after validating its ID token. Reports can accept a separately issued, still-valid access grant while that login is held. It still evaluates scope and the protected operation.

## Validate the authentication transaction

~~~mission
validate-oidc-transaction
~~~

~~~passage
study-oidc-nonce
~~~
### Correlate the nonce to the initiating request

When the client sends a nonce, compare the signed token’s nonce with the stored initiating request. OAuth state associates the browser response with the request, and PKCE binds code redemption. Fixing the callback’s transaction binding leaves the issuer, audience and signature requirements in force.

~~~java
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.*;
import java.security.*;
import java.security.interfaces.RSAPublicKey;
import java.time.*;
import java.util.*;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenValidator;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import static org.junit.jupiter.api.Assertions.*;

class RelyingPartyEvidence {
    static final String ISSUER = "https://login.example.test";
    static final String CLIENT = "console-fixture";
    static final Instant NOW = Instant.parse("2031-03-08T00:00:00Z");

    static NimbusJwtDecoder decoder(KeyPair trusted) {
        var registration = ClientRegistration.withRegistrationId("fixture")
                .clientId(CLIENT).clientSecret("fixture-only").scope("openid")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri("https://console.example.test/callback")
                .authorizationUri(ISSUER + "/authorize").tokenUri(ISSUER + "/token")
                .issuerUri(ISSUER).build();
        var profile = new OidcIdTokenValidator(registration);
        profile.setClock(Clock.fixed(NOW, ZoneOffset.UTC));
        profile.setClockSkew(Duration.ZERO);
        var decoder = NimbusJwtDecoder.withPublicKey((RSAPublicKey) trusted.getPublic())
                .signatureAlgorithm(SignatureAlgorithm.RS256).build();
        // This fixture trusts only a single audience and uses a strict expiration boundary.
        OAuth2TokenValidator<Jwt> localPolicy = jwt ->
                List.of(CLIENT).equals(jwt.getAudience()) && jwt.getExpiresAt() != null
                        && NOW.isBefore(jwt.getExpiresAt())
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_id_token"));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(profile, localPolicy));
        return decoder;
    }

    static String issue(KeyPair key, String issuer, String audience, String azp, Instant expires)
            throws JOSEException {
        var claims = new JWTClaimsSet.Builder().issuer(issuer).audience(audience)
                .subject("subject-17").issueTime(Date.from(NOW.minusSeconds(10)))
                .expirationTime(Date.from(expires)).claim("nonce", "transaction-fixture");
        if (azp != null) claims.claim("azp", azp);
        var signed = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), claims.build());
        signed.sign(new RSASSASigner(key.getPrivate()));
        return signed.serialize();
    }

    static boolean matchesTransaction(Jwt validated, String expectedNonce) {
        return expectedNonce.equals(validated.getClaimAsString("nonce"));
    }

    static boolean matchesUserInfo(Jwt validated, String userInfoSubject) {
        return validated.getSubject().equals(userInfoSubject);
    }

    public static void main(String[] args) throws Exception {
        var keygen = KeyPairGenerator.getInstance("RSA");
        keygen.initialize(2048);
        var trusted = keygen.generateKeyPair();
        var unrelated = keygen.generateKeyPair();
        var verifier = decoder(trusted);
        var expiry = NOW.plusSeconds(60);
        var token = verifier.decode(issue(trusted, ISSUER, CLIENT, CLIENT, expiry));
        assertTrue(matchesTransaction(token, "transaction-fixture"));
        assertFalse(matchesTransaction(token, "different-fixture"));
        assertTrue(matchesUserInfo(token, "subject-17"));
        assertFalse(matchesUserInfo(token, "subject-24"));
        assertThrows(JwtException.class, () -> verifier.decode(issue(unrelated, ISSUER, CLIENT, null, expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(issue(trusted, "https://other.example.test", CLIENT, null, expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(issue(trusted, ISSUER, "other-client", null, expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(issue(trusted, ISSUER, CLIENT, "other-party", expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(issue(trusted, ISSUER, CLIENT, null, NOW)));
    }
}
~~~

## Inspect provider metadata

~~~mission
inspect-provider-metadata
~~~

~~~passage
study-oidc-discovery
~~~
### Trust only bound discovery metadata

Start from the configured issuer and verify trusted metadata and published key source. A token-supplied URL cannot designate a new trusted provider.

## Review scope and UserInfo

~~~mission
repair-oidc-sign-in-lane
~~~

~~~passage
study-oidc-userinfo
~~~
### Validate UserInfo subject consistency

Present an appropriate access credential to UserInfo. Compare the response subject with the validated ID-token subject before using attributes. A conflicting result must be withheld even if Console already has a valid session.

~~~passage
study-oidc-scopes
~~~
### Request only the needed identity scopes

The openid scope requests OIDC. Additional scopes request related identity information within provider policy and consent.

~~~passage
study-oidc-claims
~~~
### Treat claims according to purpose

Request only necessary profile information. Optional claims may be missing. Application roles and record permissions remain decisions under trusted policy.
