## Trace account lifecycle

~~~mission
schedule-directory-change-delivery
~~~

~~~passage
study-idp-lifecycle
~~~
### Distinguish account, session and token lifetime

Administration creates, enables, disables and retires accounts and memberships. In this fixture, disabling the account blocks new sign-in and queues a logout notification. Console must receive and apply it locally. Reports has no status lookup and checks its existing grant until expiry, together with current report policy.

~~~java
import java.time.Instant;
import java.util.Set;

class IdentityLifecycleEvidence {
    enum Status { PENDING, ACTIVE, DISABLED, RETIRED }
    record Account(String subject, Status status, Set<String> groups) {}
    // A separate verifier already checked signature, issuer and audience.
    record VerifiedGrant(String subject, Instant expiresAt) {}

    static boolean newLoginAllowed(Account account) {
        return account.status() == Status.ACTIVE;
    }

    static boolean currentCredential(VerifiedGrant grant, Instant now) {
        return now.isBefore(grant.expiresAt());
    }

    static boolean permitsReport(Account current, VerifiedGrant grant, Instant now) {
        return currentCredential(grant, now)
                && current.subject().equals(grant.subject())
                && current.groups().contains("report-readers");
    }

    static void check(boolean expected, boolean actual) {
        if (expected != actual) throw new AssertionError("Expected " + expected + " but got " + actual);
    }

    public static void main(String[] args) {
        var now = Instant.parse("2031-01-01T00:00:00Z");
        var expiry = now.plusSeconds(60);
        var grant = new VerifiedGrant("fixture-person", expiry);
        var pending = new Account("fixture-person", Status.PENDING, Set.of());
        var active = new Account("fixture-person", Status.ACTIVE, Set.of("report-readers"));
        var removed = new Account("fixture-person", Status.ACTIVE, Set.of());
        var disabled = new Account("fixture-person", Status.DISABLED, Set.of());
        var other = new Account("other-person", Status.ACTIVE, Set.of("report-readers"));
        check(false, newLoginAllowed(pending));
        check(true, newLoginAllowed(active));
        check(true, permitsReport(active, grant, now));
        check(true, newLoginAllowed(removed));
        check(false, permitsReport(removed, grant, now));
        check(false, newLoginAllowed(disabled));
        check(true, currentCredential(grant, now));
        check(false, permitsReport(disabled, grant, now));
        check(false, permitsReport(other, grant, now));
        check(false, currentCredential(grant, expiry));
    }
}
~~~

## Inspect account sources and federation

~~~mission
inspect-federated-platform
~~~

~~~passage
study-idp-keycloak
~~~
### Map Keycloak concepts to protocol roles

Keycloak is a self-hosted-capable identity platform. Realms, clients, user storage federation and brokering describe configuration roles. OAuth and OIDC protocols define the wire interactions independently.

~~~passage
study-idp-federation
~~~
### Distinguish directory federation and identity brokering

A provider can connect a trusted identity source with its own realm and downstream clients. Identify the authoritative user record and distinguish the provider from each upstream source.

~~~passage
study-idp-social
~~~
### Link external sign-ins with verified evidence

A broker can connect an upstream social identity to a local account using explicit provider and subject linkage. Matching email alone is insufficient evidence of the same identity.

## Evaluate authentication policy

~~~mission
evaluate-authentication-policy
~~~

~~~passage
study-idp-password
~~~
### Use a risk-appropriate password policy

Password policy belongs to the authenticator and operational environment. Account recovery, rate limits, password verification and accessible enrollment require distinct controls.

~~~passage
study-idp-mfa
~~~
### Make MFA enrollment and recovery first-class

MFA joins distinct factor types under an enrollment and recovery policy. It does not grant application permissions or make released bearer credentials immune from misuse.

## Compare operating models

~~~mission
compare-platform-operations
~~~

~~~passage
study-idp-managed
~~~
### Separate managed platform operations from customer duties

A managed service can operate provider infrastructure under contract. You still own integration architecture, tenant configuration and resource policy.

~~~passage
study-idp-build-buy
~~~
### Evaluate build, self-host and managed options

Compare deployment and hosting requirements, integration, teams and custom behavior. The duty roster uses fictional shared support shifts. Its numbers describe only this exercise. A change in hosting policy can change the feasible option.

~~~passage
study-idp-admin
~~~
### Own the administration over time

Assign owners for account and role lifecycle, configuration, availability, recovery and reviews. Track which system actually receives an event and can act on it. Provider coordination does not transfer application record authorization.

~~~passage
study-idp-patching
~~~
### Plan patches, deployment and recovery

A self-hosted team applies upstream fixes, tests upgrades and owns runtime patching and recovery. A managed contract identifies what the provider patches and what the organization must still restore or configure locally.

## Review the integrated decision

~~~mission
allocate-identity-operational-ownership
~~~

~~~passage
study-idp-build-boundary
~~~
### Bound custom work to the business problem

Prefer established authentication components when requirements are ordinary. An entire bespoke provider also owns protocol correctness, maintenance and recovery. Resource-level authorization stays in the application.
