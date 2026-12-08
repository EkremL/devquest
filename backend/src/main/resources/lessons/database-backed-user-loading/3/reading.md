## Inspect a loaded account

~~~mission
wire-user-details-snapshot
~~~

~~~passage
study-custom-user-details
~~~
### Custom `UserDetails`

Wire the trusted repository values into UserDetails. The complete class holds a stable identifier, canonical username, private verifier, mapped grants and status flags. Treat it as detached authentication input. If it implements CredentialsContainer, coordinate erasure and caching.

~~~passage
study-custom-user-service
~~~
### Custom `UserDetailsService`

loadUserByUsername uses the registration key policy and returns a complete record or throws UsernameNotFoundException. DaoAuthenticationProvider handles password verification. The loader does not establish a session. [Spring Security provider](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/passwords/dao-authentication-provider.html)

## Project roles and grants

~~~mission
map-loaded-authorities
~~~

~~~passage
study-mapped-authorities
~~~
### Mapping roles and permissions

With the default prefix, hasRole("SUPPORT") tests ROLE_SUPPORT. Match ticket:read as an exact authority. Deduplicate the mapped set and define your policy for absent grants. This fixture requires at least one.

## Map account conditions

~~~mission
map-loaded-status
~~~

~~~passage
study-mapped-status
~~~
### Account-state mapping

Map enabled directly and invert locked for isAccountNonLocked(). The supplied fixtures model neither account nor credential expiry. A locked row may load correctly and still fail provider eligibility.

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

Throw UsernameNotFoundException for an absent row. DaoAuthenticationProvider normally hides it as BadCredentialsException. An infrastructure failure still needs a distinct internal diagnosis.

~~~passage
study-enumeration-defense
~~~
### Preventing user enumeration

Compare public status, body and headers across failures. Test timing and follow-up behavior separately. Keep internal causes such as a repository outage visible only in appropriately restricted diagnostics.

## Close the persistence boundary

~~~mission
move-authorities-across-context
~~~

~~~passage
study-loading-transaction
~~~
### Transaction and lazy-loading considerations

Move authority materialization before close(). Select the required associations with a real fetch plan inside a service-owned read-only transaction. Test with Open EntityManager in View disabled. Read-only is a hint and does not fetch associations. [Spring Data JPA queries](https://docs.spring.io/spring-data/jpa/reference/4.1/jpa/query-methods.html)
