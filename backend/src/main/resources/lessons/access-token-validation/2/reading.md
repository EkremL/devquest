## Follow the decoder boundary

~~~mission
scan-validation-spectrum
~~~

~~~passage
study-jwt-decoder
~~~
### JWT decoder

A JwtDecoder accepts a serialized token only under its configured verification and validation rules. Scan the damaged specimen. Its output may be readable while the integrity gate still refuses it.

~~~passage
study-access-signature
~~~
### Signature validation

The integrity gate authenticates the exact compact JWS signing input using locally configured material and an approved algorithm. The Billing specimen demonstrates that a valid tag still grants no acceptance at Support. [Spring Security JWT validation](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Test the acceptance window

~~~mission
pin-token-time-boundaries
~~~

~~~passage
study-validate-expiry
~~~
### Expiration validation

Set the cursor to 160 s. The lab’s explicit strict policy requires now < exp + tolerance. Use an injected Clock for exact reproducibility. Spring Security’s timestamp validator uses its own equality behavior at the tolerance boundary.

~~~passage
study-validate-not-before
~~~
### Not-before validation

Move before 100 s and compare omitted nbf against a 5 s allowance. This profile includes the lower bound at nbf minus tolerance. NumericDate uses seconds. Synchronize clocks before deciding whether to grant any tolerance.

## Enforce the recipient contract

~~~mission
validate-access-profile
~~~

~~~passage
study-validate-issuer
~~~
### Issuer validation

Match iss exactly against the configured issuer after verification. The received claim itself provides no trusted key-discovery origin.

~~~passage
study-validate-audience
~~~
### Audience validation

Require support-api in the normalized audience collection. One token can name several recipients. A recipient describes who may consume the credential; it does not grant an operation.

~~~passage
study-validate-required
~~~
### Required-claim validation

This application requires issuer, audience, a nonblank subject and expiry. It permits absent nbf. Reject wrong claim types before authority mapping.

## Separate incident diagnosis from the wire response

~~~mission
triage-access-rejection
~~~

~~~passage
study-reject-malformed
~~~
### Malformed token handling

Bound the structural parser and terminate malformed input before trust decisions. An opaque request ID and bounded category provide diagnostic evidence without storing the token.

~~~passage
study-reject-signature
~~~
### Invalid-signature handling

An integrity refusal stops the claim policy and authenticated identity creation. Compare the locally configured verification input and key publication using controlled fixtures.

~~~passage
study-reject-expired
~~~
### Expired-token handling

Expiry still matters when the token verified cryptographically. The authorized acquisition path supplies a fresh credential. A resource server does not add life to a token while retrying.

~~~passage
study-safe-access-errors
~~~
### Safe error responses

For the illustrated protected bearer route, the malformed, integrity and expiry refusals share a bounded 401 invalid_token challenge. Missing credentials and insufficient scope have different semantics. Keep raw payload and internal diagnostics private. [Bearer error response](https://www.rfc-editor.org/rfc/rfc6750.html#section-3.1)

## Approve the complete validation chain

~~~mission
restore-validator-relay
~~~

~~~passage
study-validator-composition
~~~
### Validator composition

Probe the audience-only relay before repairing it. When setting a NimbusJwtDecoder validator, compose framework defaults with issuer and the additional application checks. The decoder still owns the cryptographic boundary. [Spring Security Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

### Add local rules without replacing the existing checks

This Spring Security excerpt assumes an already configured NimbusJwtDecoder and two typed application validators. The issuer defaults remain part of the composition.

~~~text
decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
    JwtValidators.createDefaultWithIssuer(expectedIssuer),
    expectedAudience, requiredClaims));
~~~

### Run a post-verification policy with fixture claims

This runnable Java program checks normalized, already verified metadata. It does not read or verify serialized JWTs. The clock is fixed so expiry and input boundaries can be reproduced.

~~~java
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Set;

class AccessValidationExample {
    record Claims(String issuer, Set<String> audience, String subject,
                  Instant notBefore, Instant expiresAt) {}

    static boolean accepts(Claims claims, Clock clock) {
        var now = clock.instant();
        return "https://issuer.example.test".equals(claims.issuer())
            && claims.audience() != null && claims.audience().contains("support-api")
            && claims.subject() != null && !claims.subject().isBlank()
            && claims.expiresAt() != null && now.isBefore(claims.expiresAt())
            && (claims.notBefore() == null || !now.isBefore(claims.notBefore()));
    }

    public static void main(String[] args) {
        var now = Instant.parse("2026-01-01T00:00:00Z");
        var clock = Clock.fixed(now, ZoneOffset.UTC);
        var audiences = Set.of("support-api", "audit-api");
        var issuer = "https://issuer.example.test";
        var expires = now.plusSeconds(60);
        if (!accepts(new Claims(issuer, audiences, "acct-42", now, expires), clock)
                || !accepts(new Claims(issuer, audiences, "acct-42", null, expires), clock)
                || accepts(new Claims(issuer, audiences, "acct-42", null, now), clock)
                || accepts(new Claims(issuer, audiences, "acct-42", now.plusSeconds(1), expires), clock)
                || accepts(new Claims(issuer, audiences, null, now, expires), clock)
                || accepts(new Claims(issuer, Set.of("billing-api"), "acct-42", now, expires), clock)) {
            throw new AssertionError("Unexpected fixture validation");
        }
    }
}
~~~
