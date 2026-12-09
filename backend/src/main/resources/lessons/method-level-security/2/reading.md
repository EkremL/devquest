## Activate the service guard

~~~mission
step-method-invocation-cutaway
~~~

~~~passage
study-method-enable
~~~
### Enable method security

Enable method security with @EnableMethodSecurity and verify that the call reaches the configured Spring proxy. Step the same fixture with the method advisors disabled. [Spring Security method security](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/method-security.html)

~~~passage
study-method-pre
~~~
### `@PreAuthorize`

A denied @PreAuthorize check prevents the proxied target body from running. Test invocation count or unchanged data after a refusal.

## Inspect the policy inputs

~~~mission
inspect-method-arguments
~~~

~~~passage
study-method-parameters
~~~
### Method parameters in policies

An expression can reference discoverable method parameters. Treat resource IDs as lookup inputs and derive trusted ownership or membership from storage and the established actor.

## Trace the before and after gates

~~~mission
trace-method-result
~~~

~~~passage
study-method-post
~~~
### `@PostAuthorize` overview

@PostAuthorize runs after the target returns. A denial can withhold the result even though the target already ran. Transaction and advisor configuration determine separate rollback behavior.

~~~passage
study-method-return
~~~
### Return-value authorization overview

Use returnObject when the returned value supplies evidence relevant to disclosure. Collection filtering addresses a separate problem and cannot cause a database query to be scoped.

### Run the security interceptors offline

The program starts a small Spring context, retrieves the managed service bean, and establishes fictional authenticated callers. A counter records whether each method reached its body. The pre-denial preserves the write counter. The post-denial suppresses the internal result after the read body ran. The demo has no HTTP service or database.

~~~java
import java.util.List;

import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.parameters.P;

class MethodPolicyExample {
    @Configuration(proxyBeanMethods = false)
    @EnableMethodSecurity
    static class LabConfig {
        @Bean VisitCounter counter() { return new VisitCounter(); }
        @Bean ReportService service(VisitCounter counter) {
            return new ReportService(counter);
        }
    }

    static class VisitCounter { int reads; int writes; }
    public record Report(String visibility) {
        public boolean isPublic() { return "PUBLIC".equals(visibility); }
    }

    public static class ReportService {
        private final VisitCounter counter;
        ReportService(VisitCounter counter) { this.counter = counter; }

        @PreAuthorize("hasAuthority('report:publish') and #reportKey == 'weekly'")
        public void publish(@P("reportKey") String reportKey) { counter.writes++; }

        @PostAuthorize("returnObject != null and returnObject.isPublic()")
        public Report read(boolean publicReport) {
            counter.reads++;
            return new Report(publicReport ? "PUBLIC" : "INTERNAL");
        }
    }

    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext(LabConfig.class)) {
            var service = context.getBean(ReportService.class);
            var counter = context.getBean(VisitCounter.class);
            authenticate("report:read");
            expectDenied(() -> service.publish("weekly"));
            if (counter.writes != 0) throw new AssertionError("Denied write ran");

            authenticate("report:publish");
            expectDenied(() -> service.publish("other"));
            service.publish("weekly");
            if (counter.writes != 1) throw new AssertionError("Unexpected writes");

            authenticate("report:read");
            expectDenied(() -> service.read(false));
            if (!service.read(true).isPublic() || counter.reads != 2) {
                throw new AssertionError("Unexpected read-body behavior");
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    static void authenticate(String authority) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
            "demo-subject", null, List.of(new SimpleGrantedAuthority(authority))));
        SecurityContextHolder.setContext(context);
    }

    static void expectDenied(Runnable invocation) {
        try {
            invocation.run();
        } catch (AccessDeniedException expected) {
            return;
        }
        throw new AssertionError("Expected method denial");
    }
}
~~~

## Compare two callers of the service

~~~mission
compare-method-entrypoints
~~~

~~~passage
study-method-service
~~~
### Service-layer enforcement

Put the protected operation behind a Spring-managed service interface or boundary used by all callers. Under Spring proxy advice, a local self-invocation does not enter another proxy invocation. [Spring AOP proxying](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)

~~~passage
study-method-controller
~~~
### Controller versus service authorization

Controller and route rules can enforce entry scope. A worker calling the same domain operation needs the shared service guard even though no HTTP controller runs.

## Consolidate the service policy

~~~mission
rewire-method-proxy
~~~

~~~passage
study-method-scattering
~~~
### Avoiding annotation scattering

Use a small policy method to express recurring business rules. Apply it at the protected operation. Compare the two caller paths with the same positive and negative controls.
