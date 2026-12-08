## Inspect a loaded account

~~~mission
project-detached-userdetails
~~~

~~~passage
study-custom-user-details
~~~
### Custom `UserDetails`

Load the active and locked records. Copy identity, map the role and permission strings and observe the inverse lock predicate in the resulting object. Project a stable account identifier, canonical username, encoded verifier, mapped authorities and required status flags. Keep the class detached from persistence and out of public JSON. It supplies data for authentication; it does not carry proof that this request is authenticated. If your custom object implements CredentialsContainer, design credential erasure and caching together so an erased copy does not break future verification.

~~~passage
study-custom-user-service
~~~
### Custom `UserDetailsService`

Implement loadUserByUsername using the same key policy as registration. Return a fully populated UserDetails or throw UsernameNotFoundException. This lookup does not compare the raw password, establish a security context or issue a session. A configured DaoAuthenticationProvider performs password verification separately. [Spring Security provider](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/passwords/dao-authentication-provider.html)

## Project roles and grants

~~~mission
map-loaded-authorities
~~~

~~~passage
study-mapped-authorities
~~~
### Mapping roles and permissions

With the default role prefix, hasRole("SUPPORT") checks for ROLE_SUPPORT. For an atomic permission use an exact authority such as ticket:read. Keep role names and permission codes distinct and deduplicate the final strings. Resource authorization remains separate. An empty or invalid grant set needs an explicit application policy; the included account fixture requires at least one mapped authority.

## Map account conditions

~~~mission
map-loaded-status
~~~

~~~passage
study-mapped-status
~~~
### Account-state mapping

Map enabled directly and invert locked for isAccountNonLocked(). Also decide how to represent account expiry and credential expiry. The fixture does not model expiration, so its defaults are explicitly acceptable. A disabled or locked account can still load successfully. The provider later evaluates the returned flags. Lookup success establishes that a record exists.

### Run a detached account projection

This example compiles against Spring Security 7.1.0. An in-memory repository fixture provides already-loaded values. A real JPA service must select the required associations and build the snapshot before closing the transaction.

~~~java
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Stream;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

class AccountLoadingExample {
    record Row(long id, String key, String encoded, boolean enabled,
               boolean locked, List<String> roles, List<String> permissions) {}

    interface Accounts {
        Optional<Row> findByKey(String canonicalKey);
    }

    static final class AccountDetails implements UserDetails {
        final long accountId;
        private final String username, encoded;
        private final boolean enabled, locked;
        private final List<SimpleGrantedAuthority> authorities;

        AccountDetails(Row row) {
            accountId = row.id();
            username = row.key();
            encoded = row.encoded();
            enabled = row.enabled();
            locked = row.locked();
            authorities = Stream.concat(row.roles().stream().map(role -> "ROLE_" + role),
                    row.permissions().stream()).distinct().sorted()
                .map(SimpleGrantedAuthority::new).toList();
            if (authorities.isEmpty()) throw new UsernameNotFoundException("Unavailable account");
        }

        public String getUsername() { return username; }
        public String getPassword() { return encoded; }
        public boolean isEnabled() { return enabled; }
        public boolean isAccountNonLocked() { return !locked; }
        public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    }

    static final class Loader implements UserDetailsService {
        private final Accounts accounts;
        Loader(Accounts accounts) { this.accounts = accounts; }

        public UserDetails loadUserByUsername(String supplied) {
            String key = supplied.strip().toLowerCase(Locale.ROOT);
            return accounts.findByKey(key).<UserDetails>map(AccountDetails::new)
                .orElseThrow(() -> new UsernameNotFoundException("Unavailable account"));
        }
    }

    public static void main(String[] args) {
        var fixture = new Row(7, "iris@example.test", "[fixture verifier]", true, true,
            List.of("SUPPORT"), List.of("ticket:read", "ticket:read"));
        var loader = new Loader(key -> key.equals(fixture.key()) ? Optional.of(fixture) : Optional.empty());
        var loaded = loader.loadUserByUsername(" IRIS@example.test ");
        if (!loaded.isEnabled() || loaded.isAccountNonLocked()
            || !loaded.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList()
                .equals(List.of("ROLE_SUPPORT", "ticket:read"))) {
            throw new AssertionError("Projection contract failed");
        }
        try {
            loader.loadUserByUsername("missing@example.test");
            throw new AssertionError("Missing row was accepted");
        } catch (UsernameNotFoundException expected) {
            // This is an internal lookup outcome.
        }
    }
}
~~~

## Audit the failure boundary

~~~mission
audit-loaded-failures
~~~

~~~passage
study-username-not-found
~~~
### Username-not-found behavior

Throw UsernameNotFoundException when the repository has no matching account. Do not return null or a fabricated principal. DaoAuthenticationProvider normally hides that exception as BadCredentialsException. The loader must still distinguish an infrastructure failure internally instead of treating every repository error as a missing row.

~~~passage
study-enumeration-defense
~~~
### Preventing user enumeration

Design a uniform public credential-failure response. Review status, body and exposed headers together, and test latency distributions and follow-up behavior under controlled conditions. An identical message alone is insufficient. Keep detailed diagnostics access-controlled and avoid exposing account identifiers unnecessarily. A data store outage still needs internal operational visibility.

## Close the persistence boundary

~~~mission
verify-context-window-materialization
~~~

~~~passage
study-loading-transaction
~~~
### Transaction and lazy-loading considerations

Load the needed roles and permissions inside a service-owned read-only transaction using a deliberate fetch plan such as an entity graph or dedicated query. The final rehearsal deliberately compares a retained lazy association with copied data. Move materialization before closure and then examine a readable active snapshot, a locked snapshot and a missing record. Keep the internal failure causes separate from the external response. Avoid a security object that includes lazy entities, and test with Open EntityManager in View disabled. Read-only is a transaction hint, neither a permission boundary nor a substitute for the fetch plan. [Spring Data JPA queries](https://docs.spring.io/spring-data/jpa/reference/4.1/jpa/query-methods.html)
