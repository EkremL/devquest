## Inspect the trust topology

~~~mission
inspect-distributed-roles
~~~

~~~passage
study-trust-auth-service
~~~
### Application authentication service

In this architecture, the employee identity provider authenticates the user. The auth service accepts the verified result through a configured integration and decides whether it can issue an application grant. It is a service boundary by design. A custom auth service does not automatically implement OAuth or OpenID Connect. [OAuth roles](https://www.rfc-editor.org/rfc/rfc6749#section-1.1)

~~~passage
study-trust-resource
~~~
### Resource service and authoritative state

Reports and Archive each expose operations and own their protected data. Reports obtains current ownership from its own records. A valid credential authorizes only what the accepting resource policy permits. The service applies that policy even when a gateway has already checked ingress.

~~~passage
study-trust-gateway
~~~
### Gateway role

The fictional gateway terminates its public connection and chooses the configured route. It can apply shared ingress policy. It lacks the authoritative report ownership records, so route admission cannot settle the item-level decision. Keep origin, destination and resource policy separate.

~~~passage
study-trust-idp
~~~
### Identity provider

The IdP establishes an employee identity and makes a trusted result available to its relying integration. Authentication of a user and issuance of an application access token are distinct responsibilities. One product may perform both. An OAuth access token is intended for protected resources. Login identity semantics depend on the identity protocol and configuration.

~~~passage
study-trust-client
~~~
### Client application

The client obtains a credential for its intended destination and presents it to the resource path. In a bearer design, possession is sensitive. Use protected transport, avoid logging bearer values, and avoid passing credentials to unintended services. Credential management and policy enforcement are separate jobs. [Bearer token use](https://www.rfc-editor.org/rfc/rfc6750)

## Trace issuance and resource use

~~~mission
trace-credential-route
~~~

~~~passage
study-trust-issuer
~~~
### Token issuer

The issuer creates grants under its own policy and limits intended audience, lifetime and scope. The issuer may serve several resource services. The trust agreement determines which credentials each accepts. Resource owners, clients, issuers and consumers are logical roles, with deployment decisions kept separate. [OAuth Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700#section-4.10.2)

~~~passage
study-trust-consumer
~~~
### Token consumer

In the local fixture the resource has trusted configuration and validates signature, issuer, audience and time. In the remote fixture it uses an authorized introspection service without verdict caching. An active introspection result is evidence for the particular consumer under the established contract, and the consumer still enforces resource policy. [Token introspection](https://www.rfc-editor.org/rfc/rfc7662)

## Choose an authorization boundary

~~~mission
compare-policy-placement
~~~

~~~passage
study-trust-policy
~~~
### Policy decision and enforcement placement

A local decision can access current ownership without a network hop. A central policy decision can offer common policy management but needs trusted ownership data and a defined failure policy. In both models this resource enforces the result itself. Delayed central data or cached decisions require an explicit freshness bound.

## Exercise failure domains

~~~mission
test-distributed-failures
~~~

~~~passage
study-trust-failures
~~~
### Separate issuance from request availability

A sign-in dependency can stop new issuance while existing credentials still work locally. That depends on approved verification material, valid unexpired tokens, and revocation needs. Discovery or key refresh may introduce runtime dependencies. Remote inspection can stop when its endpoint is unavailable. A gateway outage can block routing even with healthy services. The Java 25 example executes the declared model and uses normalized evidence only. It performs no cryptography, Spring validation or network I/O. For the actual adapter responsibilities see [Spring Security resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html).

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
review-network-trust
~~~

~~~passage
study-trust-boundaries
~~~
### Define the trust boundary at every hop

Draw where authority changes hands: client to gateway for ingress, gateway to resource for routing, and resource to its own authoritative state. Identify the evidence required at each hop. A trusted service connection establishes a transport peer under the configured trust policy. User identity and resource permission still need separate evidence.

~~~passage
study-trust-network
~~~
### Treat the network as an explicit security boundary

Plan for disclosure in transit, incorrect destination, telemetry leakage and unavailable dependencies. Use correctly authenticated and validated TLS for required connections, keep credentials out of traces, and restrict token acceptance to the intended service. Network placement does not establish a user identity. A modular monolith can be the safer operational choice when independent scaling or ownership does not justify a distributed boundary.
