## Trace the ingress decision

~~~mission
trace-ingress-and-record-decisions
~~~

~~~passage
study-edge-authn
~~~
### Verify credentials at ingress

The gateway verifies caller evidence according to its configured ingress policy. It must finish this check before issuing or relaying any identity evidence that depends on it.

~~~passage
study-edge-authz
~~~
### Apply coarse route policy

Ingress policy can enforce a route-level rule. It cannot establish a changing resource fact such as who owns the record.

## Verify the record permission

~~~mission
compare-record-enforcement
~~~

~~~passage
study-edge-resource
~~~
### Apply record-level policy where the data lives

The resource service enforces operation and record policy using trusted identity and current domain state. A peer with the same route grant can still be refused.

~~~passage
study-edge-layers
~~~
### Layer the checks

For an allowed request, capture ingress decision, identity provenance and resource outcome. Track each refusal at its deciding layer.

## Inspect token and metadata provenance

~~~mission
inspect-relay-provenance
~~~

~~~passage
study-edge-relay
~~~
### Distinguish relay from exchange

Relay forwards the intended credential to the correct resource contract. Issuer, audience and permitted use still matter at the receiver.

~~~passage
study-edge-enrich
~~~
### Derive enrichment from verified evidence

Gateway enrichment projects verified information under an explicit downstream contract. Accept its assertion only with established provenance and a fail-closed ingress policy.

~~~passage
study-edge-spoof
~~~
### Treat caller-provided identity metadata as untrusted

Client-supplied identity metadata is untrusted at ingress. Strip it and rederive a minimal projection from validated evidence.

## Evaluate the dependency boundary

~~~mission
trace-edge-availability
~~~

~~~passage
study-edge-network
~~~
### Declare trusted network boundaries explicitly

A constrained, authenticated service connection supports the gateway trust boundary. Internal placement alone does not authenticate the peer.

~~~passage
study-edge-outage
~~~
### Model a gateway outage independently of authorization

A gateway outage can prevent public routing while healthy downstream services preserve their own state. Record availability per operation and route.

## Review the end-to-end gateway contract

~~~mission
prove-gateway-ingress-contract
~~~

~~~passage
study-edge-remove
~~~
### Build outgoing metadata from a deliberate allowlist

Discard incoming identity headers before copying or projecting verified metadata. Current callers cannot supply their own proof with the same header name.

~~~java
import java.util.Objects;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import static org.junit.jupiter.api.Assertions.*;

class GatewayBoundaryEvidence {
    record VerifiedGrant(String subject, String audience, boolean reportRoute) {}

    // A fixture adapter supplied a verified result before this policy runs.
    // No request headers are consulted for identity.
    static HttpHeaders outboundMetadata(HttpHeaders inbound, VerifiedGrant grant) {
        if (grant == null || !grant.reportRoute() || !"reports".equals(grant.audience())) {
            throw new IllegalArgumentException("Route contract not satisfied");
        }
        var allowed = new HttpHeaders();
        allowed.setAccept(inbound.getAccept());
        return allowed;
    }

    static boolean permitsReport(VerifiedGrant grant, String currentOwner) {
        return grant != null && grant.reportRoute() && "reports".equals(grant.audience())
                && Objects.equals(grant.subject(), currentOwner);
    }

    public static void main(String[] args) {
        var incoming = new HttpHeaders();
        incoming.setAccept(java.util.List.of(MediaType.APPLICATION_JSON));
        incoming.add("X-Fixture-Note", "untrusted display annotation");
        incoming.add("x-fixture-note", "second diagnostic value");

        var approved = new VerifiedGrant("subject-17", "reports", true);
        var outgoing = outboundMetadata(incoming, approved);
        assertEquals(incoming.getAccept(), outgoing.getAccept());
        assertFalse(outgoing.containsHeader("X-Fixture-Note"));
        assertEquals(1, outgoing.headerSet().size());
        assertTrue(permitsReport(approved, "subject-17"));
        assertFalse(permitsReport(approved, "subject-24"));
        assertThrows(IllegalArgumentException.class, () -> outboundMetadata(incoming, null));
        assertThrows(IllegalArgumentException.class,
                () -> outboundMetadata(incoming, new VerifiedGrant("subject-17", "archive", true)));
        assertThrows(IllegalArgumentException.class,
                () -> outboundMetadata(incoming, new VerifiedGrant("subject-17", "reports", false)));
    }
}
~~~

~~~passage
study-edge-header-trust
~~~
### Inspect proof independently of the field name

Document exactly who can set each trusted field and what the receiver validates. Keep record policy owned by the resource.
