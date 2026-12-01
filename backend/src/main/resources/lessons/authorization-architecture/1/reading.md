## Place the enforcement boundaries

~~~mission
place-authorization-controls
~~~

~~~passage
study-arch-ui
~~~
### Avoiding authorization only in the UI

A UI can present actions that make sense for a caller. It cannot be the authority that grants a protected operation. For this workspace an authenticated request reaches a managed task service, and that service makes the object decision before disclosing a row. Server policy is required even when the interface correctly hides a control.

~~~passage
study-arch-gateway
~~~
### Avoiding authorization only at the gateway

A gateway can authenticate evidence and help with coarse routing policy. Only a trusted identity propagation contract should carry caller details across the service boundary. The service checks the particular operation and current object relationship. An independently authorized worker can call the same service without going through the gateway.

## Trace a request to its first decision

~~~mission
trace-authorization-entry
~~~

~~~passage
study-arch-manager
~~~
### Custom authorization manager overview

An AuthorizationManager receives a supplier of Authentication and an object representing the secured context. In the Servlet request DSL, access(manager) can attach a manager to a selected request rule. A manager can delegate to a focused policy and return an AuthorizationDecision. Keep the protected input typed, make allow and deny explicit, and test the initial policy independently from its HTTP adapter. Earlier Session 5.3 covered matcher order. [Spring Security authorization architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/architecture.html)

~~~passage
study-arch-domain
~~~
### Domain-policy methods

Use business verbs, such as canReadTask(caller, task, currentMembership), with explicit, authoritative inputs and typed outcomes. In this application the base read grant is required before any owner or manager branch. A manager additionally needs a current assignment for the stored team. Request dispatch, business scope and repository execution are separate decisions.

## Compare reusable policy adapters

~~~mission
wire-authorization-adapters
~~~

~~~passage
study-arch-policy
~~~
### Reusable policy service

One policy service owns the operation and relationship rules, and adapters supply trusted inputs. A managed Spring service may use method security, with the advisor enabled and the call passing through the proxy, or invoke a policy directly and enforce its result. Test the policy as Java and verify the installed enforcement boundary separately.

~~~passage
study-arch-evaluator
~~~
### Permission evaluator overview

In Spring Security expressions, hasPermission can delegate to an application PermissionEvaluator configured on the applicable expression handler. It supports a target-object form and an identifier-plus-type form. An evaluator can resolve the authoritative object and delegate to the same policy. There is no automatic ownership decision from declaring an interface. Configure the appropriate handler and verify both allowed and denied object cases. [Spring Security method authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/method-security.html)

## Unify the service’s decisions

~~~mission
align-authorization-entrypoints
~~~

~~~passage
study-arch-duplication
~~~
### Avoiding hard-coded checks everywhere

If a controller and an internal worker apply independent copies of the same rule, they can diverge when scope changes. Keep one domain contract and require every entry point to call it before protected access. Constrain queries or writes consistently with the authorized scope. A separately maintained query predicate should have contract tests proving it agrees with the domain decision. This fixture treats missing membership as insufficient evidence for manager access.

### Run the adapter and the shared object decision offline

The example uses Spring Security 7.1.0's method signatures and fixture authentication. It calls the manager directly and runs no Servlet chain or managed method proxy. The caller name is already mapped to a stable application account key here.

~~~java
import java.util.List;
import org.springframework.security.authentication.AuthenticationTrustResolverImpl;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class AuthorizationArchitectureExample {
    record Task(String owner, String team) {}

    static boolean has(Authentication caller, String authority) {
        return caller != null && caller.getAuthorities().stream()
            .anyMatch(grant -> authority.equals(grant.getAuthority()));
    }

    static boolean eligible(Authentication caller) {
        return new AuthenticationTrustResolverImpl().isAuthenticated(caller)
            && has(caller, "task:read");
    }

    static boolean canRead(Authentication caller, Task task, String currentManagerTeam) {
        return eligible(caller) && (caller.getName().equals(task.owner())
            || (has(caller, "ROLE_MANAGER") && task.team().equals(currentManagerTeam)));
    }

    public static void main(String[] args) {
        AuthorizationManager<String> route = (caller, operation) ->
            new AuthorizationDecision("readTask".equals(operation) && eligible(caller.get()));
        var manager = UsernamePasswordAuthenticationToken.authenticated("mira", null,
            List.of(new SimpleGrantedAuthority("task:read"), new SimpleGrantedAuthority("ROLE_MANAGER")));
        var task = new Task("sol", "North");
        if (!route.authorize(() -> manager, "readTask").isGranted()
                || route.authorize(() -> null, "readTask").isGranted()
                || route.authorize(() -> manager, "deleteTask").isGranted()
                || !canRead(manager, task, "North")
                || canRead(manager, task, "South") || canRead(manager, task, null)) {
            throw new AssertionError("Unexpected authorization boundary");
        }
    }
}
~~~

## Review the authorization contract

~~~mission
release-authorization-architecture
~~~

~~~passage
study-arch-audit
~~~
### Auditing sensitive decisions

Record the correlation ID, controlled operation, decisive policy stage and reason code. Add a suitable actor reference when access and retention policy allow it. Keep credentials, request bodies and unnecessary protected content out of the event. Keep public denial messages independent of internal reasons. Test success, stale assignments, missing grants and equivalent protected operations from more than one entry point.
