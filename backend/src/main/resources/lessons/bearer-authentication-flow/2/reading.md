## Inspect the credential carrier

~~~mission
scan-bearer-envelope
~~~

~~~passage
study-bearer-header
~~~
### `Authorization: Bearer`

RFC 6750 defines the Authorization header scheme for bearer credentials. It carries evidence and needs authenticated transport. The scheme alone says nothing about the caller.

~~~passage
study-extract-bearer-header
~~~
### Header extraction

The configured resolver extracts the candidate before verification. Prefer the built-in resolver for the standard carrier and reject ambiguous inputs.

~~~passage
study-missing-bearer-header
~~~
### Missing header

No header means no bearer candidate. A public request may continue. A protected route can challenge when it has no authenticated caller.

~~~passage
study-wrong-bearer-scheme
~~~
### Incorrect scheme

A Basic header is evidence for another mechanism, if configured. Scheme names are case-insensitive. This route only uses Bearer.

~~~passage
study-empty-bearer-value
~~~
### Empty token

The empty bearer specimen is malformed. It stops before trust checks. Use the configured resolver and failure semantics. [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html)

## Trace verified identity creation

~~~mission
trace-bearer-verification
~~~

~~~passage
study-validate-bearer-evidence
~~~
### Credential validation

A configured decoder verifies integrity and applies the claims contract. The resolver does neither.

~~~passage
study-create-bearer-identity
~~~
### Authenticated identity creation

After successful verification and policy, the default JWT principal is a Jwt and its name normally comes from sub. A configured converter can alter that mapping. [JWT resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Test authority at the resource

~~~mission
map-bearer-grants
~~~

~~~passage
study-bearer-authority-mapping
~~~
### Authority mapping

The default converter reads scope or scp and maps the values under SCOPE_. The check uses exact granted names. Resource ownership still belongs to application policy.

## Deliver the verified request

~~~mission
deliver-bearer-context
~~~

~~~passage
study-bearer-context
~~~
### Security context population

The authentication mechanism publishes the verified result to the current SecurityContext. Persistence for later requests depends on the configured repository and mechanism.

~~~passage
study-bearer-controller
~~~
### Controller access

Authorization can stop a verified caller lacking a grant with 403. A protected request with no accepted identity is challenged; its controller remains cold. [Servlet resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/index.html)

## Close the request boundary

~~~mission
rehearse-bearer-holder-exit
~~~

~~~passage
study-bearer-cleanup
~~~
### Security context cleanup

Play a normal exit and an exception. FilterChainProxy normally clears the holder after processing. The isolated fixture’s holder owner must clean up in finally. The next worker task starts independently. [Spring Security architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

### Check a verified handoff on one thread

This Java fixture starts after successful verification and scope mapping. It demonstrates a context's lifetime without a server or credential.

~~~java
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

class BearerContextExample {
    static void invokeVerified(String name, Runnable downstream) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
            name, null, List.of(new SimpleGrantedAuthority("SCOPE_ticket:read"))));
        try {
            SecurityContextHolder.setContext(context);
            downstream.run();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    public static void main(String[] args) {
        try {
            invokeVerified("acct-42", () -> {
                var current = SecurityContextHolder.getContext().getAuthentication();
                if (!current.isAuthenticated() || !"acct-42".equals(current.getName())
                        || current.getAuthorities().stream().noneMatch(
                            grant -> "SCOPE_ticket:read".equals(grant.getAuthority()))) {
                    throw new AssertionError("Verified mapping missing");
                }
                throw new IllegalStateException("fictional downstream failure");
            });
            throw new AssertionError("Expected downstream failure");
        } catch (IllegalStateException expected) {
            if (SecurityContextHolder.getContext().getAuthentication() != null) {
                throw new AssertionError("Context survived request failure");
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
~~~
