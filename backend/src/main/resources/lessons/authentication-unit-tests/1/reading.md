## Trace the registration dependencies

~~~mission
trace-registration-unit
~~~

~~~passage
study-unit-registration
~~~
### Observe the save boundary

Start from the registration and login services in Module 3 and the test-layer plan in 8.1. Stub lookup for an available or existing name. On success capture the account handed to the repository and assert that only the encoder output is saved. A duplicate or encoding failure should prevent persistence under this contract. A substitute repository proves calls and arguments. Concurrent uniqueness requires the database.

## Separate account state from matching proof

~~~mission
cover-account-unit-states
~~~

~~~passage
study-unit-login
~~~
### Assert both the outcome and issuance

Provide controlled fixtures for matching, incorrect and unknown identities. Use approved generic public failure behavior separately from internal reasons. Verify exactly one issuance on the accepted path and no issuance on rejected paths. An issuer mock verifies the request to issue a credential. It does not verify signing.

~~~passage
study-unit-lock
~~~
### Check the recovery policy

Use an injected Clock or explicit time. Test while the hold is active and at its expiry, using the service's documented equality rule. Consider whether the provider checks state before proof. Avoid asserting incidental call order unless order is part of the contract.

~~~passage
study-unit-disable
~~~
### Set every other condition to valid

A disabled account with otherwise matching proof isolates the state gate. Assert no session, access credential or refresh grant is created. Apply deliberate re-enable behavior and keep this case distinct from a temporary lock.

## Choose assertions that establish the guarantee

~~~mission
compare-auth-unit-assertions
~~~

~~~passage
study-unit-hash
~~~
### Verify a real encoder through matching

BCrypt salts each encoding. Compare the fixture through PasswordEncoder.matches and reject a different fixture. Do not assert equality between newly generated salted hashes. In service tests stub the encoder output and verify it was persisted. Test the configured real encoder separately.

The offline Java 25 example uses Mockito, JUnit and Spring Security's real BCrypt encoder. It verifies a denied login has no issuer interactions, an allowed login issues once, and a zero-tolerance time predicate rejects equality. It contains no JWT signing or network calls.

~~~java
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class AuthUnitEvidence {
    interface Issuer { void issue(String subject); }

    static boolean login(boolean enabled, boolean verified, Issuer issuer) {
        if (!enabled || !verified) {
            return false;
        }
        issuer.issue("subject-fixture");
        return true;
    }

    static boolean beforeExpiry(Clock clock, Instant expiry) {
        return clock.instant().isBefore(expiry);
    }

    public static void main(String[] args) {
        var issuer = mock(Issuer.class);
        assertFalse(login(false, true, issuer));
        assertFalse(login(true, false, issuer));
        verifyNoInteractions(issuer);
        assertTrue(login(true, true, issuer));
        verify(issuer).issue("subject-fixture");
        verifyNoMoreInteractions(issuer);

        var encoder = new BCryptPasswordEncoder(4);
        var hash = encoder.encode("fictional-example");
        assertTrue(encoder.matches("fictional-example", hash));
        assertFalse(encoder.matches("different-example", hash));

        var expires = Instant.parse("2030-01-01T00:00:00Z");
        assertTrue(beforeExpiry(Clock.fixed(expires.minusNanos(1), ZoneOffset.UTC), expires));
        assertFalse(beforeExpiry(Clock.fixed(expires, ZoneOffset.UTC), expires));
    }
}
~~~

The sample uses a low cost to keep this standalone fixture fast. Deployments require a separately selected cost. [Spring Security password storage](https://docs.spring.io/spring-security/reference/7.1/features/authentication/password-storage.html).

~~~passage
study-unit-generation
~~~
### Verify the generated artifact independently

For a real generator test, use ephemeral fixture keys and verify the result with the configured verification algorithm and public key. Independently assert subject, issuer, audience, issue time and lifetime under the application contract. A mocked signer test can check the claims handed to the signer. A nonempty output says little about either behavior.

~~~passage
study-unit-validation
~~~
### Make the clock part of the test data

Test verification inputs independently and include cases for unexpected issuer, mismatched audience and expired credentials. RFC 7519 requires the current time to precede exp, while allowing small configured leeway. Test the known tolerance boundary and use a fixed clock. The example tests only a zero-tolerance time rule. [RFC 7519 expiration](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.4).

## Observe requested refresh transitions

~~~mission
trace-refresh-unit
~~~

~~~passage
study-unit-refresh
~~~
### Test eligibility before the write interaction

Fixture decisions cover current verified proof, expiry equality, an unverified proof, and revoked state. Assert both the outcome and absence of forbidden calls on rejection. Use isolated fictional grant references rather than stored credentials.

~~~passage
study-unit-reuse
~~~
### Distinguish an unverified proof from verified reuse

Reuse handling applies according to the configured issuer policy only after verifying the evidence associated with a retired grant. In the strict fixture, the former family is contained. A failed comparison supplies no verified reuse evidence. Confirm the scope of the containment call and avoid making actor-attribution claims.

## Detect regressions and isolate the persistence claim

~~~mission
detect-auth-unit-regressions
~~~

~~~passage
study-unit-rotation
~~~
### Verify intent in a unit, outcomes in a transaction test

Assert that successful renewal requests one guarded transition for the expected predecessor, successor and family. A mock returning success proves only that service logic responded to that result. Against isolated PostgreSQL, coordinate concurrent fixture operations and verify exactly one committed successor, preserved predecessor history, rollback and retry behavior. Keep a separate test for application service decisions so persistence failures are diagnosable. Continue to Assessment when the evidence plan is complete.
