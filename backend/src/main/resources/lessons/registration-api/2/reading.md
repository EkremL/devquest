## Inspect the incoming request

~~~mission
inspect-enrollment-envelope
~~~

~~~passage
study-registration-request
~~~
### Registration request DTO

The intake starts with an unexpected role. Check the original envelope and the version without that property. Even valid client data enters as a request to enroll. Bind only the client-owned fields. The fixture accepts email and password; its strict JSON binding rejects extra properties. Never bind account entities to public registration input. Clients do not choose enabled state, roles or audit fields.

~~~passage
study-registration-response
~~~
### Registration response DTO

Return an explicit public receipt such as {"status":"request-received"}. It has no account row, role collection or password material. This fixture uses a uniform response for eligible requests that enter a deferred enrollment flow.

~~~passage
study-class-dtos
~~~
### Lombok-based class DTOs

A Lombok class can use @Getter and @Setter where binding needs them. Avoid @Data on a password-bearing request because its generated toString includes fields unless excluded. Jackson binding and Jakarta Validation are separate steps. The example uses an explicit response getter.

~~~passage
study-bean-validation
~~~
### Bean Validation

Spring MVC validates @Valid @RequestBody before entering the controller for an individually validated command object. Combine @NotBlank with @Email for a mandatory email. A valid shape proves neither deliverability nor ownership. Handle malformed JSON and failed validation without echoing rejected values. [Spring MVC validation](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-controller/ann-validation.html)

## Resolve a duplicate at commit

~~~mission
race-registration-key
~~~

~~~passage
study-email-normalization
~~~
### Email normalization

This service accepts a restricted ASCII email profile and treats the full email address as case-insensitive. Strip surrounding whitespace and lowercase with Locale.ROOT before lookup and storage. Decide normalization order explicitly; this endpoint requires DTOs to arrive without surrounding whitespace, while the race lab compares lower-level key policies. Do not remove plus tags or dots based on a provider assumption.

~~~passage
study-duplicate-users
~~~
### Duplicate-user checks

A pre-check may save hashing work, but both transactions can see no row before either commits. A named UNIQUE constraint on the canonical key decides the race. Interleave both prechecks, then compare staged work, the first commit and the failed competing operation. The journal models both writes at its commit step. Translate only that constraint into the handled duplicate outcome after the transaction rolls back. Foreign-key failures or repository outages are different errors. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

## Prepare a trusted account write

~~~mission
prepare-registration-write
~~~

~~~passage
study-registration-hashing
~~~
### Password hashing

Call PasswordEncoder.encode on a policy-accepted password before it reaches persistence. Store only the encoded verifier. Keep credentials out of toString, error responses and diagnostic events. Registration creates a stored verifier; login later performs comparison.

~~~passage
study-default-role
~~~
### Default role assignment

Resolve the configured MEMBER role from trusted server data. Fail and roll back when the required role is missing. Do not take an authority list from the request. A newly stored role does not create an authenticated principal.

~~~passage
study-registration-transaction
~~~
### Transaction boundary

Write the account and default membership inside one service-owned transaction. Hashing may run before that transaction if bounded separately; the write boundary still covers both rows. A repository save can surface a constraint failure at flush or commit. Map the failure outside the transactional call so rollback can finish. [Spring transaction rollback](https://docs.spring.io/spring-framework/reference/7.0/data-access/transaction/declarative/rolling-back.html)

## Trace the registration layers

~~~mission
trace-registration-layers
~~~

~~~passage
study-registration-controller
~~~
### Controller responsibility

The controller adapts a validated HTTP request to an application command and maps the outcome to an HTTP receipt. The sample hands off to a queue for deferred processing; a receipt confirms acceptance, not account completion.

~~~passage
study-registration-service
~~~
### Service responsibility

The service decides the canonical identity, chooses the encoder and default role, and owns the transactional account and membership operation. A validated request may still fail policy or encounter a concurrent duplicate.

~~~passage
study-registration-repository
~~~
### Repository responsibility

The repository expresses storage operations such as insert and lookup by canonical key. Database constraints protect stored invariants across writers. Keep HTTP outcome selection outside the repository.

### Runnable MVC boundary fixture

The queue is a handoff interface. Run the sample directly to check response shape and delegation. The framework applies request-body validation when MVC dispatches the endpoint; a direct Java call does not invoke MVC.

~~~java
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

class RegistrationBoundaryExample {
    @Getter @Setter
    public static class Request {
        @NotBlank @Email private String email;
        @NotBlank private String password;
    }

    @Getter
    public static class Receipt {
        private final String status = "request-received";
    }

    interface EnrollmentQueue {
        void accept(Request command);
    }

    @RestController
    static class RegistrationController {
        private final EnrollmentQueue queue;

        RegistrationController(EnrollmentQueue queue) {
            this.queue = queue;
        }

        @PostMapping("/registrations")
        public ResponseEntity<Receipt> submit(@Valid @RequestBody Request request) {
            queue.accept(request);
            return ResponseEntity.accepted().body(new Receipt());
        }
    }

    public static void main(String[] args) {
        var input = new Request();
        input.setEmail("iris@example.test");
        input.setPassword("fictional-fixture-only");
        var controller = new RegistrationController(command -> {
            if (command != input) throw new AssertionError("Expected exact handoff");
        });
        var response = controller.submit(input);
        if (response.getStatusCode().value() != 202
                || !"request-received".equals(response.getBody().getStatus())
                || input.toString().contains(input.getPassword())) {
            throw new AssertionError("Unexpected boundary behavior");
        }
    }
}
~~~

## Review the public receipt

~~~mission
review-enrollment-commit-ledger
~~~

~~~passage
study-registration-errors
~~~
### Safe registration errors

This fixture defers enrollment and returns the same 202 receipt for an eligible new or already registered address. Invalid input may return a generic 400 with approved field codes. An unavailable handoff returns a generic 503 without persistence internals. Never promise account creation from a receipt. In the journal one operation commits the account and membership, while the fault probe rolls both back. The public receipt belongs to intake. The post-commit row counts belong to the worker’s diagnostic evidence. A uniform message alone does not remove differences in timing, status, headers or follow-up side effects.
