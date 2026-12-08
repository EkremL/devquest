## Repair the public problem response

~~~mission
rewire-problem-responder
~~~

~~~passage
study-error-validation
~~~
### Validation error response

Malformed input or constraint violations can produce a 400 with a stable problem type and allowlisted field codes. Omit rejected values. Spring MVC raises argument- or method-validation exceptions depending on the signature. [Spring MVC validation](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-controller/ann-validation.html)

~~~passage
study-error-duplicate
~~~
### Duplicate-user response

Translate the named canonical-key violation after rollback. This 409 belongs to an authorized internal account API. Public enrollment from 3.3 uses the deferred neutral receipt.

## Unify credential rejections

~~~mission
compare-api-credential-errors
~~~

~~~passage
study-error-invalid
~~~
### Invalid-credential response

A protected Basic request receives a generic 401 and the configured WWW-Authenticate challenge. A JSON body alone cannot supply authentication instructions. [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-401-unauthorized)

~~~passage
study-error-locked
~~~
### Locked-account response

Lock details stay in trusted operations. Here the same public failure contract applies to unavailable accounts and incorrect credentials. Test timing separately.

~~~passage
study-error-disabled
~~~
### Disabled-account response

Keep disabled distinct internally while preserving the credential-failure response. Verify status, headers and body together. An authorized support channel can inspect the account state.

## Follow the exception boundary

~~~mission
route-api-error-owner
~~~

~~~passage
study-error-advice
~~~
### Global exception handling

Place MVC exception mapping in @RestControllerAdvice or ResponseEntityExceptionHandler. ProblemDetail supports standard and controlled extension fields. Trace an invalid Basic request and see why it never reaches that advice. [Spring MVC error responses](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-ann-rest-exceptions.html)

~~~passage
study-error-security-boundary
~~~
### Security exception boundaries

An authentication filter can invoke its own failure handler or entry point. For qualifying downstream failures, ExceptionTranslationFilter selects an entry point when authentication is required or a denied handler for the authenticated access denial. [Spring Security architecture](https://docs.spring.io/spring-security/reference/7.1/servlet/architecture.html)

## Trace the request without replaying its data

~~~mission
trace-api-error-id
~~~

~~~passage
study-error-correlation
~~~
### Correlation identifiers

Generate an opaque ID at a trusted entry point or validate one from an authorized gateway. Use the exact value in response and event to connect them. Clear diagnostic thread-local context in finally and propagate it explicitly across asynchronous work.

## Verify the public error envelope

~~~mission
assemble-correlated-response
~~~

~~~passage
study-error-no-stack
~~~
### Avoiding stack traces in API responses

Keep a public RFC 9457 problem on contract. Drop stack, submitted values, SQL and internal exception messages. Move through the outgoing envelope and keep the Basic header and trusted ID while withholding the internal diagnosis. [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)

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
