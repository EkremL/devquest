## Route the renewal request

~~~mission
observe-sealed-renewal-transaction
~~~

~~~passage
study-flow-request
~~~
### Refresh request

Renewal belongs at the issuer. In OAuth the authorized client requests a refresh grant at the token endpoint. The custom issuer here models comparable responsibilities. Spring Security Resource Server does not supply that endpoint. [RFC 6749 refresh flow](https://www.rfc-editor.org/rfc/rfc6749.html#section-6)

## Inspect record lookup and proof

~~~mission
verify-refresh-flow-proof
~~~

~~~passage
study-flow-lookup
~~~
### Token lookup

Use the fixture’s indexed non-secret selector to locate the candidate record. A split selector is only a routing hint. A different design may index the deterministic verifier itself.

~~~passage
study-flow-compare
~~~
### Hash comparison

Verify the presented proof against the stored verifier. The Java example uses a state fixture. A split-proof implementation can compare equal-size derived bytes with MessageDigest.isEqual. Keep raw and derived material out of responses and logs.

## Trace the first denial

~~~mission
inspect-issuer-refusal-gates
~~~

~~~passage
study-flow-expiry
~~~
### Expiration check

Use the issuer’s trusted clock. At exactly expiresAt this fixture refuses new issuance, irrespective of when cleanup removes the row.

~~~passage
study-flow-revocation
~~~
### Revocation check

A matching proof does not override withdrawal. Check the grant’s authoritative status inside the operation’s stated consistency boundary.

~~~passage
study-flow-user
~~~
### User-state check

Verify current account eligibility before issuing. The conveyor fixes its order as proof, expiry, revocation and account policy after lookup. Rejected cases use a bounded public result.

## Stage both issuance results

~~~mission
stage-refresh-flow-results
~~~

~~~passage
study-flow-access
~~~
### New access-token issuance

Stage a short-lived access credential for a particular audience and approved capability. Keep that profile separate from the issuer’s renewal verifier.

~~~passage
study-flow-refresh
~~~
### New refresh-token issuance

The fictional issuer rotates renewal in the same operation. Store only the successor’s verifier and metadata, while recording predecessor retirement. Scope and client binding remain governed by the issuer. [OAuth security guidance](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14)

## Commit before returning success

~~~mission
reconstruct-renewal-delivery
~~~

~~~passage
study-flow-atomic
~~~
### Atomic update

Retire the predecessor and insert its successor in one transaction. Under the stated conditional-write policy, a declined write cannot produce a second eligible successor. Check the affected row count. [PostgreSQL Read Committed](https://www.postgresql.org/docs/18/transaction-iso.html)

~~~passage
study-flow-response
~~~
### Safe response

Publish success after commit and use the applicable no-store response contract. An unsuccessful public grant response need not expose which internal guard failed. Keep infrastructure failures separate from grant decisions.

~~~passage
study-flow-transaction
~~~
### Transaction boundary

Use the configured transaction boundary and verify its rollback policy. Database commit and network delivery are separate events. Compare the two silent client traces with authoritative rows. [Spring transaction boundaries](https://docs.spring.io/spring-framework/reference/7.0/data-access/transaction/declarative/annotations.html)

### Run a storage-visibility fixture offline

The code illustrates one observed shared state. It constructs the candidate record without publishing it. Only a complete transaction replaces the snapshot. The example is a state model and does not simulate a database, an HTTP exchange or concurrent requests.

~~~java
class RefreshCommitExample {
    record Store(boolean predecessorActive, boolean successorRecorded) {}
    record Result(Store state, boolean exposeSuccess) {}

    static Result renew(Store current, boolean eligible, boolean commitSucceeds) {
        if (!eligible || !current.predecessorActive()) {
            return new Result(current, false);
        }
        var staged = new Store(false, true);
        return commitSucceeds ? new Result(staged, true) : new Result(current, false);
    }

    public static void main(String[] args) {
        var original = new Store(true, false);
        var denied = renew(original, false, true);
        var failed = renew(original, true, false);
        var committed = renew(original, true, true);
        if (!denied.state().equals(original) || denied.exposeSuccess()
                || !failed.state().equals(original) || failed.exposeSuccess()
                || committed.state().predecessorActive()
                || !committed.state().successorRecorded() || !committed.exposeSuccess()
                || renew(committed.state(), true, true).exposeSuccess()) {
            throw new AssertionError("Unexpected storage or response boundary");
        }
    }
}
~~~
