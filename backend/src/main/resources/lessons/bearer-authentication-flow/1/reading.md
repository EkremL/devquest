## Inspect the credential carrier

~~~mission
inspect-bearer-carrier
~~~

~~~passage
study-bearer-header
~~~
### `Authorization: Bearer`

RFC 6750 defines carrying the bearer credential in the Authorization header. Treat the entire credential as a secret and use authenticated TLS in deployment. A bearer scheme identifies how evidence is presented. It does not establish identity.

~~~passage
study-extract-bearer-header
~~~
### Header extraction

The resource server resolves the configured carrier before authenticating. Use the framework bearer resolver unless there is a specific need to change the source. This workbench accepts one canonical header and does not model every parse detail. Reject ambiguous credentials using the configured resolver instead of silently choosing one.

~~~passage
study-missing-bearer-header
~~~
### Missing header

A missing header supplies no bearer evidence. In this fixture a public route can continue and a protected route prompts for authentication. Absence does not imply an invalid supplied token.

~~~passage
study-wrong-bearer-scheme
~~~
### Incorrect scheme

A Bearer-only mechanism should not interpret a Basic header as a bearer token. Other mechanisms may handle their own schemes if configured. HTTP authentication scheme names are case-insensitive.

~~~passage
study-empty-bearer-value
~~~
### Empty token

A bare scheme or an empty credential does not proceed to signature verification. The fixture classifies a Bearer header with no value as malformed. Use the resolver and its error semantics rather than trimming a prefix and trusting whatever is left. [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html)

## Trace verified identity creation

~~~mission
trace-bearer-verification
~~~

~~~passage
study-validate-bearer-evidence
~~~
### Credential validation

For JWT-backed resource servers, a configured provider uses a trusted decoder to verify integrity and apply required claim rules. Parsing in the resolver is not validation. Invalid credentials fail without creating a principal.

~~~passage
study-create-bearer-identity
~~~
### Authenticated identity creation

An accepted result associates an authenticated principal with trusted attributes. By default, the JWT resource-server principal is a Jwt and its name normally comes from sub. A converter can change the mapping according to the application contract. [JWT resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)

## Test authority at the resource

~~~mission
map-bearer-grants
~~~

~~~passage
study-bearer-authority-mapping
~~~
### Authority mapping

The default JWT authorities converter typically reads scope or scp and prefixes mapped values with SCOPE_. Match method and request authorization to the exact granted names. Scope alone does not establish resource ownership. This model uses one exact read grant and assumes the resource record is in scope.

## Deliver the verified request

~~~mission
deliver-bearer-context
~~~

~~~passage
study-bearer-context
~~~
### Security context population

After success the configured bearer authentication filter populates a SecurityContext for downstream consumers. This request-scoped fixture uses no cross-request session restoration. Persistence depends on the configured repository and mechanism.

~~~passage
study-bearer-controller
~~~
### Controller access

Authorization evaluates the configured request policy before the protected controller runs. Under the fixture policy a verified principal without the required authority receives 403. A protected request without accepted evidence reaches a bearer challenge, and the controller never runs. [Servlet resource server](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/index.html)

## Close the request boundary

~~~mission
audit-bearer-cleanup
~~~

~~~passage
study-bearer-cleanup
~~~
### Security context cleanup

In the normal Servlet security chain FilterChainProxy clears the holder after processing. Thread reuse makes lifecycle ownership important. When an isolated component owns the holder, clear it in finally, including error paths. A manually installed context is not proof that a real filter chain behaved correctly. [Spring Security architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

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
