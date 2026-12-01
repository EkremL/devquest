## Move the active renewal record

~~~mission
run-rotation-transition
~~~

~~~passage
study-rotation-once
~~~
### One-time refresh-token use

In this issuer design, a verified refresh credential is eligible for one successful renewal. The eligibility check includes the authoritative record and its state. A rolled-back operation does not consume the credential. The client-facing response is separate from the commit, as shown in Session 6.3.

~~~passage
study-rotation-change
~~~
### Rotation

The issuer commits the predecessor replacement and new active successor together. The client replaces its local record after receiving confirmation. OAuth allows a new refresh token in the refresh response. The OAuth security best current practice specifies rotation or sender-constraining for public-client refresh tokens. The app models rotation handling only. Spring Security Resource Server does not create this issuer storage or process. [RFC 6749 refresh grant](https://www.rfc-editor.org/rfc/rfc6749.html#section-6) [RFC 9700 refresh-token protection](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14.2)

## Inspect the stored lineage

~~~mission
inspect-rotation-lineage
~~~

~~~passage
study-rotation-family
~~~
### Token family

A family represents one evolving issuer grant in this model. A stable family key and a predecessor-to-successor reference retain the relationship across renewals. An independently signed-in device can have another grant. Combining them into one family would expand the effects of a containment decision.

~~~passage
study-rotation-retired
~~~
### Replaced token

A replaced row remains historical but is no longer eligible. Keep enough lineage to classify later verified reuse and locate the active successor. Sending an old credential does not authorize returning its successor.

## Classify evidence before containment

~~~mission
trace-rotation-reuse
~~~

~~~passage
study-rotation-reuse
~~~
### Reuse detection

Detect reuse only after the presented credential has passed proof for a known record that was already replaced. An unknown selector, missing record, or mismatching verifier is an ordinary failure and supplies no verified family evidence. Preserve internal reason codes and return a controlled public failure.

~~~passage
study-rotation-theft
~~~
### Possible token theft

A second verified presentation after replacement is a containment signal. A lost response or duplicate client operation can also explain it. The issuer generally cannot attribute the presentation to one party from the token event alone. Inspect sanitized server evidence and client timing without retaining any credential values.

~~~passage
study-rotation-family-stop
~~~
### Revoking the token family

Under the strict rotation policy in RFC 9700's example, a verified reuse signal causes withdrawal of the active refresh token for that grant, requiring fresh authorization. A family-level revocation marker can make all rows under that grant ineligible. Independent families remain in scope of their own rules. Issued access credentials still follow their resource-side validation policies. [OAuth Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14.2)

## Resolve competing renewal claims

~~~mission
serialize-rotation-writers
~~~

~~~passage
study-rotation-races
~~~
### Race conditions

Two decisions can observe the same eligible record. Atomicity of each transaction protects its own writes, but relying only on an earlier read can leave an invalid cross-request outcome. Protect eligibility at the write boundary with a row lock followed by validation, or a conditional update that checks expected state or version. Check the affected row count. Protect family state too when revocation can race with renewal.

~~~passage
study-rotation-concurrent
~~~
### Concurrent refresh requests

The exercise chooses a winner over the same predecessor. The other operation cannot issue another successor. In PostgreSQL Read Committed, an update waiting on a concurrent writer can re-evaluate its predicate against the changed row. A zero-row update authorizes no successor. Retry classification is a distinct decision. [PostgreSQL transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html)

### Run the guarded transition offline

Two fixture operations capture the same immutable snapshot. A Java atomic compare-and-set models a guarded state change. This is a concurrency illustration, not an implementation of a PostgreSQL transaction or an issuer. A failed staged write publishes no snapshot.

~~~java
import java.util.concurrent.atomic.AtomicReference;

class RotationClaimExample {
    record Family(int version, String activeRow) {}

    static boolean replace(AtomicReference<Family> store, Family observed,
                           String successor, boolean stagingSucceeded) {
        return stagingSucceeded && store.compareAndSet(
            observed, new Family(observed.version() + 1, successor));
    }

    public static void main(String[] args) {
        var store = new AtomicReference<>(new Family(1, "sample-predecessor"));
        var firstRead = store.get();
        var secondRead = store.get();
        if (replace(store, firstRead, "sample-unused", false)
                || !store.get().equals(firstRead)
                || !replace(store, secondRead, "sample-winner", true)
                || replace(store, firstRead, "sample-duplicate", true)
                || !store.get().equals(new Family(2, "sample-winner"))) {
            throw new AssertionError("Unexpected guarded state transition");
        }
    }
}
~~~

## Review the incident response

~~~mission
release-rotation-response
~~~

~~~passage
study-rotation-false-positive
~~~
### False-positive trade-offs

A strict policy can require reauthentication after a delayed duplicate or lost response. Client-side coordination and bounded retries can reduce accidental duplicate renewals, but the server must still defend the one-successor invariant. A retry that adds uncertainty needs a documented security policy. Never use arrival proximity or a text label as proof of client identity. Keep internal audit facts separate from public error details. The incident workbench retains strict containment and verifies both isolation and legitimate reauthentication.
