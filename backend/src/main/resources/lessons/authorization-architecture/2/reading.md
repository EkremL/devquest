## Place the enforcement boundaries

~~~mission
connect-domain-enforcement-blueprint
~~~

~~~passage
study-arch-ui
~~~
### Avoiding authorization only in the UI

Use the UI to communicate affordances. The owner of a protected operation makes and enforces the permission decision using its own trusted facts.

~~~passage
study-arch-gateway
~~~
### Avoiding authorization only at the gateway

A gateway can enforce an HTTP entrance contract. A worker or other entry can reach the same operation without crossing it. Place the operation’s authoritative guard where all callers converge.

## Trace a request to its first decision

~~~mission
trace-authorization-entry
~~~

~~~passage
study-arch-manager
~~~
### Custom authorization manager overview

AuthorizationManager connects Spring’s authorization boundary to a decision. Its context depends on what it protects, such as a Servlet request or a method invocation. [Spring Security authorization architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/architecture.html)

~~~passage
study-arch-domain
~~~
### Domain-policy methods

A domain-policy method evaluates the actor, requested operation and authoritative resource. Keep policy decisions independent of the transport so different adapters can call the same rule.

## Compare reusable policy adapters

~~~mission
wire-authorization-adapters
~~~

~~~passage
study-arch-policy
~~~
### Reusable policy service

Use one policy implementation for decisions that must agree across channels. Provide trusted inputs and apply enforcement before the operation reaches data or side effects.

~~~passage
study-arch-evaluator
~~~
### Permission evaluator overview

PermissionEvaluator can supply a hasPermission expression with a domain decision. It must be configured and receives trusted inputs from the protected operation and policy. It does not create the policy.

## Unify the service’s decisions

~~~mission
align-authorization-entrypoints
~~~

~~~passage
study-arch-duplication
~~~
### Avoiding hard-coded checks everywhere

Look for a controller, worker and method guard that interpret the same operation differently. Refactor repeated conditions into a shared policy, then compare both callers.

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
project-decision-audit-receipt
~~~

~~~passage
study-arch-audit
~~~
### Auditing sensitive decisions

Record bounded decision provenance such as actor reference, action, outcome, policy revision and a short reason for the authorized audit audience. Keep raw credentials and private payloads out of the audit projection.
