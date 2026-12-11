## Trace the ingress decision

~~~mission
route-independent-gateway-lanes
~~~

~~~passage
study-edge-authn
~~~
### Verify credentials at ingress

The gateway authenticates the caller for the selected route under its configured policy. In this fixture both replicas have the same validation and route policy. Compare an unavailable primary with a ready standby using the same verified caller.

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
project-trusted-gateway-handoff
~~~

~~~passage
study-edge-relay
~~~
### Distinguish relay from exchange

The modeled gateway forwards the original credential unchanged. Spring Cloud Gateway Server WebFlux TokenRelay forwards an OAuth2 access token obtained through its authorized-client integration. Relay does not exchange the grant or change its intended recipient. [TokenRelay filter](https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway-server-webflux/gatewayfilter-factories/tokenrelay-factory.html)

~~~passage
study-edge-enrich
~~~
### Derive enrichment from verified evidence

Choose the original verified grant, a minimal subject projection and the untrusted caller annotation as separate objects. The receiving service checks grant evidence and can rely on a subject projection only under an authenticated, agreed peer contract.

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
