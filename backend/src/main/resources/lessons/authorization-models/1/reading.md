## Audit the operations matrix

~~~mission
inspect-model-matrix
~~~

~~~passage
study-authz-rbac
~~~
### Role-based access control

A role represents a job function. In this model the application assigns subjects to roles and associates roles with grants. A direct role check can be appropriate when the job function is the policy, but a new route that reuses the role inherits the whole population. Start here with the verified caller from Session 2.3 and the authenticated-denial boundary from Session 2.6.

~~~passage
study-authz-permission
~~~
### Permission-based access control

A permission names an operation, such as work:read. A role can supply that permission, as can an approved direct assignment in an application that supports one. The decision evaluates the operation grant. An authenticated caller’s name or a role-like string in request data grants nothing. Inspect the matrix with the same subjects and operations when comparing the models.

## Find the applicable relationship

~~~mission
trace-model-relationships
~~~

~~~passage
study-authz-owner
~~~
### Resource ownership

Own-work access compares the verified subject identifier with the owner on the stored work record. In this lesson every read first needs work:read. Ownership constrains where that grant applies. The request supplies the resource identifier for lookup. The server supplies the relationship used by the policy.

~~~passage
study-authz-team
~~~
### Team-based access

A team grant can cover another person’s record when current server-side membership includes the record’s stored team. Work on the same team and ownership are separate relationships. Moving a subject between teams changes the team decision without changing their generic permission. Specify where membership comes from and how current it must be.

## Test the contextual release rule

~~~mission
evaluate-model-attributes
~~~

~~~passage
study-authz-abac
~~~
### Introductory attribute-based access control

The lab export rule combines a verified assignment (subject), an approved record state (object), the export operation and an open release window (environment). Each comes from its designated server-side source. An absent required attribute produces no positive match. Change one input at a time and identify which predicate stopped the decision. NIST SP 800-162 uses the same four categories to describe attribute-based access control.

## Trace decision to enforcement

~~~mission
trace-model-enforcement
~~~

~~~passage
study-authz-decision
~~~
### Policy decision

A decision point evaluates the requested action and trusted evidence and returns a decision. Have it explain which requirement failed for internal testing and auditing. In Servlet Spring Security, an AuthorizationManager can decide whether the current request proceeds, while application code may also make domain decisions about a stored record.

~~~passage
study-authz-enforcement
~~~
### Policy enforcement

An enforcement point acts on the decision before the protected operation. In the request chain, AuthorizationFilter invokes the configured manager and stops a denied request. A domain service can similarly enforce its own decision before reading or changing a protected record. A UI hiding a command improves usability while the backend still has to enforce the policy on every applicable call. [Spring Security authorization architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/architecture.html)

### Verify the domain decision offline

This example models an already authenticated, eligible caller. The application supplies the verified subject, exact grants and record relationships. Unsupported actions return false. The caller must enforce the result before returning or modifying data.

~~~java
import java.util.Set;

class ScopedReadPolicy {
    record Subject(String id, Set<String> grants, Set<String> teams) {}
    record Work(String owner, String team) {}

    static boolean allows(Subject subject, Work work, String action) {
        if (!"work:read".equals(action) || !subject.grants().contains(action)) {
            return false;
        }
        return subject.id().equals(work.owner())
            || subject.teams().contains(work.team());
    }

    public static void main(String[] args) {
        var reader = new Subject("ada", Set.of("work:read"), Set.of("north"));
        var noGrant = new Subject("ada", Set.of(), Set.of("north"));
        var own = new Work("ada", "south");
        var teammate = new Work("ben", "north");
        var unrelated = new Work("ben", "south");
        if (!allows(reader, own, "work:read")
                || !allows(reader, teammate, "work:read")
                || allows(reader, unrelated, "work:read")
                || allows(noGrant, own, "work:read")
                || allows(reader, own, "work:publish")) {
            throw new AssertionError("Unexpected policy result");
        }
    }
}
~~~

## Ship a least-privilege change

~~~mission
release-model-policy
~~~

~~~passage
study-authz-least
~~~
### Least privilege

Give a job the smallest grants needed and constrain them at the resource boundary. An analyst who reads work does not also need export. Confirm required allows and adjacent denials over the same records. Explicitly document any exception, scope and expiry.

~~~passage
study-authz-default
~~~
### Deny by default

A protected operation must match a positive rule. Treat an unknown action or unresolved policy input as no matching permission in this fixture. Operational failure reporting is separate from deciding to withhold protected data. In the selected Spring Servlet request chain, an explicit denyAll fallback can close unmatched routes. Sequential matcher configuration is covered later in Module 5.

~~~passage
study-authz-explosion
~~~
### Role explosion

Encoding organization, project, location and temporary state as combined role names makes each new combination require additional assignments and review. Keep stable job roles, separate operation grants, and apply dynamic scope at the record boundary. Watch for duplicated grants and orphaned composite roles during migration.

~~~passage
study-authz-naming
~~~
### Permission naming

Use a consistent resource:action vocabulary with distinct operation meanings, such as work:read and work:export. These exact labels form a contract across grants, policy and tests. Keep tenant identifiers and dates in trusted scope inputs, and define an allowlist and migration tests when renaming a grant.
