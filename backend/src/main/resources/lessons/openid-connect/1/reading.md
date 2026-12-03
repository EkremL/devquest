## Trace the login exchange

~~~mission
trace-oidc-login
~~~

~~~passage
study-oidc-layer
~~~
### Add identity to the Authorization Code flow

OIDC Core 1.0 §3.1 builds authentication on the OAuth Authorization Code flow. The relying party is the client for login. The OpenID Provider authenticates the user and issues an ID token after code redemption. Include openid to request the OIDC profile. In the fixture the same provider can issue API access and login evidence while the API remains a distinct role. [Spring OAuth2 Login](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/login/core.html)

~~~passage
study-oidc-format
~~~
### Distinguish OAuth, OIDC and JWT

OAuth defines authorization delegation, OIDC adds a specific identity protocol, and JWT is a representation for claims. An ID token is a JWT under the OIDC contract. A JWT credential can exist independently of OIDC, and an OIDC access token need not be a JWT. [JWT claims](https://www.rfc-editor.org/rfc/rfc7519.html)

## Route the identity and access evidence

~~~mission
route-oidc-credentials
~~~

~~~passage
study-oidc-id
~~~
### Use the ID token at the relying party

The ID token is a JWT with claims about an authentication event. Check the allowed signature algorithm and key, exact issuer, intended client audience, time, and transaction requirements. In OIDC Core §3.1.3.7 the client must be an audience, additional untrusted audiences are rejected, and azp is checked where applicable. Our fixture uses a stricter single-audience policy and rejects any mismatched azp.

~~~passage
study-oidc-access
~~~
### Use the access token for its intended resource

An access token represents delegated access under the resource server’s contract. It can be opaque or a JWT. If opaque, the configured introspection result provides policy evidence. A signed ID token is still the wrong artifact for Reports. [Spring Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~passage
study-oidc-authz
~~~
### Keep authentication and permission separate

Successful ID-token validation establishes a login identity for the relying party. Reports applies its own access-token validation, granted scope and current ownership. Neither display claims nor login itself conveys authority to read a particular record.

## Validate the authentication transaction

~~~mission
validate-oidc-transaction
~~~

~~~passage
study-oidc-nonce
~~~
### Correlate the nonce to the initiating request

When the relying party sends a nonce, verify the corresponding ID-token claim against the initiating transaction. State correlates the browser response, PKCE binds code redemption to a verifier, and client authentication proves the confidential client to the issuer. The executable Java 25 fixture runs real RS256 verification and Spring Security 7.1.0’s OidcIdTokenValidator. Explicit local checks model transaction nonce and UserInfo subject consistency. Its fixed clock and strict audience/expiry rules belong to the fixture. It does not run a login filter, UserInfo call or provider.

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

OIDC Discovery 1.0 §4 specifies issuer metadata and endpoints. Start from the configured issuer and require exact issuer equality before using authorization, token, optional UserInfo or JWKS endpoints. Use properly validated HTTPS and trusted key retrieval. The fixture deliberately accepts no token-supplied endpoint. [Spring client provider metadata](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/client/core.html)

## Review scope and UserInfo

~~~mission
review-oidc-identity
~~~

~~~passage
study-oidc-userinfo
~~~
### Validate UserInfo subject consistency

UserInfo is a protected OpenID Provider resource. Use the access token intended for it. OIDC Core §5.3.2 requires the UserInfo sub to match the ID token sub exactly. On mismatch, discard the UserInfo claims. An otherwise validated login and a usable profile response are separate decisions.

~~~passage
study-oidc-scopes
~~~
### Request only the needed identity scopes

openid requests the OIDC profile. Optional profile and email scopes request sets of claims under provider policy. Requested scopes do not guarantee all listed claims will be released or available. The provider decides how and when to return them under its policies.

~~~passage
study-oidc-claims
~~~
### Treat claims according to purpose

Use a verified issuer and subject pair as an identity key where appropriate. Display names and email addresses can change. Request minimal fields and do not grant roles from profile claims without an explicit trusted mapping.
