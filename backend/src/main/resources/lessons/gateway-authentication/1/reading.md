## Trace the ingress decision

~~~mission
trace-edge-decisions
~~~

~~~passage
study-edge-authn
~~~
### Verify credentials at ingress

Use an established credential verifier at the declared gateway trust entry. For a JWT, authentication depends on the configured key, signature, issuer, time and audience policy. This lab starts from normalized outcomes. It does not create or validate tokens in the browser. [Spring Security Resource Server JWT](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~passage
study-edge-authz
~~~
### Apply coarse route policy

Once identity evidence verifies, the gateway can check operation families, scopes and route permission. A denied gateway route never reaches the destination. Status and response handling depend on the contract and gateway implementation.

## Verify the record permission

~~~mission
compare-record-enforcement
~~~

~~~passage
study-edge-resource
~~~
### Apply record-level policy where the data lives

Reports owns the current record and its ownership relation. A gateway permission can allow the route while Reports still denies the operation. Keep this decision independent of gateway reachability or status.

~~~passage
study-edge-layers
~~~
### Layer the checks

Defense in depth uses separate controls with explicit responsibilities. Verify a permitted owner, a denied non-owner on an allowed route, and a route denial with no downstream effect. Duplicate code is unnecessary when each layer enforces a distinct boundary.

## Inspect token and metadata provenance

~~~mission
inspect-relay-provenance
~~~

~~~passage
study-edge-relay
~~~
### Distinguish relay from exchange

Relay transports an existing credential to an eligible destination. It does not rewrite the selected token's audience, scope or permissions. Spring Cloud Gateway Server WebFlux 5.1 documents TokenRelay as an OAuth2 client filter that selects an authorized client’s access token. With a configured registration ID it uses that registration. Without one it uses the current OAuth2 login registration when available. That behavior differs from copying an arbitrary inbound bearer value. This DevQuest fixture models transport of a previously selected token. It does not run the Cloud filter. [WebFlux TokenRelay](https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway-server-webflux/gatewayfilter-factories/tokenrelay-factory.html)

~~~passage
study-edge-enrich
~~~
### Derive enrichment from verified evidence

When the architecture permits enrichment, derive the smallest supported context from authenticated state. A receiving service must verify the evidence and the trusted relationship required by its configuration. Associate values with their source and lifecycle. Plain metadata can carry diagnostic information without being an identity assertion.

~~~passage
study-edge-spoof
~~~
### Treat caller-provided identity metadata as untrusted

A request can contain a field that claims identity without verifiable provenance. The defensive contract drops unsupported metadata and continues only with valid credential evidence. Test that unverified metadata can never create an authenticated subject or change the policy result.

## Evaluate the dependency boundary

~~~mission
trace-edge-availability
~~~

~~~passage
study-edge-network
~~~
### Declare trusted network boundaries explicitly

Internal address placement is not authenticated peer identity. Define which peers may call a service, how they are authenticated and which routes are allowed. Separately approved service traffic has its own verification and authorization contract. Verify unexpected origin is denied and does not become an emergency public route.

~~~passage
study-edge-outage
~~~
### Model a gateway outage independently of authorization

A valid credential does not make an unavailable ingress reachable. An equivalently controlled replica may restore the public route when the resource is healthy. Independent approved paths need their own peer and resource policies. Test the gateway outage and the downstream outage separately.

## Review the end-to-end gateway contract

~~~mission
verify-gateway-boundaries
~~~

~~~passage
study-edge-remove
~~~
### Build outgoing metadata from a deliberate allowlist

Prefer constructing a new permitted set rather than copying all incoming fields. Apply normalized header names and handle repetition consistently. The runnable Java 25 and Spring Framework 7.0.8 fixture tests real HttpHeaders behavior and the declared policy. It copies only parsed Accept metadata, excludes a fictional annotation, and verifies route, audience and current ownership checks with preverified fixtures. It handles no credentials and makes no network calls.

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

The existence of identity metadata does not prove who established it or whether its claims remain valid. Bind identity to approved verification and independent authorization. Removing input metadata is one layer and cannot replace authentication at the accepting boundary.
