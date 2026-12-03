## Classify architecture evidence

~~~mission
classify-architecture-evidence
~~~

~~~passage
study-map-external
~~~
### Locate the external authentication layer

Registration evidence names the external provider used by Console for interactive sign-in. An endpoint name alone does not prove provider ownership or the complete authentication flow. Record the scope of the evidence.

~~~passage
study-map-issuer
~~~
### Identify the application credential issuer

The synthetic issuance record shows a distinct Auth service issuing a Reports credential after checking external identity. Draw that issuance separately from the browser login. A decoded issuer claim describes what the token claims and must match trusted configuration before it can support a conclusion.

## Trace a protected request

~~~mission
trace-workplace-decisions
~~~

~~~passage
study-map-validator
~~~
### Locate verification and authentication construction

The gateway and spring resource service verify independently under their configured issuer, audience, time and key contracts. Authentication is constructed from verified evidence. A token label or forwarded annotation alone is insufficient. [Spring Security JWT Resource Server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~passage
study-map-policy
~~~
### Locate authorization at both boundaries

Gateway route permission limits what reaches Reports. Reports verifies operation permission and consults current ownership before touching protected data. The Java 25 fixture evaluates denials and the expiry boundary from normalized, already verified evidence. It does not run Spring filters or issue credentials.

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

The gateway verifies ingress and applies route policy. It routes an approved request to the named resource. Preserve the distinction between transport forwarding and trust. Resource authorization remains responsible for current business policy.

~~~passage
study-map-resources
~~~
### Describe resource and storage responsibilities

Reports independently validates its associated credential and maps its subject. Its service owns record permissions and uses authoritative data for current ownership. The data store provides state, while the application decides whether the operation may proceed.

## Review credential and metadata provenance

~~~mission
inspect-credential-provenance
~~~

~~~passage
study-map-headers
~~~
### Document header purpose and provenance

The model retains a correlation field for diagnostics and discards caller-supplied identity metadata. A receiving service needs independently trusted evidence before using any identity annotation. Record who creates metadata, how provenance is checked, and what the receiver may do with it.

~~~passage
study-map-keys
~~~
### Determine verification from deployed policy

The consumer configuration shows approved RSA public material and a pinned algorithm for the Reports path. A separate HMAC binding means its eligible verifiers share a secret. Header labels alone cannot establish either deployment or its effective policy. Record unknown until evidence resolves it.

## Compare failure domains

~~~mission
test-workplace-dependencies
~~~

~~~passage
study-map-failure
~~~
### Write conditional failure conclusions

An unavailable external provider can block new login. An unavailable Auth issuer blocks new application issuance. Existing access depends on usable credential and material, gateway reachability, Reports and current authorization. Treat a predicted cache behavior as unverified until it is measured. Do not extrapolate one observed path to every deployment.

## Assemble a confidentiality-safe architecture map

~~~mission
assemble-safe-architecture
~~~

~~~passage
study-map-safe
~~~
### Publish only the necessary conceptual map

Use role labels and synthetic identifiers. Remove actual destinations, credentials, internal identifiers and infrastructure details. Mark observations, hypotheses and unknowns explicitly. The technology-independent lesson is to separate identity acquisition, issuance, verification, authorization, policy data and failure dependencies even when components are combined.
