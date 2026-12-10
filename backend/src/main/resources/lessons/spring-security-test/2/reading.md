## Inspect the test-installed SecurityContext

~~~mission
inspect-installed-test-context
~~~

~~~passage
study-test-support
~~~
### Connect the test support to the intended layer

Spring Security Test supplies context listeners and MockMvc request fixture support. Apply the security configurer when the actual filter chain is part of the claim.

~~~passage
study-test-mock-user
~~~
### Inspect the principal and token supplied by @WithMockUser

WithMockUser installs a synthetic UsernamePasswordAuthenticationToken with a Spring Security User principal. It does not authenticate submitted credentials or load the application account.

## Trace role and authority strings

~~~mission
resolve-security-test-authorities
~~~

~~~passage
study-test-authorities
~~~
### Know which side adds the prefix

Use exact granted authority names. Roles in common fixtures add ROLE_ by convention. Authority values differ from role labels unless mapping explicitly connects them.

## Separate anonymous, denied and CSRF outcomes

~~~mission
trace-test-request-security
~~~

~~~passage
study-test-authenticated
~~~
### Supply a principal at the request boundary

Exercise a request with the expected authenticated state and verify the indicated behavior. A fixture is useful evidence for authorization, not for a real authentication path it never reaches.

~~~passage
study-test-anonymous
~~~
### Select a deliberate anonymous fixture

Check a deliberately unestablished or anonymous request under the actual applicable chain. Verify the configured entry point rather than inferring its cause from status alone.

~~~passage
study-test-csrf
~~~
### Hold identity constant while changing request proof

MockMvc provides csrf() for tests of the configured filter. Vary valid and missing proof with a constant principal and request. The fixture itself does not establish identity or permission.

## Fit the principal to the consumer

~~~mission
diagnose-test-principal-type
~~~

~~~passage
study-test-factory
~~~
### Install a domain principal through a context factory

WithSecurityContext can supply a custom factory using an application-shaped principal and exact authorities. Keep that object faithful to the contract the tested component actually reads.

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
verify-realistic-test-context-scope
~~~

~~~passage
study-test-realistic
~~~
### Use the least authority and the real principal contract

Fixture behavior should match production type, trusted workspace and exact authority where relevant. Add separate authentication or integration evidence for boundaries the fixture intentionally skips.
