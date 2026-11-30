## Inspect the Authentication snapshot

~~~mission
inspect-authority-snapshot
~~~

~~~passage
study-spring-granted-authority
~~~
### `GrantedAuthority`

Use Authentication from the successful authentication boundary introduced in Session 2.3. Its principal identifies the caller and getAuthorities() supplies the grants the decision can inspect. A SimpleGrantedAuthority stores a string. Some complex authority implementations need a manager that understands them. The snapshot here uses ordinary strings, standard Servlet authorization, and no configured role hierarchy or extra manager checks. [Spring Security authorization architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/architecture.html)

## Step through the exact rule

~~~mission
evaluate-authority-contract
~~~

~~~passage
study-spring-role-prefix
~~~
### Role prefix conventions

The default role prefix is ROLE_. Store or project ROLE_REVIEWER as the authority while passing REVIEWER to the role helper. A configured prefix can change role resolution. Scope authority prefixes are a separate conversion policy, and have no effect on what a role helper expects.

~~~passage
study-spring-has-role
~~~
### `hasRole`

In the default Servlet rule factory, hasRole("REVIEWER") evaluates the ROLE_REVIEWER requirement. Pass the unprefixed logical name. In the fixture the selected rule is already known and AuthorizationFilter asks the corresponding authorization manager to decide. This lesson isolates what that rule checks. Session 5.3 covers deciding which rule matches.

~~~passage
study-spring-has-authority
~~~
### `hasAuthority`

Use hasAuthority when specifying the exact string. hasAuthority("REVIEWER") checks REVIEWER and does not select ROLE_REVIEWER. Text case and prefixes are significant for SimpleGrantedAuthority checks. A successfully authenticated bearer caller who lacks the required grant reaches denial rather than an authentication challenge under the fixture’s configured exception handlers. [Servlet request authorization rules](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

### Verify the managers offline with Spring Security 7.1.0

This program constructs an already authenticated fixture with fictional values. A real provider establishes that state only after verifying evidence. No network, database, security chain, or credential is involved.

~~~java
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authorization.DefaultAuthorizationManagerFactory;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class AuthorityContractExample {
    public static void main(String[] args) {
        var rules = new DefaultAuthorizationManagerFactory<Object>();
        var caller = UsernamePasswordAuthenticationToken.authenticated(
            "sample-reviewer", null, List.of(
                new SimpleGrantedAuthority("ROLE_REVIEWER"),
                new SimpleGrantedAuthority("work:read")));
        if (!rules.hasRole("REVIEWER").authorize(() -> caller, null).isGranted()
                || !rules.hasAuthority("ROLE_REVIEWER").authorize(() -> caller, null).isGranted()
                || !rules.hasAuthority("work:read").authorize(() -> caller, null).isGranted()
                || rules.hasAuthority("REVIEWER").authorize(() -> caller, null).isGranted()
                || rules.hasAuthority("Work:Read").authorize(() -> caller, null).isGranted()
                || rules.hasAuthority("work:publish").authorize(() -> caller, null).isGranted()) {
            throw new AssertionError("Unexpected exact-authority result");
        }
    }
}
~~~

## Build the approved permission bundle

~~~mission
project-authority-roles
~~~

~~~passage
study-spring-role-permissions
~~~
### Role-to-permission mapping

Project an approved role assignment to separate action authorities. A ROLE_REVIEWER entry does not by itself imply work:read or work:export. For this application the server maps the recognized reviewer role to work:read only, and keeps the role marker for job checks. In a real application, source-specific adapters can call a shared mapping and deduplicate the final collection. Test the required grant and at least one adjacent denial.

## Reconcile JWT and database inputs

~~~mission
reconcile-authority-sources
~~~

~~~passage
study-spring-jwt-grants
~~~
### JWT authority claims

Review the decoder-to-converter handoff from Session 4.7. Standard JWT Resource Server scope conversion uses scope or scp and the SCOPE_ prefix. Application roles or custom permission claims require explicit conversion and an issuer agreement. Map only approved values from a JWT which passed the appropriate verifier and policy. A decoded claim by itself is not trusted. [Spring Resource Server JWT configuration](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

~~~passage
study-spring-db-grants
~~~
### Database authority mapping

For database-backed authentication, build UserDetails authorities from a trusted account projection and load role and grant relationships deliberately, as explored in Session 3.4. The provider verifies the credentials before an authenticated result carries the projected grants. Use a defined mapping for persisted codes, handle empty or unknown codes without granting privileges, and plan for the age of cached or session-held snapshots. Identity source and permission namespace are independent choices.

## Run the authorization release check

~~~mission
release-authority-contract
~~~

~~~passage
study-spring-authority-names
~~~
### Avoiding inconsistent authority names

Define one exact name per internal capability and a reviewed mapping from each trusted source. Keep SCOPE_ and ROLE_ where their semantics matter. Prefer explicit aliases during a migration over lowercasing every unknown value or broadening the route check. To debug a denial, identify the selected rule, record the stage that stopped, and inspect the exact effective grants without logging credentials. Test positive inputs, verified callers with empty or wrong-case values, and invalid evidence separately.
