## Inspect the trust topology

~~~mission
pin-live-distributed-handoffs
~~~

~~~passage
study-trust-auth-service
~~~
### Application authentication service

The issuer and its identity provider own separate decisions. The IdP confirms the employee. The issuer decides the intended recipient and lifetime of any resulting application grant.

~~~passage
study-trust-resource
~~~
### Resource service and authoritative state

Reports owns current report access. Its own authorization uses authoritative record context even when the gateway already admitted the route.

~~~passage
study-trust-gateway
~~~
### Gateway role

The gateway selects an ingress route. It can enforce shared admission policy. The Reports database remains authoritative for record ownership.

~~~passage
study-trust-idp
~~~
### Identity provider

The IdP establishes a person’s identity under the configured protocol. The application issuer uses the verified result to issue a separate resource grant. Deployments may combine these roles.

~~~passage
study-trust-client
~~~
### Client application

The console starts sign-in and presents the grant to its intended API. Keep bearer credentials on protected links and out of logs.

## Trace issuance and resource use

~~~mission
wire-independent-trust-evidence
~~~

~~~passage
study-trust-issuer
~~~
### Token issuer

A new sign-in needs a live issuance route. A consumer can still inspect an already issued credential using its configured strategy. Pause the issuer during a pending handoff to compare those contracts.

~~~passage
study-trust-consumer
~~~
### Token consumer

Local validation requires approved material, time and recipient checks. Remote introspection requires an active result from the configured service under this example’s no-cache policy. Record policy follows either credential check.

## Choose an authorization boundary

~~~mission
compare-policy-placement
~~~

~~~passage
study-trust-policy
~~~
### Policy decision and enforcement placement

A local decision uses the current record. A central decision can share policy but requires trustworthy inputs and an explicit response on failure. The resource still enforces the verdict.

## Exercise failure domains

~~~mission
test-distributed-failures
~~~

~~~passage
study-trust-failures
~~~
### Separate issuance from request availability

Failure belongs to an operation. Live introspection and new issuance depend on reachable endpoints. A valid established grant can work with already provisioned verification material. The Java example models normalized evidence and time without cryptography or network I/O.

~~~java
import java.time.Instant;
import java.util.function.Supplier;

class DistributedTrustEvidence {
    enum Result { ALLOWED, INVALID_EVIDENCE, WRONG_AUDIENCE, DENIED, DEPENDENCY_UNAVAILABLE }

    // These are normalized outcomes from trusted verifiers, never raw request claims.
    record VerifiedEvidence(String audience, Instant expiresAt) {}

    static Result local(VerifiedEvidence evidence, String audience, Instant now, boolean owns) {
        if (evidence == null || !now.isBefore(evidence.expiresAt())) return Result.INVALID_EVIDENCE;
        if (!evidence.audience().equals(audience)) return Result.WRONG_AUDIENCE;
        return owns ? Result.ALLOWED : Result.DENIED;
    }

    static Result remote(boolean reachable, Supplier<VerifiedEvidence> introspection,
            String audience, Instant now, boolean owns) {
        if (!reachable) return Result.DEPENDENCY_UNAVAILABLE;
        return local(introspection.get(), audience, now, owns);
    }

    static void expect(Result expected, Result actual) {
        if (expected != actual) throw new AssertionError(expected + " expected, got " + actual);
    }

    public static void main(String[] args) {
        var now = Instant.parse("2026-01-01T00:00:00Z");
        var evidence = new VerifiedEvidence("reports", now.plusSeconds(45));
        expect(Result.ALLOWED, local(evidence, "reports", now, true));
        expect(Result.WRONG_AUDIENCE, local(evidence, "archive", now, true));
        expect(Result.DENIED, local(evidence, "reports", now, false));
        expect(Result.INVALID_EVIDENCE, local(evidence, "reports", now.plusSeconds(45), true));
        expect(Result.INVALID_EVIDENCE, local(null, "reports", now, true));
        expect(Result.DEPENDENCY_UNAVAILABLE, remote(false,
                () -> { throw new AssertionError("Unreachable verifier was called"); }, "reports", now, true));
        expect(Result.INVALID_EVIDENCE, remote(true, () -> null, "reports", now, true));
        expect(Result.ALLOWED, remote(true, () -> evidence, "reports", now, true));
    }
}
~~~

## Review the trust design

~~~mission
prove-distributed-trust-continuity
~~~

~~~passage
study-trust-boundaries
~~~
### Define the trust boundary at every hop

On each hop identify the source of authority and the intended peer. Transport establishes the configured peer. The accepting service separately verifies caller evidence and protects the operation.

~~~passage
study-trust-network
~~~
### Treat the network as an explicit security boundary

Use authenticated TLS, intended audiences and redacted traces. Internal placement alone proves no caller identity. Also compare the operational cost of a network boundary with keeping the policy inside one process.
