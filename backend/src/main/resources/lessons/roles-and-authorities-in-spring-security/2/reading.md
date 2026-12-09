## Inspect the Authentication snapshot

~~~mission
cast-effective-authorities
~~~

~~~passage
study-spring-granted-authority
~~~
### `GrantedAuthority`

The authorization layer reads GrantedAuthority values from Authentication. Inspect the direct strings first, then the effective authorities made reachable by the configured decision manager. [Spring Security authorization architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/architecture.html)

## Step through the exact rule

~~~mission
evaluate-authority-contract
~~~

~~~passage
study-spring-role-prefix
~~~
### Role prefix conventions

This fixture uses the default ROLE_ convention for hasRole. The role argument REVIEWER produces a check for ROLE_REVIEWER. Scope prefixes and other application conventions have separate configuration owners.

~~~passage
study-spring-has-role
~~~
### `hasRole`

Under the stated convention, hasRole("REVIEWER") checks the corresponding role authority. A configured role hierarchy can expand reachable roles. A lead has no automatic inheritance before the edge is declared and applied.

~~~passage
study-spring-has-authority
~~~
### `hasAuthority`

hasAuthority("review:write") checks an exact authority in the effective set. The role edge in the foundry does not add this operation. Inspect the role and capability requirements separately.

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

Translate approved role and job policy to explicit capabilities. Preserve the role when a separate guard uses it. A narrow operation grant can evolve without assigning a more powerful role.

## Reconcile JWT and database inputs

~~~mission
reconcile-authority-sources
~~~

~~~passage
study-spring-jwt-grants
~~~
### JWT authority claims

Convert claims only after credential verification and profile checks. The default scope converter commonly produces SCOPE_ authorities. Define an explicit mapping when two trusted sources must produce the same application grant.

~~~passage
study-spring-db-grants
~~~
### Database authority mapping

Map authorized database role and permission records to exact strings while building the user snapshot. Keep naming and duplicates under the producer contract. A stored label does not update an already-issued token.

## Run the authorization release check

~~~mission
verify-authority-producer-contract
~~~

~~~passage
study-spring-authority-names
~~~
### Avoiding inconsistent authority names

Keep the guard fixed while normalizing the two sources. Test positive and negative subjects from each producer. A 403 can come from a string mismatch or genuinely missing permission.
