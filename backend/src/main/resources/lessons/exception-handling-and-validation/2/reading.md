## Repair the public problem response

~~~mission
route-account-incident-docket
~~~

~~~passage
study-error-validation
~~~
### Validation error response

A request that cannot be parsed or violates a supported field constraint can produce a documented 400 response. Put the rejected command beside the Basic challenge and identify where each failure happened. Give clients a stable problem type and allowlisted field codes. Omit submitted values, especially passwords. Spring MVC may raise argument-validation or method-validation exceptions depending on the signature. [Spring MVC validation](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-controller/ann-validation.html)

~~~passage
study-error-duplicate
~~~
### Duplicate-user response

Translate the named canonical-identity constraint after rollback. This lesson's 409 example is for an authorized internal account-management API where disclosure is permitted. The public registration intake from 3.3 keeps its neutral 202 receipt for eligible requests. Do not translate every integrity failure as a duplicate.

## Unify credential rejections

~~~mission
compare-api-credential-errors
~~~

~~~passage
study-error-invalid
~~~
### Invalid-credential response

The protected Basic API fixture associates credential failure with a generic 401 and its configured WWW-Authenticate challenge. Body formatting cannot replace the mechanism's required headers. A JWT endpoint would select its own matching challenge. [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-401-unauthorized)

~~~passage
study-error-locked
~~~
### Locked-account response

Record lock-related diagnostics only within trusted operations. Under this public policy a locked account receives the same challenge and safe body as other credential failures. The fixture does not promise equal timings.

~~~passage
study-error-disabled
~~~
### Disabled-account response

Treat disabled status as a separate internal reason. Test that disabled, locked, absent and wrong-evidence cases do not expose per-account information through the selected public result. Use separately authorized account-management channels for support details.

## Follow the exception boundary

~~~mission
route-api-error-owner
~~~

~~~passage
study-error-advice
~~~
### Global exception handling

Use @RestControllerAdvice and @ExceptionHandler, or extend ResponseEntityExceptionHandler for MVC errors. A ProblemDetail can carry standardized fields and domain-specific extension fields, with stable types and controlled messages. Failures before DispatcherServlet need their own responder. [Spring MVC error responses](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-ann-rest-exceptions.html)

~~~passage
study-error-security-boundary
~~~
### Security exception boundaries

An authentication filter may invoke its own failure handler or entry point. ExceptionTranslationFilter handles qualifying security exceptions from the downstream chain. It can invoke an AuthenticationEntryPoint for authentication, including access denial when authentication is required, or an AccessDeniedHandler for a denied authenticated caller. MVC advice is not a universal handler for the security chain. [Spring Security architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

## Trace the request without replaying its data

~~~mission
trace-api-error-id
~~~

~~~passage
study-error-correlation
~~~
### Correlation identifiers

Generate an opaque identifier at an early trusted entry point, or accept one from a trusted gateway after validation and normalization. Put the same identifier in the approved response and internal event. Do not accept arbitrary header bytes into logs. In the support desk the ticket ID comes from the system. Attach a restricted event only after you have matched that exact identifier. Clear thread-local diagnostic context in a finally block and propagate it explicitly across asynchronous handoffs.

## Verify the public error envelope

~~~mission
reconcile-correlated-support-ticket
~~~

~~~passage
study-error-no-stack
~~~
### Avoiding stack traces in API responses

Public RFC 9457 responses describe the API problem. Keep stack traces, raw rejected values, SQL text, framework error messages and client secrets out of them. Keep detailed internal diagnostics appropriately scoped. If the security chain and MVC share serializers, preserve their respective status and header semantics. The ticket experiment checks that the challenge survives a safe body projection and that the correct internal cause remains available only to support. [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)

### Run an allowlisted ProblemDetail mapper

The diagnostic exception is kept separate from the HTTP problem. This sample demonstrates the mapper in isolation. MVC advice and security handlers are wired separately by the application.

~~~java
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

class ErrorProjectionExample {
    static ProblemDetail malformedRequest(UUID requestId) {
        var result = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        result.setType(URI.create("https://api.example.test/problems/invalid-request"));
        result.setTitle("Invalid request");
        result.setDetail("Review the supplied fields.");
        result.setProperty("requestId", requestId.toString());
        result.setProperty("fieldCodes", List.of("invalid-email"));
        return result;
    }

    public static void main(String[] args) {
        var id = UUID.fromString("118d99f9-9937-4fe5-bf10-b8f7afcb67bc");
        var problem = malformedRequest(id);
        if (problem.getStatus() != 400
                || !id.toString().equals(problem.getProperties().get("requestId"))
                || !problem.getProperties().keySet().equals(
                    java.util.Set.of("requestId", "fieldCodes"))
                || !"Review the supplied fields.".equals(problem.getDetail())) {
            throw new AssertionError("Public problem contract changed");
        }
    }
}
~~~
