## Inspect two stored verifiers

~~~mission
inspect-verifier-cutaway
~~~

~~~passage
study-password-hashing
~~~
### Password hashing

The two records disagree byte for byte. Both can still verify the same candidate. Compare their salts and try the negative control: a verifier answers a one-way comparison, while account eligibility remains a separate check.

~~~passage
study-password-encryption
~~~
### Why passwords are not encrypted for storage

A decryption key restores plaintext. Password verification needs only a yes or no; a one-way function avoids keeping a recovery path. Storage encryption can independently protect backups or database volumes.

~~~passage
study-password-salts
~~~
### Salts

The Salt lens highlights a different input in each record. The BCrypt reader reuses the salt from the record under review. A fresh encoding generates a fresh salt. Salts can be stored openly inside the verifier and call for a suitable work factor alongside them.

## Budget verification capacity

~~~mission
fit-derivation-budget
~~~

~~~passage
study-work-factors
~~~
### Work factors

Move the worker limit until each constraint fails in turn. Cost slows verification and offline guessing. Use representative hardware and measure peak concurrency before setting a real limit.

~~~passage
study-bcrypt
~~~
### BCrypt

The Work lens shows BCrypt’s log cost. Each increment roughly doubles the work. Its encoder has a 72-byte input boundary. At the final station, two similarly sized Unicode inputs fall on opposite sides of that boundary.

~~~passage
study-argon2
~~~
### Argon2 overview

Argon2id exposes memory, iteration and parallelism settings. In the capacity model, memory per operation multiplied by simultaneous workers gives the working set. Spring Security 7.1’s Argon2PasswordEncoder uses Bouncy Castle.

~~~passage
study-pbkdf2
~~~
### PBKDF2 overview

PBKDF2 iterates a pseudorandom function such as HMAC-SHA-256. Its iteration count controls CPU work. The algorithm name alone tells you little about the actual provider, measured cost or compliance. [Spring Security password storage](https://docs.spring.io/spring-security/reference/7.1/features/authentication/password-storage.html)

## Trace a rolling format upgrade

~~~mission
rewire-encoder-registry
~~~

~~~passage
study-delegating-encoder
~~~
### `DelegatingPasswordEncoder`

The ID on an existing record chooses its reader. The configured writer chooses the ID for a new record. Disconnect the old reader after moving the writer to see why a new-format write proves nothing about old storage. Unknown IDs normally fail unless an explicit fallback is configured.

~~~passage
study-hash-migration
~~~
### Hash migration strategy

After a successful match, the currently submitted candidate is available for re-encoding. A conditional write lets the new verifier replace only the previously read version. Long-inactive accounts may need a separate reset plan.

### Run a verified upgrade against Spring Security 7.1

The low fixture costs keep this check quick. Use production capacity and policy to select the real algorithm and parameters. The example proposes a value. The repository owns the conditional write.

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
repair-verifier-audit
~~~

~~~passage
study-password-comparison
~~~
### Password comparison

Replay both fixtures after switching to `matches(raw, stored)`. A new encode uses a fresh salt, so comparing that string to the stored verifier can falsely reject the original candidate.

~~~passage
study-password-logging
~~~
### Never logging raw passwords

A correlation ID and a bounded outcome are enough here. Keep passwords, verifiers and whole request bodies out of logs, tracing attributes and exceptions as well as the application response.

## Approve the password rollout

~~~mission
replay-verifier-write-race
~~~

~~~passage
study-password-policy
~~~
### Password policy trade-offs

Measure input in bytes before choosing a writer. NIST’s current guidance requires 15 characters for single-factor passwords, permits eight when part of MFA and recommends supporting at least 64 characters, with no truncation. Use a blocklist and login throttling. Set Unicode handling explicitly and test it consistently. [NIST password verifiers](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver)
