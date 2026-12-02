## Inspect the test-installed SecurityContext

~~~mission
inspect-security-test-context
~~~

~~~passage
study-test-support
~~~
### Connect the test support to the intended layer

Use spring-security-test to install test security contexts and construct MockMvc fixtures. With Spring Test, WithSecurityContextTestExecutionListener sets up and clears the holder. For an MVC request test apply springSecurity() to the WebApplicationContext setup or use equivalent configured integration. A standalone MVC setup without the security filters does not exercise the configured chain. Build on 8.1's evidence boundaries. [Spring Security Test configuration](https://docs.spring.io/spring-security/reference/7.1/servlet/test/mockmvc/index.html).

~~~passage
study-test-mock-user
~~~
### Inspect the principal and token supplied by @WithMockUser

The default annotation builds a UsernamePasswordAuthenticationToken with a Spring Security User principal and ROLE_USER. The named user need not exist in a repository. The listener establishes a test identity, without invoking a production verifier. An empty holder contains no authentication. A configured anonymous request may instead be represented by an AnonymousAuthenticationToken. [Spring Security method tests](https://docs.spring.io/spring-security/reference/7.1/servlet/test/method.html).

## Trace role and authority strings

~~~mission
resolve-security-test-authorities
~~~

~~~passage
study-test-authorities
~~~
### Know which side adds the prefix

WithMockUser roles adds ROLE_ to each unprefixed role. Its authorities attribute supplies literal values. With the default role convention, hasRole EDITOR checks ROLE_EDITOR, while hasAuthority report:write checks report:write exactly. Exercise a matching and a near-miss fixture and verify the actual policy configuration before making assertions about custom prefixes.

## Separate anonymous, denied and CSRF outcomes

~~~mission
trace-test-request-security
~~~

~~~passage
study-test-authenticated
~~~
### Supply a principal at the request boundary

With MockMvc and configured integration, user(...) or authentication(...) supplies a test fixture for that request. Scope the fixture to the authority and principal shape required. An authorizing decision made with a seeded identity supplies evidence about the filter and policy behavior, without verifying a password or bearer token.

~~~passage
study-test-anonymous
~~~
### Select a deliberate anonymous fixture

An anonymous request can use no seeded user, or anonymous() can override a default authenticated request fixture. In this lesson's Basic entry-point model, a protected request that clears CSRF and lacks an authenticated identity receives 401. A different entry point could redirect or respond differently. Distinguish anonymous handling from a denial for a signed-in caller.

~~~passage
study-test-csrf
~~~
### Hold identity constant while changing request proof

For CSRF-protected POST tests include a case with csrf() and a matching case with missing or invalid proof. Choose asHeader() when the endpoint contract expects header transport. A CSRF test post-processor supplies proof for a fixture. It does not demonstrate a browser obtained it correctly. The modeled chain returns 403 for missing CSRF before route authorization. With valid proof, the reader's insufficient authority generates a distinct 403. [Spring Security CSRF test support](https://docs.spring.io/spring-security/reference/7.1/servlet/test/mockmvc/csrf.html).

## Fit the principal to the consumer

~~~mission
diagnose-test-principal-type
~~~

~~~passage
study-test-factory
~~~
### Install a domain principal through a context factory

Define an annotation with WithSecurityContext and a WithSecurityContextFactory that builds the intended Authentication in a fresh holder context. A default User lacks a workspace field even if its authority is correct. A factory makes a deliberate substitute for authorization and controller tests. Test actual login or token-to-principal conversion separately.

The offline Java example uses Spring Test's TestContextManager and JUnit assertions. It invokes the real listener for three annotated fixture methods and verifies role prefixing, exact authority text, a custom principal and cleanup. It starts no Servlet server and verifies no credentials.

~~~java
import static org.junit.jupiter.api.Assertions.*;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.test.context.support.WithSecurityContext;
import org.springframework.security.test.context.support.WithSecurityContextFactory;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.TestContextManager;

@ContextConfiguration(classes = ContextEvidence.Config.class)
class ContextEvidence {
    @Configuration
    static class Config {}

    record WorkspaceUser(String workspace) {}

    @Retention(RetentionPolicy.RUNTIME)
    @WithSecurityContext(factory = WorkspaceFactory.class)
    @interface WithWorkspace {
        String value();
    }

    public static class WorkspaceFactory implements WithSecurityContextFactory<WithWorkspace> {
        public SecurityContext createSecurityContext(WithWorkspace fixture) {
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                    new WorkspaceUser(fixture.value()), null,
                    List.of(new SimpleGrantedAuthority("report:write"))));
            return context;
        }
    }

    @WithMockUser(roles = "EDITOR")
    void roleFixture() {}

    @WithMockUser(authorities = "EDITOR")
    void literalFixture() {}

    @WithWorkspace("North")
    void workspaceFixture() {}

    public static void main(String[] args) throws Exception {
        var fixtures = new ContextEvidence();
        var manager = new TestContextManager(ContextEvidence.class);
        manager.prepareTestInstance(fixtures);

        inspect(manager, fixtures, "roleFixture", "ROLE_EDITOR",
                org.springframework.security.core.userdetails.User.class);
        inspect(manager, fixtures, "literalFixture", "EDITOR",
                org.springframework.security.core.userdetails.User.class);
        inspect(manager, fixtures, "workspaceFixture", "report:write", WorkspaceUser.class);
    }

    private static void inspect(TestContextManager manager, ContextEvidence fixtures,
                                String name, String authority, Class<?> principal) throws Exception {
        var method = ContextEvidence.class.getDeclaredMethod(name);
        manager.beforeTestMethod(fixtures, method);
        try {
            var authentication = SecurityContextHolder.getContext().getAuthentication();
            assertInstanceOf(principal, authentication.getPrincipal());
            assertEquals(List.of(authority),
                    authentication.getAuthorities().stream().map(item -> item.getAuthority()).toList());
            if (authentication.getPrincipal() instanceof WorkspaceUser workspace) {
                assertEquals("North", workspace.workspace());
            }
        } finally {
            manager.afterTestMethod(fixtures, method, null);
        }
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }
}
~~~

## Repair the suite's evidence gaps

~~~mission
repair-security-test-suite
~~~

~~~passage
study-test-realistic
~~~
### Use the least authority and the real principal contract

Start with the expected consumers and verified attributes. A broad administrator fixture can hide a missing permission or workspace check. A generic user can obscure conversion or omit tenant data. Keep principal attributes narrow, verify denied and anonymous cases, and inspect which chain ran. Verify real credential processing separately when that is the claim. Carry this fixture discipline into 8.4's endpoint tests. Continue to Assessment once the repaired suite's coverage and limits are explicit.
