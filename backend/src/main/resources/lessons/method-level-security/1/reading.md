## Activate the service guard

~~~mission
activate-method-guard
~~~

~~~passage
study-method-enable
~~~
### Enable method security

Add @EnableMethodSecurity to a Spring configuration class. The Spring Boot security starter does not enable method authorization by itself. Under standard proxy-based Spring AOP, invoke the managed bean through its proxy. A manually constructed instance or same-bean call does not pass through the proxy. Keep the secured operation behind a managed boundary and verify entry through the real bean in tests. [Spring Security method authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/method-security.html)

~~~passage
study-method-pre
~~~
### `@PreAuthorize`

The before-method interceptor evaluates its expression against the current Authentication and invocation context. If its decision denies access, the method body does not run. Put checks for operations that write or trigger downstream effects before the operation. The application still needs an explicit rule for each sensitive service entry point.

## Inspect the policy inputs

~~~mission
inspect-method-arguments
~~~

~~~passage
study-method-parameters
~~~
### Method parameters in policies

An expression can refer to a method argument. The verified caller and the selected argument play different roles. A report key supplied to readReport identifies which application record to check. A trusted policy service resolves that record and verifies access using Authentication rather than treating the argument as proof. Use an explicit parameter name annotation such as @P("reportKey"), supported compiler parameter metadata, or an indexed argument reference. Lock the binding down with managed-bean tests.

## Trace the before and after gates

~~~mission
trace-method-result
~~~

~~~passage
study-method-post
~~~
### `@PostAuthorize` overview

A post-authorization interceptor evaluates after the target method returns. It can prevent the result from reaching the caller. The method body and any effects it caused have already happened by that point. Use the feature for an appropriate read-only result check. Use a before-method check for an operation that would trigger a side effect.

~~~passage
study-method-return
~~~
### Return-value authorization overview

The expression context exposes returnObject. A predicate can inspect the value’s safe metadata, such as a visibility category. An expression must handle result contracts that admit null. PostAuthorize decides whether the entire result may be returned. Filtering elements of a collection is a distinct feature. A return check does not replace query constraints when protected data should never be fetched.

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

Place business authorization where the protected service operation begins. In the lab, the controller and an internal application caller both invoke the secured service proxy. The internal caller has its own explicitly supplied security context. A thread or job does not automatically inherit the HTTP caller’s identity. Integration tests should verify the real entry points and identity propagation choices.

~~~passage
study-method-controller
~~~
### Controller versus service authorization

Request authorization limits who can reach HTTP operations. Service authorization guards the protected action for each supported entry point, including calls outside HTTP. A controller can handle routing and input validation and still rely on the service to enforce business policy. Keep both boundaries observable when debugging. An HTTP denial and a method denial may look alike on the wire, while the service boundary can also reject a non-HTTP caller.

## Consolidate the service policy

~~~mission
release-method-policy
~~~

~~~passage
study-method-scattering
~~~
### Avoiding annotation scattering

Put a short expression on each supported secured entry point and delegate business conditions to one named policy method or well-scoped meta-annotation. Keep matching annotations and policy code close to the protected capability. Document which Spring-managed boundary calls the decision. Use a shared evaluation rule for HTTP and internal use, and verify eligible, ineligible, and absent input outcomes with Spring Security enabled.
