## Inspect the incoming request

~~~mission
feed-registration-stencil
~~~

~~~passage
study-registration-request
~~~
### Registration request DTO

This strict fixture accepts email and password. An authority, account-state flag or audit field belongs to the server. Avoid binding public input directly to the persistence entity.

~~~passage
study-registration-response
~~~
### Registration response DTO

Publish a small receipt, such as {"status":"request-received"}. It deliberately carries no account, roles or credential material.

~~~passage
study-class-dtos
~~~
### Lombok-based class DTOs

Use explicit Lombok getters and setters where binding requires them. @Data generates toString and may expose a password unless excluded. Binding and Bean Validation remain separate steps.

~~~passage
study-bean-validation
~~~
### Bean Validation

MVC validates @Valid @RequestBody before the controller for an individually validated command. Combine @NotBlank and @Email for a mandatory address. Shape alone gives no proof of ownership or deliverability. Return safe field codes. [Spring MVC validation](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-controller/ann-validation.html)

## Resolve a duplicate at commit

~~~mission
schedule-registration-commit
~~~

~~~passage
study-email-normalization
~~~
### Email normalization

Both writers reach the same key. This application uses a case-insensitive ASCII address policy and Locale.ROOT before canonical lookup and storage. The DTO requires trimmed input. Avoid provider-specific dot or plus-tag assumptions.

~~~passage
study-duplicate-users
~~~
### Duplicate-user checks

Two prechecks can legitimately see an empty key. The named UNIQUE constraint decides the conflicting write. Translate only that constraint outside the rolled-back call. Other failures retain their own meaning. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

## Prepare a trusted account write

~~~mission
prepare-registration-write
~~~

~~~passage
study-registration-hashing
~~~
### Password hashing

Encode a policy-accepted candidate and persist the verifier only. Exclude both raw and encoded forms from diagnostics and public results. Login later calls matches.

~~~passage
study-default-role
~~~
### Default role assignment

Resolve MEMBER from trusted service configuration. A missing required role rolls back the write. A persisted membership gives no proof of an authenticated request.

~~~passage
study-registration-transaction
~~~
### Transaction boundary

Place account and membership writes inside the same transaction. Bounded encoding may occur earlier. A storage exception can emerge on flush or commit. Map it after rollback. [Spring transaction rollback](https://docs.spring.io/spring-framework/reference/7.0/data-access/transaction/declarative/rolling-back.html)

## Trace the registration layers

~~~mission
trace-registration-layers
~~~

~~~passage
study-registration-controller
~~~
### Controller responsibility

Accept the validated command and adapt the outcome to HTTP. This fixture’s queue receipt means the handoff succeeded.

~~~passage
study-registration-service
~~~
### Service responsibility

Canonical identity, encoder, default role and transaction ownership belong here. A well-shaped envelope can still fail policy or lose a storage race.

~~~passage
study-registration-repository
~~~
### Repository responsibility

Insert and look up the canonical key. The database enforces invariants across all writers. The repository leaves HTTP status selection to the boundary above it.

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
compare-intake-projections
~~~

~~~passage
study-registration-errors
~~~
### Safe registration errors

Compare a revealing synchronous-shaped receipt with the identical 202 intake responses of this deferred fixture. A 400 for malformed input or 503 for a failed handoff may still be appropriate. Review observable timing, headers and side effects independently of message wording.
