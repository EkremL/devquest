## Follow the decoder boundary

~~~mission
trace-access-validation
~~~

~~~passage
study-jwt-decoder
~~~
### JWT decoder

Spring Security's JwtDecoder decodes serialized JWT data under a configured policy. NimbusJwtDecoder is a common implementation. A generic JSON or Base64url decoder alone provides no authentication. In this profile the security caller only uses claims from successful verification and validation.

~~~passage
study-access-signature
~~~
### Signature validation

Verify the JWS signing input using a compatible algorithm allowed by local policy and trusted verification material. Parsed header and claim fields are untrusted until the relevant checks pass. A valid signature establishes integrity under configured trust but does not establish audience, time or resource eligibility. [Spring Security JWT validation](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Test the acceptance window

~~~mission
test-access-time-validation
~~~

~~~passage
study-validate-expiry
~~~
### Expiration validation

The fixture requires exp. With zero leeway it rejects when now is at or after exp. With a configured allowance, it rejects at or beyond exp plus that allowance. JWT NumericDate is measured in seconds, and an injected Clock makes tests repeatable. Check the library version's equality semantics if using a framework timestamp validator directly.

~~~passage
study-validate-not-before
~~~
### Not-before validation

If nbf is present and the profile supports it, reject before nbf minus the allowed clock disagreement. The lower bound is inclusive in this fixture. If nbf is omitted, this fixture has no lower bound. Keep the allowed skew small and monitor synchronized clocks.

## Enforce the recipient contract

~~~mission
validate-access-profile
~~~

~~~passage
study-validate-issuer
~~~
### Issuer validation

Compare iss exactly with the intended issuer after verification. Keys belong to configured issuer trust. A claim alone cannot establish which external origin to trust.

~~~passage
study-validate-audience
~~~
### Audience validation

Require the intended resource identifier in aud. A token can name several recipients when its profile allows it. Apply a type-aware mapping to the normalized collection and reject absence when required. Audience identifies recipients, not roles.

~~~passage
study-validate-required
~~~
### Required-claim validation

Enforce presence and meaning rather than relying on parsing. This example policy requires issuer, audience, subject and expiry, and treats nbf as optional. Reject an empty subject and a wrong claim type. Protect later claim readers by validating the contract before mapping authorities.

## Separate incident diagnosis from the wire response

~~~mission
triage-access-rejection
~~~

~~~passage
study-reject-malformed
~~~
### Malformed token handling

A bounded parser can fail on compact structure, base64url decoding, or invalid JSON. Reject without claims, permissions or raw token logging. Record a sanitized correlation ID and bounded failure category.

~~~passage
study-reject-signature
~~~
### Invalid-signature handling

Reject when the approved verifier cannot validate integrity. Do not continue to the claims decision or turn verification failure into an anonymous success. Review issuer key publication and compatibility using controlled local fixtures.

~~~passage
study-reject-expired
~~~
### Expired-token handling

A cryptographically valid but expired token must still fail. In this fixture the client needs a fresh credential from its authorized acquisition path. The API does not extend expiry or accept an expired bearer during a silent retry.

~~~passage
study-safe-access-errors
~~~
### Safe error responses

The modeled protected bearer resource maps invalid, malformed and expired provided tokens to HTTP 401 and a generic Bearer invalid_token challenge. Omit stack traces, exception classes, raw token and detailed verifier diagnostics. Missing bearer credentials and an authenticated caller with insufficient scope have different protocol considerations. [Bearer error response](https://www.rfc-editor.org/rfc/rfc6750.html#section-3.1)

## Approve the complete validation chain

~~~mission
compose-access-validators
~~~

~~~passage
study-validator-composition
~~~
### Validator composition

For Spring Security, combine OAuth2TokenValidator delegates so the token must satisfy every required policy. If you replace a NimbusJwtDecoder validator, explicitly retain framework defaults and issuer validation, then add audience and required-claim rules. Cryptographic verification stays in the configured decoder. Read error details internally rather than reflecting them publicly. [Spring Security Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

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
