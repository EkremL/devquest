## Separate a label from its grant

~~~mission
inspect-device-directory
~~~

~~~passage
study-device-grant
~~~
### One authorization grant per client session

Build on the issuer store and rotation family from Sessions 6.2–6.4. Issuer records link a stable grant reference to an authenticated account and a client session. A phone and laptop can each hold an independent grant. Versions of a rotating credential remain in that grant’s lineage. Device here means a session boundary. One physical device can host several browsers or profiles, each with its own grant. A label, browser description or client-provided device ID does not authenticate the caller.

~~~passage
study-device-label
~~~
### Labels can collide

Allow a short, validated display label with an understandable fallback such as Phone app. Render it as text and let the authenticated owner rename it. A stable issuer reference identifies the record. Derive a Current marker from the verified grant or session binding. Treat client-supplied metadata as a display hint, even if it looks like a unique device name.

## Operate on an owner-scoped directory

~~~mission
revoke-one-device-grant
~~~

~~~passage
study-device-list
~~~
### Query by authenticated owner

A list projection can expose a stable management reference, display name, current marker, status, creation time and coarse last activity. Sort and paginate using a stable tie-breaker. This fixture uses a strict expiresAt > now cutoff. Production can keep the default view active-only and place expired or revoked records in restricted history. Resolve the owner from verified server-side authentication. Never include credential material, its stored verifier or raw fingerprints in the response.

~~~passage
study-device-revoke
~~~
### Withdraw by owner and reference

Apply ownership and active eligibility in the same protected mutation. Repeating the operation should leave the record withdrawn. Use an account-scoped not-found or no-op response according to the API contract and avoid leaking whether another account owns a reference. Revoke the renewal grant and keep its lineage available for investigations under the retention policy. Already issued access remains subject to the resource verifier rules from 6.5.

## Make capacity a transaction invariant

~~~mission
schedule-device-admission
~~~

~~~passage
study-device-cap
~~~
### Make every admission obey the same rule

Here, the issuer rejects new enrollment at capacity. An alternative product might revoke the oldest eligible grant and admit the new device in one transaction. Decide whether expired records count and ensure rotation within a grant consumes no new slot. With PostgreSQL READ COMMITTED, every admission writer can take the same existing account row lock, read a fresh active count in a subsequent statement and insert while holding the lock. Count and insert in separate autocommit statements permit stale reads. If a stronger isolation level reports a serialization failure, retry the entire transaction where appropriate. All enrollment paths must participate.

The Java 25 sample is an offline, single-process analog. It keeps eligibility private and checks ownership on withdrawal. The synchronized methods work only while all callers share the same Directory instance. Two independent replicas need a shared database invariant.

~~~java
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;

class DeviceAdmission {
    static final class Directory {
        private final Map<String, String> owners = new HashMap<>();

        synchronized boolean admit(String owner, String grant) {
            long active = owners.values().stream().filter(owner::equals).count();
            if (active >= 2 || owners.containsKey(grant)) {
                return false;
            }
            owners.put(grant, owner);
            return true;
        }

        synchronized boolean withdraw(String owner, String grant) {
            return owners.remove(grant, owner);
        }

        synchronized long activeFor(String owner) {
            return owners.values().stream().filter(owner::equals).count();
        }
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Device invariant failed");
        }
    }

    public static void main(String[] args) throws InterruptedException {
        var directory = new Directory();
        require(directory.admit("Ada", "laptop"));
        require(!directory.withdraw("Ben", "laptop"));
        var start = new CountDownLatch(1);
        var results = new boolean[2];
        Thread first = Thread.startVirtualThread(() -> {
            await(start);
            results[0] = directory.admit("Ada", "phone");
        });
        Thread second = Thread.startVirtualThread(() -> {
            await(start);
            results[1] = directory.admit("Ada", "tablet");
        });
        start.countDown();
        first.join();
        second.join();
        require(results[0] != results[1] && directory.activeFor("Ada") == 2);
        require(directory.withdraw("Ada", "laptop"));
        require(directory.admit("Ada", "replacement"));
        require(directory.admit("Ben", "independent"));
    }

    private static void await(CountDownLatch start) {
        try {
            start.await();
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new AssertionError(interrupted);
        }
    }
}
~~~

See [PostgreSQL explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html) and [READ COMMITTED snapshots](https://www.postgresql.org/docs/current/transaction-iso.html).

## Investigate signals without identifying a person

~~~mission
triage-session-evidence
~~~

~~~passage
study-device-signals
~~~
### Classify evidence and uncertainty

A new grant followed by an owner dispute is a useful investigation signal. Changes in network or coarse region can come from travel, carrier routing or VPNs. Compare known grant history, verified owner reports and timing. Investigate unusual combinations, apply step-up checks when proportionate and document uncertainty. Reuse detection from 6.4 reports recognized credential reuse. It cannot establish who held the credential.

~~~passage
study-device-privacy
~~~
### Collect what the decision needs

Start with account-scoped grant references, coarse timestamps and optional device labels. Avoid exact location and persistent cross-site identifiers without a clear operational purpose and appropriate controls. Treat labels and metadata as personal data even when abbreviated. Restrict access, define retention, keep secrets out of logs and favor bounded, coarse values over immutable raw telemetry.

## Review an integrated device-session policy

~~~mission
review-device-release
~~~

~~~passage
study-device-audit
~~~
### Record a privacy-aware security event

Capture actor, affected grant reference, recorded reason, outcome, request correlation and a server timestamp. Verify role-appropriate access, retention and integrity. Avoid passwords, refresh tokens, cookie values and raw device fingerprints. A transactional audit row or outbox can commit with the grant mutation. Use outcome and deduplication rules so retrying revocation does not invent a second state change. Record a declined admission when it helps explain a product decision.

Use the release review to connect ownership, quota and auditing. RFC 9700 discusses grant-linked refresh protections for OAuth. This directory is an application policy atop issuer state. Spring Security does not automatically create these records or enforce the cap. [RFC 9700, section 4.14](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14). Continue to the independent Assessment after validating the policy.
