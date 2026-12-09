## Assemble the signing inputs

~~~mission
press-compact-signing-input
~~~

~~~passage
study-jwt-encoder
~~~
### JWT encoder

A configured JwtEncoder turns a JOSE header and a claim set into signed token output. The press exposes the real serialized signing input before the configured key produces a signature.

~~~passage
study-access-header
~~~
### Header construction

Choose algorithm and key ID from approved issuer configuration. The JWS input is the unpadded encoded header, a dot and the encoded payload.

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

Treat the claims set as an explicit output contract. Two equal JSON objects can serialize to different bytes. Keep the exact compact segments for verification.

~~~passage
study-access-subject
~~~
### Subject

Choose a stable subject from the authenticated principal. A body field cannot choose another account.

~~~passage
study-access-issued-at
~~~
### Issued-at time

Capture the issuer clock once. Set iat from that value and compute exp from the same instant.

~~~passage
study-access-expiry
~~~
### Expiration time

Apply a positive, bounded lifetime selected by the service. Keep time units explicit and verify exact values with a fixed clock.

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

Use the deployment’s configured identity. Avoid deriving iss from arbitrary request fields that a receiver cannot trust.

~~~passage
study-access-audience
~~~
### Audience

Choose a recipient from a validated issuance grant. A requested target alone does not give the service authority to issue for it.

~~~passage
study-access-authorities
~~~
### Authority claims

Project only the operations the issuer actually grants for that audience. Never forward requested permissions wholesale.

## Protect the response boundary

~~~mission
project-access-response
~~~

~~~passage
study-access-response
~~~
### Token response DTO

Use a dedicated response DTO for the credential, scheme and supported lifetime fields. Exclude the account entity and suppress raw bearer values in logs and telemetry.

~~~passage
study-access-minimal
~~~
### Avoiding excessive claims

An ordinary signed JWT stays readable. Expose only identity and policy information the consumer needs.

## Verify an issuer release

~~~mission
check-issued-claim-lineage
~~~

~~~passage
study-access-tests
~~~
### Unit testing token generation

After checking field provenance and a fixed clock, verify the actual published specimen with independent trusted material. One encoder double cannot establish signing interoperability.
