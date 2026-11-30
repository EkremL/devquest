## Assemble the signing inputs

~~~mission
assemble-access-token
~~~

~~~passage
study-jwt-encoder
~~~
### JWT encoder

In Spring Security, JwtEncoder.encode takes JwtEncoderParameters and returns a Jwt. NimbusJwtEncoder is one implementation. Give it a deliberately configured signing key source. Keep signing inside the issuer. Base64url encoding alone does not make a trustworthy token. [JWS signing input](https://www.rfc-editor.org/rfc/rfc7515.html#section-5.1)

~~~passage
study-access-header
~~~
### Header construction

The application selects alg and an optional kid from configuration. Put them in the protected header so the signature covers them. Use an explicit type when the intended profile requires it. A verifier still compares parsed header values with its own policy.

### Wire the configured Spring signer

This is an excerpt for an application that already supplies a JwtEncoder backed by the selected signing key. The issuing component reads its registered algorithm and key ID from trusted settings.

~~~text
JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256)
    .keyId(activeSigningKeyId).build();
Jwt signed = jwtEncoder.encode(JwtEncoderParameters.from(header, claims));
~~~

[Spring Security JWT encoder API](https://docs.spring.io/spring-security/reference/api/java/org/springframework/security/oauth2/jwt/JwtEncoder.html)

## Build a minimal claims set

~~~mission
shape-access-claims
~~~

~~~passage
study-access-claims
~~~
### Claim construction

Build typed claims from verified application state and issuer configuration. A DTO, headers and request parameters can inform what is requested. They cannot supply the authenticated identity or approve grants.

~~~passage
study-access-subject
~~~
### Subject

Use the opaque stable account identifier in sub. Resolve it from the validated principal or its associated domain record, not from display text.

~~~passage
study-access-issued-at
~~~
### Issued-at time

Read the injected clock once. Use that instant for iat and derive expiry from the same reading. Java Instant uses subsecond precision internally. JWT NumericDate represents seconds.

~~~passage
study-access-expiry
~~~
### Expiration time

Use a bounded positive lifetime and add it to the issuance instant. Reject negative or excessive configured lifetimes before proceeding. Downstream verifiers enforce their own time policy.

### Run claim construction with an injected clock

The program prepares claim values for the encoder. It neither signs nor sends anything.

~~~java
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

class AccessClaimsExample {
    record VerifiedAccount(String stableId, List<String> grants) {}
    record Claims(String subject, Instant issuedAt, Instant expiresAt, List<String> scopes) {}

    static Claims build(VerifiedAccount account, Clock clock, Duration lifetime) {
        if (lifetime.isNegative() || lifetime.isZero()
                || lifetime.compareTo(Duration.ofMinutes(5)) > 0) {
            throw new IllegalArgumentException("Lifetime outside issuer policy");
        }
        var now = clock.instant();
        var scopes = account.grants().stream().filter("ticket:read"::equals).distinct().toList();
        return new Claims(account.stableId(), now, now.plus(lifetime), scopes);
    }

    public static void main(String[] args) {
        var now = Instant.parse("2026-01-01T00:00:00Z");
        var clock = Clock.fixed(now, ZoneOffset.UTC);
        var account = new VerifiedAccount("acct-42", List.of("ticket:read", "billing:write"));
        var claims = build(account, clock, Duration.ofSeconds(60));
        if (!claims.subject().equals("acct-42") || !claims.issuedAt().equals(now)
                || !claims.expiresAt().equals(now.plusSeconds(60))
                || !claims.scopes().equals(List.of("ticket:read"))) {
            throw new AssertionError("Incorrect issuance policy");
        }
        try {
            build(account, clock, Duration.ZERO);
            throw new AssertionError("Zero lifetime accepted");
        } catch (IllegalArgumentException expected) {
            // Verified the policy boundary.
        }
    }
}
~~~

## Bind the token to its intended service

~~~mission
bind-access-recipient
~~~

~~~passage
study-access-issuer
~~~
### Issuer

Write iss from the configured issuer identity. The receiving system pins that identity and its verification trust. An issuer label alone does not authenticate the caller.

~~~passage
study-access-audience
~~~
### Audience

Set aud to the intended resource identifier or identifiers allowed by the issuer contract. Do not accept an arbitrary requested audience. Different services may deliberately require different tokens.

~~~passage
study-access-authorities
~~~
### Authority claims

Translate only trusted, purpose-specific grants into a documented claim. For example, Spring Resource Server commonly maps scope/scp values to SCOPE_ authorities. A separate converter can map another claim explicitly. Scope covers permitted operations, while resource authorization remains local. [Spring Security authority mapping](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Protect the response boundary

~~~mission
project-access-response
~~~

~~~passage
study-access-response
~~~
### Token response DTO

Return an explicit DTO for the documented transport. For this fixture the fields are access_token, token_type and expires_in in seconds. Set Cache-Control: no-store for token responses. The access token is sensitive even when its claims contain no secrets. Avoid serializing the Jwt object, account record or internal signing result.

~~~passage
study-access-minimal
~~~
### Avoiding excessive claims

Keep the bearer artifact small and fit for purpose. Avoid duplicating mutable role graphs or personal fields and avoid logging the response body. A signed JWT can be read by its holder and may be copied or retained by infrastructure. Keep private data behind the authorized service.

## Verify an issuer release

~~~mission
review-access-issuance
~~~

~~~passage
study-access-tests
~~~
### Unit testing token generation

Inject a fixed Clock and substitute the encoder to capture its exact header and claims. Assert algorithm, key identifier, issuer, audience, subject, expiry arithmetic and minimal grants. Verify the response DTO and failure mapping separately. Then use an independent library decoder and a dedicated test key to verify signature and algorithm selection. Avoid snapshotting complete bearer strings or expecting signatures to be deterministic across algorithms.
