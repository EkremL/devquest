## Inspect the credential envelope

~~~mission
inspect-opaque-renewal-custody
~~~

~~~passage
study-model-opaque
~~~
### Opaque refresh tokens

An opaque handle carries no client-readable policy under this issuer profile. Its appearance cannot establish the account, device or current renewal status.

~~~passage
study-model-entropy
~~~
### Randomness and entropy

Compare identical wire shapes with different issuance receipts. Use a cryptographically secure random source and verify generation provenance separately from the value’s encoding.

## Compare storage representations

~~~mission
choose-refresh-verifier
~~~

~~~passage
study-model-hash
~~~
### Token hashing

Retain a suitable verifier for a high-entropy handle rather than its bearer value. Deterministic comparison can support lookup under the chosen design. Keep both forms out of public evidence.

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

The issuer’s row records lifecycle state, account association and a device-grant reference. The client holds a different artifact and cannot author these fields.

~~~passage
study-model-user
~~~
### User association

Bind the row to the authorized account on issuance. The current association can constrain renewal or support withdrawal across the account.

~~~passage
study-model-device
~~~
### Device association

Keep each authorized device grant separately addressable. A friendly device name is a presentation label and cannot establish ownership.

## Demarcate the session timeline

~~~mission
trace-refresh-record-state
~~~

~~~passage
study-model-created
~~~
### Creation time

An issuer-generated creation timestamp helps explain age and ordering. It remains a separate fact from the expiry and withdrawal times.

~~~passage
study-model-expiry
~~~
### Expiration time

At the fixture’s exclusive cutoff the record cannot renew, even when it remains available for inspection.

~~~passage
study-model-revoked
~~~
### Revocation time

Store the authoritative withdrawal decision independently of expiry. Compare an expired row with a deliberately retired one.

~~~passage
study-model-replacement
~~~
### Replacement linkage

Record the predecessor and successor relationship so later decisions can distinguish retired evidence, retained lineage and currently eligible state.

## Review lookup and cleanup together

~~~mission
verify-renewal-record-retention
~~~

~~~passage
study-model-indexes
~~~
### Database indexes

Index a deterministic lookup field and consider the account, expiry and linkage queries the issuer needs. Finding a row describes location, not the authorization result.

~~~passage
study-model-cleanup
~~~
### Cleanup strategy

Select rows using retention policy as well as eligibility. The tray’s unlinked expired record can be removed after its retention cutoff. Linked and in-window records remain.
