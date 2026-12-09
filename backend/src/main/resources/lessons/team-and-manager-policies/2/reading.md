## Inspect the current roster

~~~mission
inspect-readable-collection
~~~

~~~passage
study-team-membership
~~~
### Team membership

Use current membership facts from an authoritative source. This fixture derives the task’s team from its owner’s roster entry. A different application could store team scope directly on the task.

~~~passage
study-team-manager
~~~
### Team manager

Treat a manager role as an eligibility marker. The North relationship specifies where that eligibility applies. Compare the manager’s input scope against the owner’s current team.

## Build the readable task set

~~~mission
compare-team-scope
~~~

~~~passage
study-team-manager-read
~~~
### Manager reads team tasks

The manager retains both North tasks before the roster edit and cannot retain the South task. The selected team defines the decision in addition to the operation permission.

~~~passage
study-team-owner-read
~~~
### User reads own tasks

The owner branch uses the verified actor and stored owner. Lea keeps ownership of N-42 when she moves to a new team.

~~~passage
study-team-admin-read
~~~
### Administrator reads all tasks

This fixture declares an explicit administrator read-all path. A role label or precedence assumption alone does not grant that outcome.

## Replay a membership change

~~~mission
compare-roster-revisions
~~~

~~~passage
study-team-membership-change
~~~
### Membership changes

Move Lea between teams and compare the same record under the old and current rosters. The manager scope changes while the owner identity stays fixed.

~~~passage
study-team-stale
~~~
### Preventing stale authorization

Old tokens and cached decisions can preserve former relationships. Bound or invalidate stale evidence according to the operation’s freshness requirements. The replay makes the two data revisions explicit.

## Align two service entry points

~~~mission
align-team-policy-callers
~~~

~~~passage
study-team-central-policy
~~~
### Centralizing policy logic

Have both service entry points call one decision policy using the same authoritative inputs. A shared function cannot make a stale input current.

## Sign off on the team policy

~~~mission
release-team-regression
~~~

~~~passage
study-team-combinations
~~~
### Testing policy combinations

Verify the same record before and after a move. Include an owner, in-scope manager, out-of-scope manager, explicit administrator and missing grant. Compare both positive and negative outcomes.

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
