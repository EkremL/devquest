## Trace machine identity and delegated context

~~~mission
bind-workload-authorization
~~~

~~~passage
study-svc-machine
~~~
### Give the workload an identity of its own

A workload identity denotes a service or running workload. It has its own grant, lifecycle and permissions.

~~~passage
study-svc-account
~~~
### Bind a service account to managed ownership

Service accounts are nonhuman identities. Bind them to the intended deployment and avoid combining unrelated workloads under one service account.

~~~passage
study-svc-user-context
~~~
### Carry user authority separately where required

The scheduler authenticates as a workload. It can index on its own authority. The account-read boundary additionally requires a scoped delegation from the represented user, which the receiving service evaluates separately.

## Compare credential mechanisms

~~~mission
select-workload-credential-contract
~~~

~~~passage
study-svc-client-credentials
~~~
### Separate client authentication from the issued access token

A confidential client can obtain an access grant for its own service identity. Client authentication at the issuer establishes that relationship. The independent resource uses its configured verifier and its own permission checks. [Client Credentials grant](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.4)

~~~passage
study-svc-api-key
~~~
### Limit API-key custody and permissions

An API key is typically a shared bearer credential. Apply intended scope, secure storage and rotation, and avoid pretending it provides peer-authenticated transport.

~~~passage
study-svc-signed
~~~
### Verify a signed service credential in its own profile

A signed service token carries verifiable evidence under a trusted issuer, audience and lifetime. Bind the validated actor to a local operation policy.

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
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import static org.junit.jupiter.api.Assertions.*;

class MachinePermissionEvidence {
    static final Instant NOW = Instant.parse("2031-03-08T00:00:00Z");
    static final String ISSUER = "https://workloads.example.test";

    static String fixture(KeyPair signing, String audience, String purpose, String scope, Instant expires)
            throws JOSEException {
        var claims = new JWTClaimsSet.Builder().issuer(ISSUER).subject("report-worker-fixture")
                .audience(audience).expirationTime(Date.from(expires))
                .claim("purpose", purpose).claim("scope", scope).build();
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), claims);
        jwt.sign(new RSASSASigner(signing.getPrivate()));
        return jwt.serialize();
    }

    static NimbusJwtDecoder decoder(KeyPair trusted) {
        var result = NimbusJwtDecoder.withPublicKey((RSAPublicKey) trusted.getPublic())
                .signatureAlgorithm(SignatureAlgorithm.RS256).build();
        OAuth2TokenValidator<Jwt> expiry = token ->
                token.getExpiresAt() != null && NOW.isBefore(token.getExpiresAt())
                        ? OAuth2TokenValidatorResult.success()
                        : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        result.setJwtValidator(new DelegatingOAuth2TokenValidator<>(expiry, new JwtIssuerValidator(ISSUER),
                new JwtClaimValidator<List<String>>("aud", aud -> aud != null && aud.contains("reports")),
                new JwtClaimValidator<String>("purpose", "service"::equals)));
        return result;
    }

    // Compare only scope authorities. Spring Security also records the bearer factor.
    static boolean permitsRefresh(Jwt verified) {
        var actor = new JwtAuthenticationConverter().convert(verified);
        var scopes = actor.getAuthorities().stream().map(a -> a.getAuthority())
                .filter(value -> value.startsWith("SCOPE_")).toList();
        return "report-worker-fixture".equals(actor.getName())
                && scopes.equals(List.of("SCOPE_reports.refresh"));
    }

    public static void main(String[] args) throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var trusted = generator.generateKeyPair();
        var other = generator.generateKeyPair();
        var verifier = decoder(trusted);
        var expiry = NOW.plusSeconds(60);
        assertTrue(permitsRefresh(verifier.decode(fixture(trusted, "reports", "service", "reports.refresh", expiry))));
        assertFalse(permitsRefresh(verifier.decode(
                fixture(trusted, "reports", "service", "reports.refresh admin.write", expiry))));
        assertFalse(permitsRefresh(verifier.decode(fixture(trusted, "reports", "service", "reports.read", expiry))));
        assertThrows(JwtException.class, () -> verifier.decode(
                fixture(trusted, "archive", "service", "reports.refresh", expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(
                fixture(trusted, "reports", "user", "reports.refresh", expiry)));
        assertThrows(JwtException.class, () -> verifier.decode(
                fixture(trusted, "reports", "service", "reports.refresh", NOW)));
        assertThrows(JwtException.class, () -> verifier.decode(
                fixture(other, "reports", "service", "reports.refresh", expiry)));
    }
}
~~~

## Inspect mutual peer evidence

~~~mission
check-mutual-peer-trust
~~~

~~~passage
study-svc-mtls
~~~
### Distinguish mutual TLS and certificate binding

Mutual TLS establishes both connection peers under a trust policy. Presentation of a certificate can also be bound to a token under an explicitly configured OAuth profile. Peer identity by itself does not authorize an operation. [OAuth mutual TLS](https://www.rfc-editor.org/rfc/rfc8705.html)

## Plan issuance and credential retirement

~~~mission
plan-machine-rotation
~~~

~~~passage
study-svc-workload
~~~
### Understand workload identity as managed issuance

Workload identity can provision short-lived credentials from trusted runtime evidence. The bootstrap mechanism and revocation or rotation remain explicit responsibilities.

~~~passage
study-svc-rotation
~~~
### Rotate and verify before retiring the old binding

Stage new trust before switching, prove overlap where allowed, then retire old material. Keep runtime credential acceptance and resource effects observable.

## Review the service policy

~~~mission
rotate-workload-proof-generations
~~~

~~~passage
study-svc-permissions
~~~
### Authorize the service for the exact operation

Use the smallest required service capabilities. Treat background operations and calls on behalf of users as independent authorization contracts.
