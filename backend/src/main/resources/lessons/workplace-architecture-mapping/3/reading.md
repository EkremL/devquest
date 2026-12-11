## Classify architecture evidence

~~~mission
correlate-architecture-evidence
~~~

~~~passage
study-map-external
~~~
### Locate the external authentication layer

Identify the first externally reachable sign-in or authentication layer from controlled, sanitized observations. Its visible redirect names a role without proving token issuance.

~~~passage
study-map-issuer
~~~
### Identify the application credential issuer

Find credible evidence that a named actor issued the grant. A route name or redirect is a hypothesis until the issuance path supports it.

## Trace a protected request

~~~mission
trace-workplace-decisions
~~~

~~~passage
study-map-validator
~~~
### Locate verification and authentication construction

Match request and deployment before placing a validation decision. An ingress record supports forwarding. A verifier receipt can establish where the actor checked the credential. A reused redacted request label cannot transfer that result to another release.

~~~passage
study-map-policy
~~~
### Locate authorization at both boundaries

Distinguish edge admission from resource-level authorization. Report which actor owns the authoritative policy and current permissions.

~~~java
import java.time.Instant;

class ArchitectureMappingEvidence {
    record VerifiedGrant(String subject, boolean routePermission, Instant expiresAt) {}
    enum Result { AUTHENTICATION_MISSING, EXPIRED, EDGE_DENIED, RESOURCE_DENIED, PERMITTED }

    static Result trace(VerifiedGrant grant, Instant now, String currentOwner) {
        if (grant == null) return Result.AUTHENTICATION_MISSING;
        if (!now.isBefore(grant.expiresAt())) return Result.EXPIRED;
        if (!grant.routePermission()) return Result.EDGE_DENIED;
        if (!grant.subject().equals(currentOwner)) return Result.RESOURCE_DENIED;
        return Result.PERMITTED;
    }

    static void expect(Result actual, Result expected) {
        if (actual != expected) throw new AssertionError(actual + " expected " + expected);
    }

    public static void main(String[] args) {
        Instant now = Instant.parse("2031-01-01T00:00:00Z");
        Instant expires = now.plusSeconds(30);
        var accepted = new VerifiedGrant("subject-fixture", true, expires);
        var routeDenied = new VerifiedGrant("subject-fixture", false, expires);
        expect(trace(accepted, now, "subject-fixture"), Result.PERMITTED);
        expect(trace(accepted, now, "different-owner"), Result.RESOURCE_DENIED);
        expect(trace(routeDenied, now, "subject-fixture"), Result.EDGE_DENIED);
        expect(trace(accepted, expires, "subject-fixture"), Result.EXPIRED);
        expect(trace(null, now, "subject-fixture"), Result.AUTHENTICATION_MISSING);
    }
}
~~~

~~~passage
study-map-gateway
~~~
### Describe gateway responsibilities

Use sanitized observations to identify ingress, connection handling and route selection. Keep credential verification or enrichment unknown until supported.

~~~passage
study-map-resources
~~~
### Describe resource and storage responsibilities

Record the service that sees the request and owns the resource. Follow a valid, allowed request and an independently denied one to observe different decisions.

## Review credential and metadata provenance

~~~mission
inspect-credential-provenance
~~~

~~~passage
study-map-headers
~~~
### Document header purpose and provenance

Mark a field as trusted only when the evidence establishes a defined source, a verified sender and the stripping or projection boundary.

~~~passage
study-map-keys
~~~
### Determine verification from deployed policy

Separate shared secret from public-key verification using approved configuration evidence. Keep key names, private material, real addresses and undisclosed details out of the diagram.

## Compare failure domains

~~~mission
test-workplace-dependencies
~~~

~~~passage
study-map-failure
~~~
### Write conditional failure conclusions

Map each failure by operation and dependency. A link outage means the downstream actor may never evaluate the credential or its record policy. Compare that absence with a reached resource that verifies the caller and denies ownership.

## Assemble a confidentiality-safe architecture map

~~~mission
verify-revised-trust-boundary
~~~

~~~passage
study-map-safe
~~~
### Publish only the necessary conceptual map

Publish only the conceptual roles and supported relationships. Preserve uncertainties about signing material and transport until trustworthy evidence resolves them. When a deployment moves credential verification, preserve the observed route and test both permission and unavailability again.
