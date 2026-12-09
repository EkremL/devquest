## Audit the operations matrix

~~~mission
explore-access-atlas
~~~

~~~passage
study-authz-rbac
~~~
### Role-based access control

A role groups people by job. The Reader fixture permits all three records under the broad rule. Keep the same identity and inspect which permits disappear when scope becomes explicit.

~~~passage
study-authz-permission
~~~
### Permission-based access control

A permission identifies an action such as brief:read or brief:export. Model them independently. A read grant does not determine which records lie in scope.

## Find the applicable relationship

~~~mission
trace-model-relationships
~~~

~~~passage
study-authz-owner
~~~
### Resource ownership

The ownership relation compares the established actor with the owner stored for the record. Use the relation in a resource policy after determining the operation.

~~~passage
study-authz-team
~~~
### Team-based access

Mara owns only the North brief but belongs to the North team. The team fixture additionally permits the North queue. Inspect its stored owner to see why those two policies differ.

## Test the contextual release rule

~~~mission
solve-trusted-attribute-circuit
~~~

~~~passage
study-authz-abac
~~~
### Introductory attribute-based access control

Combine trusted attributes of the subject, record, action and environment. The export circuit requires all three inputs. Check each missing-input outcome independently.

## Trace decision to enforcement

~~~mission
trace-model-enforcement
~~~

~~~passage
study-authz-decision
~~~
### Policy decision

Compute the decision from the established actor, requested operation, resource and trusted evidence. The policy decides whether execution may proceed.

~~~passage
study-authz-enforcement
~~~
### Policy enforcement

Enforce the decision at the service or data boundary that actually controls access. Keep rejected operations outside the write path. A UI affordance can reflect the policy but cannot enforce it. [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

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
verify-least-privilege-review
~~~

~~~passage
study-authz-least
~~~
### Least privilege

Preserve the necessary read and export fixtures while closing the neighboring paths. Test exact actions on specific records with disjoint grants.

~~~passage
study-authz-default
~~~
### Deny by default

Leave operations denied when no explicit policy permits them. Include an unlisted or out-of-scope case alongside the supported policy.

~~~passage
study-authz-explosion
~~~
### Role explosion

A separate role for every action, team and context combination multiplies policy maintenance. Keep job roles stable and express resource scope with independent evidence.

~~~passage
study-authz-naming
~~~
### Permission naming

Use consistent capability names such as brief:read and brief:export. Describe what the capability permits, then attach resource scope in policy.
