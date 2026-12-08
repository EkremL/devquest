## Construct the login command

~~~mission
issue-bounded-login-receipts
~~~

~~~passage
study-login-request
~~~
### Login request DTO

Accept a lookup identifier and raw password as input. Define one identifier policy with registration and user loading. The raw password travels only to verification. It is neither normalized as an email nor copied into diagnostics.

~~~passage
study-login-response
~~~
### Login response DTO

For this session-backed application, the JSON response is a deliberately small status receipt; the session mechanism is separate. Exclude the Authentication object, verifier, presented credential and persistence entity. Successful sign-in alone does not authorize a resource.

~~~passage
study-login-token
~~~
### `UsernamePasswordAuthenticationToken`

Use UsernamePasswordAuthenticationToken.unauthenticated(identifier, password) at intake. Its name describes the evidence type. In the opening, create the submitted token and inspect the provider return before issuing a receipt. Compare accepted and rejected fictional proof. Constructing the request token establishes no proof. In this setup the trusted provider constructs the successful result.

## Trace verification ownership

~~~mission
trace-password-manager
~~~

~~~passage
study-login-manager
~~~
### `AuthenticationManager`

Call AuthenticationManager.authenticate(request). ProviderManager is a common implementation that delegates to providers supporting the token type. The API returns an authenticated result on success or throws an AuthenticationException on failure. Calling the manager does not itself save a SecurityContext.

~~~passage
study-login-provider
~~~
### `DaoAuthenticationProvider`

A configured DaoAuthenticationProvider obtains UserDetails and uses its configured PasswordEncoder for verification. A successful result includes a loaded principal and authorities, including the password-factor authority in Spring Security 7.1. [Spring Security DAO provider](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/passwords/dao-authentication-provider.html)

~~~passage
study-login-password-check
~~~
### Password verification flow

PasswordEncoder.matches compares the submitted value against the stored encoded verifier. Do not encode again and compare strings. The format owns its salt and checksum logic. The provider may use timing mitigations for a missing account; the trace models the logical decision, not exact calls or response times.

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

Status predicates and credential matching answer separate questions. Disabled, locked, expired account or expired credentials may prevent authentication. This model shows the relevant reason; it does not guarantee the order, number of checks or timing for every provider configuration.

## Carry identity into the next request

~~~mission
wire-password-context
~~~

~~~passage
study-login-success
~~~
### Authentication success

A successful manager result is available to the caller. This custom session-backed endpoint must apply the configured SessionAuthenticationStrategy where appropriate, populate a fresh SecurityContext and save it through its configured SecurityContextRepository for future requests. A built-in filter can handle those steps for its own mechanism. The final ledger illustrates a faulty custom endpoint that reports success even though it skipped context save. Probe a later request without new credential evidence. [Spring session management](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/session-management.html)

~~~passage
study-login-failure
~~~
### Authentication failure

A failed attempt contributes no new authenticated identity. In this fixture the route starts with an anonymous context. A failure creates no authenticated session or success receipt. A verified caller lacking permission on a later resource follows authorization policy instead.

## Review the login incident

~~~mission
reconcile-session-save-ledger
~~~

~~~passage
study-login-public-errors
~~~
### Safe external error messages

The illustrated JSON login maps its credential and account rejection cases to a uniform failure response. Preserve the mechanism's appropriate HTTP semantics and review other observable signals. Treat malformed input and operational outages according to their own contract. Never echo credentials, exact account state or framework exception messages.

~~~passage
study-login-audit
~~~
### Internal audit events

Record a trusted correlation ID, outcome and bounded failure category. Restrict access and retention. A successful manager result and a committed session are distinct events. Repair the save and replay both accepted and rejected requests. A useful record distinguishes verified evidence, the persistence operation and what the next request actually restored. Avoid ambiguous audit records that count an exception or a storage failure as a completed sign-in.
