## Choose what the token is for

~~~mission
route-token-envelope
~~~

~~~passage
study-token-purpose
~~~
### Define token purpose

Send the issuer’s renewal envelope to an API. Its purpose is to obtain a new access token at the issuer. An access token, an identity assertion and a renewal credential serve different consumers.

~~~passage
study-token-issuer
~~~
### Define token issuer

Configure trusted issuer identity and its verification material before evaluating a token. A received iss is a claim checked against that boundary.

~~~passage
study-token-audience
~~~
### Define token audience

Match the resource identifier against aud. A valid Support access token can still fail at Audit. The receiver keeps its own policy.

## Minimize the claims contract

~~~mission
minimize-token-claims
~~~

~~~passage
study-token-subject
~~~
### Define token subject

Use a stable subject in the issuer’s namespace. Two issuers may each assign the same identifier without referring to the same account.

~~~passage
study-required-token-claims
~~~
### Select required claims

Write down which claims a receiver requires and their types. An application profile can require iss, aud, sub and exp independently of what generic JWT syntax permits.

~~~passage
study-private-token-claims
~~~
### Avoid sensitive JWT claims

Signed compact JWS exposes a readable payload. Keep private recovery or account metadata with the issuer. Include only fields the recipient needs.

## Move the verifier clock

~~~mission
probe-token-time
~~~

~~~passage
study-token-lifetime
~~~
### Define token lifetime

Choose a validity window suitable for the consequence of bearer exposure. Shorter validity reduces the residual use window but increases renewal load and dependency on the issuer.

~~~passage
study-token-clock-skew
~~~
### Define clock-skew policy

Use synchronized clocks and a bounded allowance. Skew can admit an early request and extend its final eligible instant. Test exact boundaries with a fixed clock.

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

Keep private signing material with the issuer when using asymmetric signatures. Give verifiers explicitly trusted public keys. Plan overlap and emergency key withdrawal separately.

~~~passage
study-token-revocation
~~~
### Define revocation limitations

Logout may remove local evidence or revoke refresh. Purely local verification can still accept a previously issued unexpired credential until expiry. Immediate withdrawal needs another policy signal.

## Approve the token contract

~~~mission
guard-token-disclosure
~~~

~~~passage
study-document-token-boundary
~~~
### Document token trust boundaries

Document who issues, who receives, which inputs are authoritative and when a credential loses eligibility. In the disclosure experiment identical signed evidence behaves differently with live server state.

### Locate the contract in Spring Security

With Spring Boot 4.1 Resource Server auto-configuration, the excerpt below sets issuer and audience policy. It is a configuration illustration for the future resource server. The application still needs its explicit purpose, required-claim and resource checks. DevQuest does not use the fictional issuer.

~~~text
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://issuer.example.test
spring.security.oauth2.resourceserver.jwt.audiences=support-api
~~~

[Spring Security Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)
