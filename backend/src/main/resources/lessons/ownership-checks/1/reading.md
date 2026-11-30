## Trace the two identifiers

~~~mission
trace-ownership-evidence
~~~

~~~passage
study-owner-principal
~~~
### Authenticated user identifier

Start with the verified Authentication covered in Session 2.3. Resolve it to an immutable application account key. Define how that mapping works when several issuers or identity stores coexist. The fixtures use one configured source. An operation grant from Session 5.2 names what the caller may do, and the verified account key determines whose records can be in scope.

~~~passage
study-owner-record
~~~
### Resource owner identifier

The task key selects a stored record. Its owner key is a relationship stored by the application and should use the same account identity namespace as the caller. Compare these keys after checking the operation grant. A display name, team label or task key is a different kind of value.

~~~passage
study-owner-client
~~~
### Avoiding client-supplied ownership

Request data can specify permitted edits such as a title. Ownership assignment and transfers are server-managed operations. Exclude ownership from ordinary edit DTOs or reject unexpected ownership fields. This lab rejects a field that the edit schema does not allow before checking ownership.

~~~passage
study-owner-idor
~~~
### Preventing IDOR

Insecure direct object reference is a missing object-level authorization check. Require an explicit server-side decision on every supported action, including reads, writes and deletes. Opaque identifiers can reduce accidental discovery, but they cannot establish a caller’s entitlement. Review authorized and denied fixtures and verify the denied operation had no effects. [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

## Run read, edit and delete

~~~mission
run-ownership-operation
~~~

~~~passage
study-owner-policy
~~~
### Ownership policy

The task API in this lesson requires three things for an ordinary operation: an authenticated caller, its operation grant, and equality between the verified account key and the stored owner of the target. Deny an unresolved identity, grant, or relationship. Select scope explicitly in a named policy at the boundary you can test.

~~~passage
study-owner-read
~~~
### Read-own-resource

An owned read returns only the scoped record and an approved representation. Apply the same rule when retrieving a single object or listing records. A successful request-level check only permits entry to the service. The service or scoped query still has to decide which object can be returned.

~~~passage
study-owner-update
~~~
### Update-own-resource

Check edit permission and ownership before mutating. An owned query followed by an unguarded later write leaves room for the ownership relation to change. Use an atomic conditional write, or recheck with transaction and concurrency controls suitable for the application. Keep ownership immutable through ordinary edits.

~~~passage
study-owner-delete
~~~
### Delete-own-resource

Deletion needs its own entitlement and scope. Use a conditional delete or an equivalent transaction boundary and verify whether the scoped mutation matched. A denied fixture should preserve the stored row and suppress external effects.

## Bound the administrator exception

~~~mission
inspect-ownership-override
~~~

~~~passage
study-owner-admin
~~~
### Admin override

An override is a separate policy rule. This fixture requires the underlying read grant and a distinct task:read:any grant to read a different owner's task. The exception does not cover editing or deletion. Audit the verified caller, operation and result without publishing sensitive record data. Keep default denial for unknown cases.

## Compare enforcement paths

~~~mission
compare-ownership-boundaries
~~~

~~~passage
study-owner-enforcement
~~~
### Query-level versus service-level enforcement

An owner-scoped read query includes both task key and owner key. This prevents fetching a record outside the selected scope. A service-level policy can combine richer business context, but it must run before data is returned or a state-changing operation occurs. Keep writes scoped at the mutation boundary. In Spring Security, a managed service method can enforce a guard with method security enabled. A standalone Java predicate like the one below only runs when the application calls it. [Spring Security method authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/method-security.html)

## Verify the ownership contract

~~~mission
release-ownership-contract
~~~

~~~passage
study-owner-response
~~~
### Not-found versus forbidden trade-offs

An endpoint may return 404 for records outside the caller's scope to avoid disclosing existence. Use the same external representation for unavailable and concealed records. A verified caller can receive 403 when the application is allowed to reveal that the record exists. Specify this convention per policy and keep internal decision reasons separate. Missing authentication follows the configured entry point. [RFC 9110 status semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.4)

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
