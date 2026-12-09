## Trace the two identifiers

~~~mission
inspect-stored-owner-lens
~~~

~~~passage
study-owner-principal
~~~
### Authenticated user identifier

Use the stable actor ID established by authentication. Compare Ada’s identity to both records without changing her read grant.

~~~passage
study-owner-record
~~~
### Resource owner identifier

Take owner identity from the authoritative stored row. The URL identifies a lookup target. The row supplies the owner used in the decision.

~~~passage
study-owner-client
~~~
### Avoiding client-supplied ownership

Treat a client’s ownership label as untrusted input. The lens can show conflicting values while the established actor and stored owner remain the two deciding inputs.

~~~passage
study-owner-idor
~~~
### Preventing IDOR

Authorize the operation for the resolved record before returning it or changing state. Even opaque identifiers need independent checks. [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

## Run read, edit and delete

~~~mission
trace-owned-write-ledger
~~~

~~~passage
study-owner-policy
~~~
### Ownership policy

Combine the operation grant with the ownership relation. The same owner may read or update and still lack deletion authority.

~~~passage
study-owner-read
~~~
### Read-own-resource

A read-own operation needs both read capability and ownership. A deliberately scoped admin read can be a separate policy branch.

~~~passage
study-owner-update
~~~
### Update-own-resource

Use the requested ID to locate the row. Enforce scope at the mutation, and modify only authorized fields. Read the before and after state in the ledger.

~~~passage
study-owner-delete
~~~
### Delete-own-resource

Own-delete is distinct from read and update. Assign the fictional delete grant and run the scoped delete after observing the denial without it.

## Bound the administrator exception

~~~mission
inspect-ownership-override
~~~

~~~passage
study-owner-admin
~~~
### Admin override

Name the exact operations the override covers. Here the administrator can read either record and cannot write them by virtue of that override.

## Compare enforcement paths

~~~mission
compare-ownership-boundaries
~~~

~~~passage
study-owner-enforcement
~~~
### Query-level versus service-level enforcement

A scoped query can bind actor and record in the same predicate. A service guard can express richer policy. Keep its decision and mutation consistent under concurrent change.

## Verify the ownership contract

~~~mission
check-ownership-response-contract
~~~

~~~passage
study-owner-response
~~~
### Not-found versus forbidden trade-offs

Choose a consistent public response for missing and refused records. Concealment can make both return 404, while a 403 contract makes an established caller’s denial explicit. Neither response proves the mutation was prevented.

### Verify denial and state integrity together

Exercise an owned operation, a different owner's operation, a missing record, and an absent action grant. Verify both the returned decision and state after a denial. In this offline example a typed caller stands in for the verified application identity and grants. A synchronized in-memory store keeps the predicate and mutation together. In a database use the appropriate transaction or a conditional statement, and assert affected-row behavior.

~~~java
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

class OwnedTaskContract {
    record Caller(String accountKey, Set<String> grants) {}
    record Task(String ownerKey, String title) {}

    private final Map<String, Task> tasks = new HashMap<>();

    synchronized boolean update(Caller caller, String key, String title) {
        var task = tasks.get(key);
        if (caller == null || task == null
                || !caller.grants().contains("task:edit")
                || !task.ownerKey().equals(caller.accountKey())) {
            return false;
        }
        tasks.put(key, new Task(task.ownerKey(), title));
        return true;
    }

    public static void main(String[] args) {
        var api = new OwnedTaskContract();
        api.tasks.put("t-28", new Task("ada", "Initial"));
        var owner = new Caller("ada", Set.of("task:edit"));
        var reader = new Caller("ada", Set.of("task:read"));
        var other = new Caller("ben", Set.of("task:edit"));
        if (api.update(other, "t-28", "Denied")
                || api.update(reader, "t-28", "Denied")
                || api.update(owner, "missing", "Denied")
                || api.update(null, "t-28", "Denied")
                || !api.tasks.get("t-28").equals(new Task("ada", "Initial"))) {
            throw new AssertionError("Denied edits must preserve state");
        }
        if (!api.update(owner, "t-28", "Approved")
                || !api.tasks.get("t-28").equals(new Task("ada", "Approved"))) {
            throw new AssertionError("An approved edit preserves ownership");
        }
    }
}
~~~
