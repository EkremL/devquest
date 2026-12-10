## Trace the registration dependencies

~~~mission
inspect-authentication-call-receipt
~~~

~~~passage
study-unit-registration
~~~
### Observe the save boundary

Keep storage and hashing behind explicit collaborators. An eligible registration supplies the encoded value and expected normalized input. Duplicate or rejected registration should avoid unnecessary writes and issuance.

## Separate account state from matching proof

~~~mission
cover-account-unit-states
~~~

~~~passage
study-unit-login
~~~
### Assert both the outcome and issuance

Exercise both a verified ordinary login and a refused proof. Assert what was delegated and which side effects were avoided without recording actual credentials.

~~~passage
study-unit-lock
~~~
### Check the recovery policy

Use a fixed locked-account fixture and assert the observed decision path. This activity’s service checks account state before verification. Another implementation may order checks differently.

~~~passage
study-unit-disable
~~~
### Set every other condition to valid

A disabled account stays ineligible under the defined policy. Verify the returned result and absence of issuer work, independent of other eligibility checks.

## Choose assertions that establish the guarantee

~~~mission
compare-auth-unit-assertions
~~~

~~~passage
study-unit-hash
~~~
### Verify a real encoder through matching

Assert the encoding contract and use a real encoder fixture where algorithm or representation matters. An exact fixture comparison must account for salts and output variation.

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

Capture the nonsecret claim inputs or issuance request in a unit test. A recording stub proves delegation, while real signature correctness needs the actual cryptographic component.

~~~passage
study-unit-validation
~~~
### Make the clock part of the test data

Inject time and policy where appropriate. Verify acceptable and rejected credential metadata at the intended boundary. Avoid assuming that parsed data has already been authenticated.

## Observe requested refresh transitions

~~~mission
trace-refresh-unit
~~~

~~~passage
study-unit-refresh
~~~
### Test eligibility before the write interaction

Assert that eligible renewal reads the correct authoritative state and requests a bounded transition. Preserve no-write evidence for an ineligible case.

~~~passage
study-unit-reuse
~~~
### Distinguish an unverified proof from verified reuse

Distinguish a retired credential fixture from a missing record. Test the configured decision and its explicit effects while preserving unrelated state.

## Detect regressions and isolate the persistence claim

~~~mission
audit-renewal-unit-effects
~~~

~~~passage
study-unit-rotation
~~~
### Verify intent in a unit, outcomes in a transaction test

Observe the predecessor and replacement contract separately. Unit evidence proves requested operations. Actual atomicity, locking and rollback need integration with the real store.
