## Inspect the current roster

~~~mission
trace-team-roster
~~~

~~~passage
study-team-membership
~~~
### Team membership

Model membership as a relationship between an application account and a team. Read it from an authoritative source. The task has its own stored team key. Use that stored association in policy instead of taking a caller-selected team name as proof. An account may have many independent memberships.

~~~passage
study-team-manager
~~~
### Team manager

A general manager authority describes an eligible job. The policy still needs a matching active manager assignment for the task’s team. This fixture requires both current team membership and a manager assignment on that membership, plus the operation’s exact read grant. An ordinary member and a manager of another team lack that scoped relationship.

## Build the readable task set

~~~mission
compare-team-scope
~~~

~~~passage
study-team-manager-read
~~~
### Manager reads team tasks

After the common read grant passes, match a current eligible manager assignment against the stored team key. The resulting scope can include teammates' tasks. Document the relationship and people eligible to change it. This exercise covers reads only.

~~~passage
study-team-owner-read
~~~
### User reads own tasks

Under this application policy, a verified reader can read a task owned by their account even without a current membership for its team. This is the ownership branch from Session 5.5. It does not grant access to other tasks in the same team. A different product can require active membership as an additional guard.

~~~passage
study-team-admin-read
~~~
### Administrator reads all tasks

The administrator fixture has task:read and a separately approved task:read:all entitlement. The global branch includes all tasks in this one application boundary. No hierarchy is implicit. Keep the all-record entitlement specific to reads, and audit its assignment and use.

## Replay a membership change

~~~mission
replay-team-membership
~~~

~~~passage
study-team-membership-change
~~~
### Membership changes

A team move, role downgrade or removal can change the applicable rule without changing the verified identity or general read grant. Decide when the change becomes authoritative. After the committed move in the fixture, a current roster can show only South management. Earlier requests have their own decision history.

~~~passage
study-team-stale
~~~
### Preventing stale authorization

Cached membership and a still-valid JWT can contain older facts. Signature verification proves what the issuer asserted at issuance. If the contract requires revocation to take effect on the next decision after commit, an unversioned snapshot is insufficient. Use a current authoritative lookup or a consistency mechanism that proves freshness, with a defined behavior if evidence is unavailable. This exercise stops the manager branch until current evidence is available. See Session 4.8 for cache and dependency trade-offs.

## Align two service entry points

~~~mission
align-team-policy-callers
~~~

~~~passage
study-team-central-policy
~~~
### Centralizing policy logic

One domain policy should own the decision order and trustworthy inputs. A request rule can gate HTTP entry and a managed service can enforce the business decision for HTTP and internal callers. Under Spring Security’s proxy-based method authorization, call through the Spring-managed bean with method security enabled. An ordinary Java policy can be called explicitly and independently tested. Define shared query scoping from the same policy semantics so exports and lists agree with detail reads. [Spring Security method authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/method-security.html)

## Sign off on the team policy

~~~mission
release-team-regression
~~~

~~~passage
study-team-combinations
~~~
### Testing policy combinations

Cross the requested operation, exact grants, owner relationship, stored team, current membership and source freshness. Include one allowed and one denied row that differ in only one relevant input. Verify that members losing scope still cannot read the old team’s tasks after a refresh. Distinguish missing evidence from a verified unrelated team in internal diagnostics. Test both callers that reuse the shared decision.

### Execute a single policy against two roster snapshots

The example uses already verified caller inputs. The roster argument is an authoritative snapshot for one decision. Its absence only stops the manager branch. No network, database or Spring application is started.

~~~java
import java.util.Set;

class TeamReadContract {
    record Caller(String key, Set<String> grants) {}
    record Task(String ownerKey, String teamKey) {}
    record Membership(String accountKey, String teamKey, boolean manages) {}

    static boolean canRead(Caller caller, Task task, Set<Membership> roster) {
        if (!caller.grants().contains("task:read")) return false;
        if (caller.key().equals(task.ownerKey())
                || caller.grants().contains("task:read:all")) return true;
        return caller.grants().contains("ROLE_MANAGER") && roster != null
                && roster.contains(new Membership(caller.key(), task.teamKey(), true));
    }

    public static void main(String[] args) {
        var north = new Task("ada", "north");
        var south = new Task("erin", "south");
        var member = new Caller("ada", Set.of("task:read"));
        var manager = new Caller("ben", Set.of("task:read", "ROLE_MANAGER"));
        var admin = new Caller("jo", Set.of("task:read", "task:read:all"));
        var missingRead = new Caller("jo", Set.of("task:read:all"));
        var before = Set.of(new Membership("ben", "north", true));
        var after = Set.of(new Membership("ben", "south", true));
        if (!canRead(member, north, before) || canRead(member, south, before)
                || !canRead(manager, north, before) || canRead(manager, south, before)
                || canRead(manager, north, after) || !canRead(manager, south, after)
                || canRead(manager, north, null) || !canRead(admin, south, null)
                || canRead(missingRead, south, before)) {
            throw new AssertionError("Unexpected scope or roster decision");
        }
    }
}
~~~
