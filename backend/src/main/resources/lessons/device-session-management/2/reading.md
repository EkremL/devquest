## Separate a label from its grant

~~~mission
compare-tab-and-device-grants
~~~

~~~passage
study-device-grant
~~~
### One authorization grant per client session

Bind each issuer grant to the authorized account and an explicit device-session association. Same-profile tabs in the fixture share that association. An independent phone profile has its own.

~~~passage
study-device-label
~~~
### Labels can collide

Rename the phone display label and inspect the unchanged grant reference. Labels help a person recognize an entry and cannot establish identity or authorization.

## Operate on an owner-scoped directory

~~~mission
revoke-one-device-grant
~~~

~~~passage
study-device-list
~~~
### Query by authenticated owner

List only the authenticated account’s granted scope. Return minimum useful metadata, such as label and last activity, while withholding verifier material.

~~~passage
study-device-revoke
~~~
### Withdraw by owner and reference

Verify ownership before changing the selected grant. The affected profile loses renewal while the separate profile remains eligible under this policy.

## Make capacity a transaction invariant

~~~mission
verify-device-admission-slots
~~~

~~~passage
study-device-cap
~~~
### Make every admission obey the same rule

Make the active-grant limit an account-scoped invariant. The board refuses a third grant at capacity. Real implementations must make counting and admission consistent across concurrent writers.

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

Treat a device label, a new location or unusual activity as a signal for review. A signal does not identify a person or establish a policy violation.

~~~passage
study-device-privacy
~~~
### Collect what the decision needs

Collect and display only evidence justified by policy. Limit access to diagnostics and retention. Avoid exposing exact network or device fingerprints in ordinary listings.

## Review an integrated device-session policy

~~~mission
review-device-release
~~~

~~~passage
study-device-audit
~~~
### Record a privacy-aware security event

Record the bounded operation, outcome, an approved actor or account reference and the reason for scope. Keep raw or derived renewal credentials out of the record.

Use the release review to connect ownership, quota and auditing. RFC 9700 discusses grant-linked refresh protections for OAuth. This directory is an application policy atop issuer state. Spring Security does not automatically create these records or enforce the cap. [RFC 9700, section 4.14](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14). Continue to the independent Assessment after validating the policy.
