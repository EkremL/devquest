## Choose what the token is for

~~~mission
review-token-purpose
~~~

~~~passage
study-token-purpose
~~~
### Define token purpose

Start with one use case. This fixture defines a bearer access token for the support API. An OpenID Connect ID token is for a relying party to process an authentication event. Separate validation profiles prevent an artifact from one use from being accepted for another. Use an explicit profile or type and check it under local policy.

~~~passage
study-token-issuer
~~~
### Define token issuer

Pin the issuer identifier and its trusted verification material in deployment configuration. The iss claim identifies an issuer assertion; a matching string alone gives no proof. Treat issuer matching as exact unless a specification and your contract say otherwise. Never discover a key source solely from a value supplied by an unverified token.

~~~passage
study-token-audience
~~~
### Define token audience

The aud claim identifies recipients, as a single string or an array. Require membership of your expected resource identifier. A token issued by a familiar issuer for a different resource is outside this policy. Audience and subject have distinct meanings. [JWT claims](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1)

## Minimize the claims contract

~~~mission
minimize-token-claims
~~~

~~~passage
study-token-subject
~~~
### Define token subject

Choose a stable, opaque subject identified within its issuer. Use the issuer and subject together when identities span issuers. A human-readable email can change and may be sensitive. In this access-token profile the subject is an account, not the relying service.

~~~passage
study-required-token-claims
~~~
### Select required claims

This fixture requires iss, aud, sub, iat and exp plus a narrow scope. This is a local contract. RFC 7519 does not impose that exact set universally. Validate claim types and values and make missing or malformed required claims fail the profile. A scope is one authorization input; resource ownership still belongs to policy.

~~~passage
study-private-token-claims
~~~
### Avoid sensitive JWT claims

Assume a compact signed payload is visible to anyone holding it. Base64url changes the representation and offers no confidentiality. Use an opaque identifier and minimal scope. Keep passwords, recovery material and private account data off the token, and never log the token itself.

## Move the verifier clock

~~~mission
probe-token-time
~~~

~~~passage
study-token-lifetime
~~~
### Define token lifetime

Issue short-lived credentials appropriate to the intended operation. In JWT NumericDate the time values are seconds, not Java millisecond timestamps. Without tolerated clock skew, exp is exclusive and nbf, when present, is inclusive. Keep lifetime policy distinct from refresh behavior and validate lifetime at the boundary.

~~~passage
study-token-clock-skew
~~~
### Define clock-skew policy

Specify a small, symmetric allowance for expected clock disagreement. The fixture rejects when now is at or beyond exp plus leeway, or before nbf minus leeway. This is the model's explicit boundary, not a promise that every library rejects equality identically. Larger leeway expands acceptance. Inject a Clock in tests and monitor clock synchronization.

### Run the fixture policy against a fixed clock

This program checks already verified fixture claims. It does not parse tokens, perform a signature operation, or replace a library JWT decoder.

~~~java
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Set;

class TokenContractExample {
    record Claims(String issuer, Set<String> audience, Instant notBefore, Instant expires) {}

    static boolean accepts(Claims claims, Clock clock, long leewaySeconds) {
        var now = clock.instant();
        return "https://issuer.example.test".equals(claims.issuer())
            && claims.audience().contains("support-api")
            && !now.isBefore(claims.notBefore().minusSeconds(leewaySeconds))
            && now.isBefore(claims.expires().plusSeconds(leewaySeconds));
    }

    public static void main(String[] args) {
        var start = Instant.parse("2026-01-01T00:00:00Z");
        var token = new Claims("https://issuer.example.test", Set.of("support-api"),
                start, start.plusSeconds(60));
        var other = new Claims(token.issuer(), Set.of("billing-api"), start, token.expires());
        if (!accepts(token, Clock.fixed(start, ZoneOffset.UTC), 0)
                || accepts(other, Clock.fixed(start, ZoneOffset.UTC), 0)
                || accepts(token, Clock.fixed(token.expires(), ZoneOffset.UTC), 0)
                || !accepts(token, Clock.fixed(token.expires(), ZoneOffset.UTC), 5)
                || accepts(token, Clock.fixed(token.expires().plusSeconds(5), ZoneOffset.UTC), 5)) {
            throw new AssertionError("Unexpected fixture acceptance");
        }
    }
}
~~~

## Inspect the issuer and verifier boundary

~~~mission
trace-token-trust
~~~

~~~passage
study-token-keys
~~~
### Define key strategy

Decide who signs and who verifies. In the asymmetric fixture the issuer holds the private key and verifiers use trusted public keys. Pin allowed algorithms and associate keys with issuer and allowed purpose. Plan key rollout and retirement around token lifetime and cache behavior. Shared MAC keys require each holder to be inside the signing trust boundary.

~~~passage
study-token-revocation
~~~
### Define revocation limitations

Revoking a refresh credential stops refresh but does not by itself invalidate an already issued access token checked only from local claims and a signature. Bound that exposure with short lifetimes. Immediate per-token revocation needs state such as a denylist or an introspection check and an availability policy. Key retirement impacts every token using the retired key.

## Approve the token contract

~~~mission
approve-token-contract
~~~

~~~passage
study-document-token-boundary
~~~
### Document token trust boundaries

Publish the intended token class, issuer, audience, subject, claims, verification policy, expiry and accepted leeway, key ownership and revocation guarantees. Mark the browser as a bearer and the API as the verifier and resource-policy owner. Decode only to inspect; treat parsed values as untrusted until a configured verification and policy check succeeds. [JWT Best Current Practice](https://www.rfc-editor.org/rfc/rfc8725.html)

### Locate the contract in Spring Security

With Spring Boot 4.1 Resource Server auto-configuration, the excerpt below sets issuer and audience policy. It is a configuration illustration for the future resource server. The application still needs its explicit purpose, required-claim and resource checks. DevQuest does not use the fictional issuer.

~~~text
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://issuer.example.test
spring.security.oauth2.resourceserver.jwt.audiences=support-api
~~~

[Spring Security Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)
