## Inspect the credential envelope

~~~mission
inspect-refresh-secret-shape
~~~

~~~passage
study-model-opaque
~~~
### Opaque refresh tokens

In this issuer design, the client-held refresh value is an opaque handle. It reveals no application claims and has no standalone meaning without the issuer's trusted record. OAuth does not prescribe a universal refresh-token format. A Resource Server validates access credentials independently. [RFC 6749 refresh credentials](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

~~~passage
study-model-entropy
~~~
### Randomness and entropy

Draw independent random bytes from a cryptographically strong generator such as Java's SecureRandom. In this application's example, 32 uniformly random bytes provide a 256-bit input space before encoding. Base64url makes the bytes transportable and does not add entropy. A long value derived only from a timestamp or visible identifier can still be predictable. The exercise uses source labels and length, never actual credentials. [Java SE 25 SecureRandom](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/security/SecureRandom.html)

## Compare storage representations

~~~mission
choose-refresh-verifier
~~~

~~~passage
study-model-hash
~~~
### Token hashing

The issuer can keep a digest of a high-entropy handle and derive the same digest when the client presents it. No decryption is needed. A digest cannot be used as a substitute for the input under this design. Encoding alone is reversible and keeping recoverable ciphertext changes the key and access responsibilities. A leaked digest still deserves protection, and hashing cannot repair a predictable input. An implementation may use a keyed verifier if it can manage the key safely. Leave actual credential bytes out of logs.

### Compare published test vectors offline

The values below are public test labels and carry no credentials. SHA-256 illustrates the digest representation. In the model, issuance and cryptographically strong randomness are separate responsibilities. This example validates digest length and comparison behavior.

~~~java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

class RefreshVerifierExample {
    static byte[] digest(String publicVector) throws NoSuchAlgorithmException {
        return MessageDigest.getInstance("SHA-256")
            .digest(publicVector.getBytes(StandardCharsets.UTF_8));
    }

    public static void main(String[] args) throws Exception {
        var stored = digest("public test vector alpha");
        if (stored.length != 32
                || !MessageDigest.isEqual(stored, digest("public test vector alpha"))
                || MessageDigest.isEqual(stored, digest("public test vector beta"))) {
            throw new AssertionError("Unexpected verifier result");
        }
    }
}
~~~

## Inspect the refresh-session record

~~~mission
inspect-refresh-session-relations
~~~

~~~passage
study-model-entity
~~~
### Refresh-session entity

A refresh-session record models one issuer-side renewal credential in this example. It stores a verifier and lifecycle metadata with a stable internal row identity. An explicit status can be derived from creation, expiry and revocation timestamps. Domain constraints and transactional validation should agree on the meaning of those fields. Spring Security Resource Server does not create this custom persistence for the application.

~~~passage
study-model-user
~~~
### User association

The issuer records the application account established when it authorized the session. A foreign key protects reference integrity, while the renewal service checks whether the account is currently eligible. A submitted account label does not replace that relationship.

~~~passage
study-model-device
~~~
### Device association

Store a relation to the issuer's session or installation registration when the product supports per-device management. A display label can help identify the record. It is not cryptographic proof of possession. Avoid treating a caller-supplied device name as a trusted binding.

## Demarcate the session timeline

~~~mission
trace-refresh-record-state
~~~

~~~passage
study-model-created
~~~
### Creation time

Record createdAt from a trusted server clock when the record is issued. Creation supports age checks and audit decisions. Specify timestamp precision and use an absolute Instant in Java. The fixture rejects times before issuance.

~~~passage
study-model-expiry
~~~
### Expiration time

An exclusive expiresAt is the eligibility cutoff. An issued record is eligible strictly before expiry and only while it satisfies the other policy checks. An equal timestamp is already expired, even if a cleanup job has not run.

~~~passage
study-model-revoked
~~~
### Revocation time

A non-null revokedAt records a withdrawal of renewal rights. Future renewals must respect the enforced revocation immediately under this model. Already issued access tokens have their own acceptance rules and lifetime.

~~~passage
study-model-replacement
~~~
### Replacement linkage

An optional successor ID links the previous refresh record to its replacement. Define what ends the predecessor's eligibility alongside the link. Linkage alone is historical evidence, not an authorization check. Keep referenced history until the retention policy permits cleanup. Rotation and reuse logic belong to later sessions.

## Review lookup and cleanup together

~~~mission
release-refresh-session-model
~~~

~~~passage
study-model-indexes
~~~
### Database indexes

A unique verifier index supports deterministic lookup and enforces uniqueness. An account-first index can support listing sessions for one account, and an expiry index can help bounded cleanup where the query and selectivity justify it. Review actual query plans and avoid duplicating indexes. PostgreSQL enforces a unique constraint with an index. [PostgreSQL unique indexes](https://www.postgresql.org/docs/18/indexes-unique.html)

~~~passage
study-model-cleanup
~~~
### Cleanup strategy

Eligibility checks belong on the renewal path and run even while old rows remain. Delete eligible historical records in bounded batches after the retention cutoff, while protecting required audit history and referenced rows. Track the database clock, batch completion and operational impact. Retention and cleanup do not revoke an otherwise accepted credential.
