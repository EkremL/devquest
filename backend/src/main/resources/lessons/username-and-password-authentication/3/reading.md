## Construct the login command

~~~mission
trace-login-receipt-frames
~~~

~~~passage
study-login-request
~~~
### Login request DTO

Use the same lookup identifier policy as registration. Forward the raw password only for verification. Keep its exact value and exclude it from diagnostics.

~~~passage
study-login-response
~~~
### Login response DTO

The illustrated JSON receipt reports a bounded outcome. Exclude the Authentication object, verifier and persistence entity. Session continuity has its own mechanism.

~~~passage
study-login-token
~~~
### `UsernamePasswordAuthenticationToken`

UsernamePasswordAuthenticationToken.unauthenticated carries submitted evidence. Watch the manager decision frame for an authenticated result produced by the provider.

## Trace verification ownership

~~~mission
trace-password-manager
~~~

~~~passage
study-login-manager
~~~
### `AuthenticationManager`

AuthenticationManager.authenticate returns a verified result or throws AuthenticationException. ProviderManager delegates by supported token type. Context persistence is separate.

~~~passage
study-login-provider
~~~
### `DaoAuthenticationProvider`

DaoAuthenticationProvider loads UserDetails and compares evidence using the configured encoder. The returned principal and authorities come from trusted provider output, with the password-factor authority in Spring Security 7.1. [Spring Security DAO provider](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/passwords/dao-authentication-provider.html)

~~~passage
study-login-password-check
~~~
### Password verification flow

matches compares the original submission with the stored verifier. Format and salt live inside the verifier. The visual frames show decisions, with timing protections and possible extra checks outside the model.

### Run the manager and provider in process

The fixture uses a low BCrypt cost for a quick check. It runs without a server, session store or request. Its assertions check successful authentication, credential erasure by ProviderManager and generic mismatch failure.

~~~java
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class PasswordLoginExample {
    public static void main(String[] args) {
        var encoder = new BCryptPasswordEncoder(4);
        var phrase = "violet-glass-fixture";
        var account = User.withUsername("iris")
            .password(encoder.encode(phrase)).authorities("ticket:read").build();
        var provider = new DaoAuthenticationProvider(name -> {
            if (!"iris".equals(name)) throw new UsernameNotFoundException("Unavailable");
            return account;
        });
        provider.setPasswordEncoder(encoder);
        var manager = new ProviderManager(provider);

        for (String name : new String[]{"iris", "missing"}) {
            try {
                manager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(name, "wrong-fixture"));
                throw new AssertionError("Invalid evidence was accepted");
            } catch (BadCredentialsException expected) {
                // This fixture uses the provider's neutral default for a lookup miss.
            }
        }
        var intake = UsernamePasswordAuthenticationToken.unauthenticated("iris", phrase);
        var result = manager.authenticate(intake);
        if (intake.isAuthenticated() || !result.isAuthenticated()
                || !"iris".equals(result.getName()) || result.getCredentials() != null) {
            throw new AssertionError("Unexpected token or credential lifecycle");
        }
    }
}
~~~

## Probe the account and credential gates

~~~mission
probe-password-account
~~~

~~~passage
study-login-account-check
~~~
### Account-state verification flow

Default 7.1.0 prechecks assess lock, enabled and account expiry in that order. Credential expiry is a postcheck. Optional additional password work may run on a precheck failure, so use this ordering to understand the decision, never to infer timing. [Provider API](https://docs.spring.io/spring-security/reference/7.1/api/java/org/springframework/security/authentication/dao/AbstractUserDetailsAuthenticationProvider.html)

## Carry identity into the next request

~~~mission
wire-password-context
~~~

~~~passage
study-login-success
~~~
### Authentication success

The custom session-backed endpoint applies its configured SessionAuthenticationStrategy where appropriate, creates a SecurityContext and saves it through the configured repository. Compare two requests without new proof to isolate the effect of the save. [Spring session management](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/session-management.html)

~~~passage
study-login-failure
~~~
### Authentication failure

A refused request adds no new identity. These runs start from an anonymous context. A verified caller reaching an unauthorized resource follows authorization policy instead.

## Review the login incident

~~~mission
connect-two-request-identity
~~~

~~~passage
study-login-public-errors
~~~
### Safe external error messages

Use a uniform, bounded credential-failure response for this JSON endpoint. Give malformed input and operational failure their appropriate contracts. Preserve protocol semantics and keep diagnostic details private.

~~~passage
study-login-audit
~~~
### Internal audit events

Bind each event to a trusted correlation ID. Distinguish provider acceptance, the repository save and the observation from the next request. Avoid raw credentials and restrict access and retention.
