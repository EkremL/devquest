## Trace machine identity and delegated context

~~~mission
inspect-workload-boundaries
~~~

~~~passage
study-svc-machine
~~~
### Give the workload an identity of its own

A machine identity is the verified principal of software executing the request. The reporting worker and the interactive API have separate identities so that each can receive narrow grants and be audited independently. A workload can represent itself regardless of whether an employee initiated the operation.

~~~passage
study-svc-account
~~~
### Bind a service account to managed ownership

A service account is an administratively managed principal. Assign an owner, environment boundary, permissions, review lifecycle and decommissioning policy. A deployment can use managed or provisioned evidence to authenticate as that account. Avoid a single shared identity for unrelated workers.

~~~passage
study-svc-user-context
~~~
### Carry user authority separately where required

The background worker acts under its assigned service permission. The API may need verified delegation and the represented user’s current record authorization. The service's own credentials do not replace that proof. Audit service identity and acting user separately when both are relevant.

## Compare credential mechanisms

~~~mission
compare-machine-credentials
~~~

~~~passage
study-svc-client-credentials
~~~
### Separate client authentication from the issued access token

Under OAuth’s Client Credentials grant a confidential client authenticates to the authorization server and requests access under the server policy. The resource receives the resulting access token, not the original client authentication material. The flow is for the client's own authority or prearranged access. It does not introduce a human subject. [OAuth Client Credentials](https://www.rfc-editor.org/rfc/rfc6749.html)

~~~passage
study-svc-api-key
~~~
### Limit API-key custody and permissions

A provisioned API key is a bearer secret under this fixture. A resource or gateway identifies the owning service through trusted registration and applies separate policy. Protect transport, avoid logging key values, scope usage, and make rotation and revocation part of the design. A key identifier alone is not proof of possession.

~~~passage
study-svc-signed
~~~
### Verify a signed service credential in its own profile

A signed token needs trusted signature, expected issuer, audience, lifetime and token-purpose checks. Matching public keys do not make arbitrary token types interchangeable. The exact Java 25 example uses generated non-production RSA keys, Spring Security 7.1.0 and Nimbus. It checks the fixed effective expiry boundary and separates verified identity from a narrowly defined scope rule. It has no real issuer or network path. [Spring Resource Server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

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

With mutual TLS both peers authenticate during the handshake under deployed trust, validity and peer-identity rules. The application still enforces operation permissions. In RFC 8705, mutual-TLS OAuth client authentication and certificate-bound access tokens are distinct features that can be used separately. A certificate-bound access token adds a resource-side binding check against the presented client certificate. This browser lab models ordinary mutual TLS only. [OAuth mutual TLS](https://www.rfc-editor.org/rfc/rfc8705.html)

## Plan issuance and credential retirement

~~~mission
plan-machine-rotation
~~~

~~~passage
study-svc-workload
~~~
### Understand workload identity as managed issuance

A workload identity platform can attest a deployed workload and issue automatically renewed evidence. SPIFFE is one example and supports X.509 and JWT identity documents. Other platforms vary. Automating issuance and renewal reduces static secret distribution while leaving trust roots, policies, renewal and incident handling to operate.

~~~passage
study-svc-rotation
~~~
### Rotate and verify before retiring the old binding

Stage the replacement, verify cutover, and retire the old credential after the overlap required by your contract. Short-lived evidence reduces stale-credential lifetime but still depends on renewal and trust. Monitor consumers and expirations. Compromise can require faster trust withdrawal than planned rotation.

## Review the service policy

~~~mission
verify-service-permissions
~~~

~~~passage
study-svc-permissions
~~~
### Authorize the service for the exact operation

A valid service credential establishes the caller and its scoped authority. The resource chooses which identity may invoke which operation. The fixture rejects an overly broad grant under its specific read or refresh policy. A general OAuth resource often checks a required scope rather than requiring that it be the only scope, so describe the policy deliberately.
