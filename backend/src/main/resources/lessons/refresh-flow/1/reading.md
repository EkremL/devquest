## Route the renewal request

~~~mission
route-refresh-flow-request
~~~

~~~passage
study-flow-request
~~~
### Refresh request

Send renewal through the authorization server boundary. In OAuth, the client uses the token endpoint, a refresh grant and the authorized client context. The fictional custom Spring Boot service in this lesson gives the same responsibilities to an issuer endpoint. Its guards are application choices. Spring Security Resource Server does not create the issuer endpoint. The exercise sends no network requests. [RFC 6749 refresh flow](https://www.rfc-editor.org/rfc/rfc6749.html#section-6)

## Inspect record lookup and proof

~~~mission
verify-refresh-flow-proof
~~~

~~~passage
study-flow-lookup
~~~
### Token lookup

This fixture uses a non-secret lookup identity to select an issuer record. The identity is an indexable selector and can never authorize issuance by itself. Another design uses a deterministic digest as the indexed lookup key, in which case a successful exact digest lookup may already establish the matching verifier.

~~~passage
study-flow-compare
~~~
### Hash comparison

In the split selector and verifier design, derive a verifier from the presented handle and compare it with the stored one using a library comparison appropriate to secret-derived bytes. This example uses equal-size SHA-256 digests and Java's MessageDigest.isEqual. Case normalization or inconsistent encoding changes the inputs. Keep raw or derived secrets out of error responses and logs.

## Trace the first denial

~~~mission
trace-refresh-flow-eligibility
~~~

~~~passage
study-flow-expiry
~~~
### Expiration check

Use a trusted current time and evaluate the record's exclusive expiry. At exactly expiresAt the refresh grant is expired. The stored cutoff governs the decision even if cleanup has yet to delete the record.

~~~passage
study-flow-revocation
~~~
### Revocation check

A verified handle can be explicitly withdrawn before expiry. Read the authoritative revocation state and stop issuance when the record is ineligible. State checks and writes need a defined consistency boundary.

~~~passage
study-flow-user
~~~
### User-state check

Check the current account and grant state before issuing new access. A valid earlier identity does not establish current eligibility. This simulator fixes the order as expiry, revocation, then account policy after proof. Other implementations may use a different internal order while enforcing the same acceptance conditions and safe errors.

## Stage both issuance results

~~~mission
stage-refresh-flow-results
~~~

~~~passage
study-flow-access
~~~
### New access-token issuance

The issuer decides which current capabilities, audience and short expiry may be placed in the new access credential. It must not expand beyond the authorized grant. A resource server evaluates access according to its own validation policy. The simulation displays metadata only.

~~~passage
study-flow-refresh
~~~
### New refresh-token issuance

The custom issuer in this exercise stages a fresh, independently protected refresh credential and stores only the successor's verifier and metadata. Under OAuth, the issuer may issue a new refresh token under the applicable client and security policy. Replacement needs an explicit predecessor state change in the same operation. Later lessons address history, rotation and reuse response in more depth. [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14)

## Commit before returning success

~~~mission
release-refresh-flow-transaction
~~~

~~~passage
study-flow-atomic
~~~
### Atomic update

With the predecessor locked or updated conditionally in the write transaction, commit its retirement and the successor record together. If a failure happens before commit, neither change is durable. At PostgreSQL Read Committed, a concurrent UPDATE can wait and re-evaluate its predicate against an updated target row. Match the expected version or eligible state in the predicate and verify the affected count. Define how account eligibility stays valid when it can change concurrently. [PostgreSQL transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html)

~~~passage
study-flow-response
~~~
### Safe response

Return replacement credentials only after successful commit. Do not log credential material or distinguish unknown lookup, bad proof, revoked and expired grants with revealing public bodies. OAuth defines invalid_grant for invalid renewal grants, and client authentication and infrastructure faults have their own treatment. The custom fixture groups ineligible grants and uses a generic temporary failure after a write rollback. Use the configured no-store caching behavior for successful token responses.

~~~passage
study-flow-transaction
~~~
### Transaction boundary

In a Spring service using proxy-based transaction management, enter the configured transaction through the managed bean. Do not accidentally leave part of the state change in a separate transaction or swallow a failure that must trigger rollback. Verify the rollback rules for the exceptions in use. HTTP delivery occurs outside the database transaction, so a lost success response after commit does not undo the durable state. [Spring declarative transaction annotations](https://docs.spring.io/spring-framework/reference/7.0/data-access/transaction/declarative/annotations.html)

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
