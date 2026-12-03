## Trace account lifecycle

~~~mission
trace-identity-lifecycle
~~~

~~~passage
study-idp-lifecycle
~~~
### Distinguish account, session and token lifetime

Creating an account is distinct from activation, membership changes, disable and retirement. In this fixture disable ends provider sessions. Offline verification alone can still accept the cryptographic and temporal validity of an existing grant before expiry. Reports also checks current membership. The runnable Java example executes that explicit rule with normalized verified evidence and fixed time. It performs no issuer operation or cryptography.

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

The illustrative reference is the Keycloak 26.4.7 Server Administration Guide. A realm manages a set of users, credentials, roles and registered clients. An application registers as a client. Keycloak can act as an OpenID Provider and operate identity brokering and external user storage. Realm and broker are provider concepts, while issuer and relying party are protocol roles. Reports retains its domain authorization.

~~~passage
study-idp-federation
~~~
### Distinguish directory federation and identity brokering

A federated user-store integration can resolve an identity from an external directory under its configured storage and synchronization rules. A broker instead relies on an upstream provider’s authentication and maps it to a local identity for downstream relying parties. Decide authoritative attributes, outage behavior and how updates are propagated.

~~~passage
study-idp-social
~~~
### Link external sign-ins with verified evidence

Social login is one form of brokering. Register only approved upstream issuers, verify subject and other required evidence and require an authorized account-linking process. Matching email strings alone does not prove that two accounts belong together. Downstream clients still trust the designated central issuer.

## Evaluate authentication policy

~~~mission
evaluate-authentication-policy
~~~

~~~passage
study-idp-password
~~~
### Use a risk-appropriate password policy

Relevant NIST SP 800-63B-4 guidance favors length, compromised or common-password blocklists and protections against guessing. It prohibits mandatory composition rules and routine periodic changes in its profile, and requires a change when compromise is evident. Choose the correct policy profile and define account recovery, throttling and evidence handling. [NIST authenticator guidance](https://pages.nist.gov/800-63-4/sp800-63b.html)

~~~passage
study-idp-mfa
~~~
### Make MFA enrollment and recovery first-class

Require independent factors where the risk policy calls for them. Prefer phishing-resistant authentication for privileged access under this organization’s policy. Enrollment, replacement, lost-factor recovery and emergency operations need separate security and support procedures. MFA does not guarantee session or token safety and cannot replace API authorization. [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

## Compare operating models

~~~mission
compare-platform-operations
~~~

~~~passage
study-idp-managed
~~~
### Separate managed platform operations from customer duties

A managed identity provider can operate the platform under its service agreement. Verify feature coverage, residency, availability, incident notification, exports and exit options. The organization remains responsible for its tenant, client settings, privileged access, mapping and resource policy. Contract boundaries vary.

~~~passage
study-idp-build-buy
~~~
### Evaluate build, self-host and managed options

Compare control and integration against evidence of teams, compliance, cost over time and recovery. An established self-hosted provider can remove much protocol implementation work while keeping operations internal. Managed service can move some operations but adds contractual and dependency considerations. Custom scope needs a documented reason and sustainable expertise.

~~~passage
study-idp-admin
~~~
### Own the administration over time

Budget client onboarding, privilege review, user lifecycle and MFA assistance, audit, backups, recovery exercises, and incident escalation. In a managed model, identify which party owns each item and how evidence is obtained. Adding users to central identity does not automate application record ownership.

~~~passage
study-idp-patching
~~~
### Plan patches, deployment and recovery

For self-hosted identity, own security advisories, supported versions, tested upgrades, backup recovery and availability. For managed platforms, verify patch and incident commitments, tenant configuration changes and contingency access. A central service changes availability dependencies rather than removing them.

## Review the integrated decision

~~~mission
review-central-identity-design
~~~

~~~passage
study-idp-build-boundary
~~~
### Bound custom work to the business problem

When standard lifecycle, authentication, federation and token issuance meet the documented needs, integrate an established provider or library. Keep custom code focused on account mapping, business authorization and user experience. Operating a complete issuer calls for sustained protocol and security expertise and an incident and upgrade plan.
