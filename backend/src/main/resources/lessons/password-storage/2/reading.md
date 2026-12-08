## Inspect two stored verifiers

~~~mission
compare-real-verifier-fixtures
~~~

~~~passage
study-password-hashing
~~~
### Password hashing

A password verifier is a one-way derived value produced by a password-specific adaptive function. Derivation alone does not authenticate a request. Verification checks a submitted password against the existing encoded record and the application applies its other account checks separately.

~~~passage
study-password-encryption
~~~
### Why passwords are not encrypted for storage

Encryption retains a decryption path protected by a key. Password authentication needs a yes-or-no comparison. A one-way verifier avoids keeping a general password recovery capability. Storage encryption can serve as an additional layer for the database or backups.

~~~passage
study-password-salts
~~~
### Salts

The two stored records were produced by Spring Security 7.1.0 using the same fictional string and randomly generated salts. Pick one candidate at a time and compare its recorded matches results. The browser displays fixed evidence. For new values generate a fresh salt for each encoding. Store it with the verifier. This prevents identical raw values from routinely producing identical stored values and prevents one precomputed result from applying across different salts. Salts are not secrets and do not replace adequate work factor.

## Budget verification capacity

~~~mission
budget-password-work
~~~

~~~passage
study-work-factors
~~~
### Work factors

Increasing cost increases work for both the defender and offline guessing. Measure latency and peak concurrency on representative deployment hardware. A capacity estimate is useful for planning; it cannot substitute for load tests or protection against costly repeated requests.

~~~passage
study-bcrypt
~~~
### BCrypt

BCrypt's log cost increases the work roughly by a factor of two per increment. BCrypt implementations have a 72-byte input boundary, which may arrive well before a Unicode character limit. Check the actual encoder contract and use an appropriate format for the supported input length. Never silently truncate an accepted secret. The final bench compares 72 and 74 UTF‑8 bytes at the encode boundary of the installed BCrypt encoder. Its Argon2id latency and memory numbers are illustrative. Worker count, per-operation memory and peak arrival rate all affect whether the profile is viable.

~~~passage
study-argon2
~~~
### Argon2 overview

Argon2id allows memory, iterations and parallelism to be tuned. Multiply per-operation memory by peak simultaneous verifications when sizing the application. Spring Security 7.1's Argon2PasswordEncoder uses Bouncy Castle. Measure the chosen implementation rather than inferring throughput from parameters alone.

~~~passage
study-pbkdf2
~~~
### PBKDF2 overview

PBKDF2 repeatedly computes a keyed pseudorandom function such as HMAC-SHA-256. Its iteration count is a CPU work control; it does not offer an Argon2-style memory cost. If policy requires regulated implementations, check the actual provider and deployment requirements. An algorithm name alone does not establish compliance. [Spring Security password storage](https://docs.spring.io/spring-security/reference/7.1/features/authentication/password-storage.html)

## Trace a rolling format upgrade

~~~mission
trace-password-upgrade
~~~

~~~passage
study-delegating-encoder
~~~
### `DelegatingPasswordEncoder`

A DelegatingPasswordEncoder stores values as {id}encodedPassword. Its configured ID for encoding selects the writer. The ID on an existing record selects a reader. Missing or unknown IDs normally fail unless an explicit fallback has been set. Treat them as inventory errors to resolve with a bounded policy; never fall back to accepting plaintext.

~~~passage
study-hash-migration
~~~
### Hash migration strategy

Keep explicitly supported old readers while writing the current format. Upgrade an old verifier after a successful matches call while the submitted value is available. Persist conditionally against the previously read record or its version so the upgrade cannot overwrite a concurrent reset. Dormant accounts may require a separate reset plan. An old verifier alone cannot recover the password.

### Run a verified upgrade against Spring Security 7.1

The fixture’s low BCrypt costs keep this example quick. Choose a production encoder and cost using the policy and capacity checks above. This example returns the proposed value; a real repository must apply the conditional update.

~~~java
import java.util.Map;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;

class PasswordUpgradeExample {
    static String proposedUpgrade(DelegatingPasswordEncoder encoder,
                                  CharSequence supplied, String stored) {
        if (!encoder.matches(supplied, stored)) return stored;
        return encoder.upgradeEncoding(stored) ? encoder.encode(supplied) : stored;
    }

    public static void main(String[] args) {
        var old = new BCryptPasswordEncoder(4);
        var current = new DelegatingPasswordEncoder("bcrypt-next",
            Map.of("bcrypt-old", old, "bcrypt-next", new BCryptPasswordEncoder(5)));
        var fixture = "violet-glass-paper-fixture";
        var previous = "{bcrypt-old}" + old.encode(fixture);
        var upgraded = proposedUpgrade(current, fixture, previous);
        if (!upgraded.startsWith("{bcrypt-next}") || !current.matches(fixture, upgraded)
            || !previous.equals(proposedUpgrade(current, "other-fixture", previous))
            || current.upgradeEncoding(upgraded) || current.matches("other-fixture", upgraded)) {
            throw new AssertionError("Verification or upgrade failed");
        }
        if (old.encode(fixture).equals(old.encode(fixture))) {
            throw new AssertionError("Two independent salts should differ");
        }
    }
}
~~~

## Debug a verifier decision

~~~mission
verify-password-evidence
~~~

~~~passage
study-password-comparison
~~~
### Password comparison

Call matches(raw, stored) with the original submitted value and the encoded record. The reader uses the stored parameters and salt. Calling encode(raw) again creates a new salt, so comparing fresh encodings by string equality can reject a valid password. A verifier also deserves restricted access. An older record can be verified through its registered reader. If a reset commits between that match and a proposed upgrade, an exact version predicate leaves the newer record in place.

~~~passage
study-password-logging
~~~
### Never logging raw passwords

Allowlist a correlation ID, category and bounded outcome for troubleshooting. Keep the raw password, password verifier and whole request body out of application logs, tracing attributes, exception messages and request capture. Apply the policy to error paths and telemetry libraries as well as the controller.

## Approve the password rollout

~~~mission
verify-conditional-verifier-rollout
~~~

~~~passage
study-password-policy
~~~
### Password policy trade-offs

Prefer meaningful length and a blocklist over character-class rules and routine rotation. NIST SP 800-63B-4 requires at least 15 characters for single-factor passwords and permits eight when the password is only part of MFA. It recommends accepting at least 64 characters and prohibits truncation. Do not conflate a character policy with a format's byte limit. Decide case and Unicode handling explicitly, preserve spaces, and test the chosen representation consistently. Review verifier capacity, login throttling, and the failure paths that must keep diagnostics free of secrets. [NIST password verifiers](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver)
