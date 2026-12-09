## Move the active renewal record

~~~mission
schedule-conditional-renewal-workers
~~~

~~~passage
study-rotation-once
~~~
### One-time refresh-token use

The fixture permits one successful use of the eligible predecessor. Neither worker’s observation consumes it. The durable change occurs when the conditional write commits.

~~~passage
study-rotation-change
~~~
### Rotation

An accepted rotation records a successor and retires its predecessor together. Reversing the schedule changes the winning worker while preserving the one-successor invariant.

## Inspect the stored lineage

~~~mission
inspect-rotation-lineage
~~~

~~~passage
study-rotation-family
~~~
### Token family

A family connects the original grant to its successors under the same issuer policy. Track a separate grant independently so action on one family has the intended scope.

~~~passage
study-rotation-retired
~~~
### Replaced token

Retirement ends eligibility at commit. The historical row can remain available for lineage and incident evidence under a retention policy.

## Classify evidence before containment

~~~mission
trace-rotation-reuse
~~~

~~~passage
study-rotation-reuse
~~~
### Reuse detection

A verified presentation corresponding to a retired grant can trigger the declared reuse policy. First establish the trusted row, proof and lineage. An unknown value cannot establish that event.

~~~passage
study-rotation-theft
~~~
### Possible token theft

Reuse can be consistent with exposure, but it does not identify an actor. A committed operation followed by missing delivery can produce similar issuer evidence. Document what remains unknown.

~~~passage
study-rotation-family-stop
~~~
### Revoking the token family

Under the stated containment profile, withdraw the active successor in the affected family. The independent family stays eligible. [OAuth security guidance](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14)

## Resolve competing renewal claims

~~~mission
serialize-rotation-writers
~~~

~~~passage
study-rotation-races
~~~
### Race conditions

Both workers can read v1 before either writes. Retire it only when the expected version and eligibility still hold. A declined conditional write must not insert another successor.

~~~passage
study-rotation-concurrent
~~~
### Concurrent refresh requests

Test both orders under the same stored invariant. Model database transaction isolation and affected row checks explicitly when implementing the flow. [PostgreSQL Read Committed](https://www.postgresql.org/docs/18/transaction-iso.html)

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
verify-scoped-lineage-containment
~~~

~~~passage
study-rotation-false-positive
~~~
### False-positive trade-offs

A missing response does not reveal commit outcome or intent. Coordinate legitimate client renewal and adopt an explicit recovery policy that preserves the issuer’s security guarantees.
