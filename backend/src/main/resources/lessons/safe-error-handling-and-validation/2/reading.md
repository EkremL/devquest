## Follow a command from input to validation

~~~mission
move-normalized-write-command
~~~

~~~passage
study-bean-validation
~~~
### Validate command shape at the right boundary

Bean Validation checks the bound object according to its constraints and invocation path. Apply it to the representation the code will use, and enforce authorization separately.

The offline Java example uses the repo's actual Jakarta Validator provider and Spring Framework ProblemDetail. It checks allowed text, whitespace-only text, and the exact length boundary. The fixture checks the safe shape of a created problem object. It does not serve HTTP or test JSON serialization.

~~~java
import java.net.URI;
import java.text.Normalizer;
import jakarta.validation.Validation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

class ValidatedReport {
    static final class TextEdit {
        @NotBlank
        @Size(max = 24)
        private final String title;

        TextEdit(String rawTitle) {
            this.title = rawTitle == null ? null
                    : Normalizer.normalize(rawTitle.strip(), Normalizer.Form.NFC);
        }
    }

    public static void main(String[] args) {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            require(validator.validate(new TextEdit("  Release notes  ")).isEmpty());
            require(!validator.validate(new TextEdit("   ")).isEmpty());
            require(!validator.validate(new TextEdit(null)).isEmpty());
            require(validator.validate(new TextEdit("x".repeat(24))).isEmpty());
            require(!validator.validate(new TextEdit("x".repeat(25))).isEmpty());
            require(new TextEdit("e\u0301").title.equals("\u00e9"));
        }

        var problem = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        problem.setType(URI.create("https://errors.example.test/invalid-report"));
        problem.setDetail("Check the report title.");
        problem.setProperty("requestId", "req-fixture");
        require(problem.getStatus() == 400);
        require("Check the report title.".equals(problem.getDetail()));
        require(problem.getProperties().keySet().equals(java.util.Set.of("requestId")));
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Validation or error contract failed");
        }
    }
}
~~~

[Spring MVC 7.0 validation](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-controller/ann-validation.html).

~~~passage
study-normalize-input
~~~
### Normalize by field policy

Canonicalize only according to documented domain rules. A title consisting of spaces can become empty. Validate the normalized value that reaches the write.

## Project writable fields by purpose

~~~mission
project-allowed-write-fields
~~~

~~~passage
study-mass-assignment
~~~
### Keep caller-controlled and server-controlled state separate

Bind a narrow command and project only its writable fields. Fields like owner, role or tenant come from the trusted principal and domain rules, never a general entity update.

## Compare public outcomes across internal causes

~~~mission
fold-public-and-private-errors
~~~

~~~passage
study-safe-authentication
~~~
### Reject failed authentication without giving account detail

Use public failure responses that do not expose private identity lookup or credential details. Keep useful operational distinctions inside scoped diagnostic records.

~~~passage
study-safe-authorization
~~~
### Keep authorization denial precise and discreet

Apply the configured 403 or deliberately uniform resource response. Decide from trusted policy and keep internal reason, public contract and mutation evidence distinct.

~~~passage
study-enumeration-resistance
~~~
### Align the whole public contract for comparable failures

Check public status, body, headers and other observable behavior across equivalent outcomes. A common message alone does not guarantee all cases look alike.

~~~passage
study-error-schema
~~~
### Make the public error machine-readable

Use stable status, machine-readable public keys and minimal user guidance. Correlate through an opaque reference while preserving response semantics.

## Connect public and private diagnostics

~~~mission
link-redacted-diagnostics
~~~

~~~passage
study-trace-exposure
~~~
### Keep implementation detail in access-controlled diagnostics

Stack traces and internal exception details belong in restricted operational context, with secrets and personal data excluded. Keep them out of client responses.

~~~passage
study-correlation-id
~~~
### Use an opaque lookup handle

Issue or validate an opaque correlation identifier. Join the public record to scoped internal evidence without including authentication data in the identifier.

## Prove failure leaves protected state unchanged

~~~mission
verify-secure-failure
~~~

~~~passage
study-secure-failure
~~~
### Require an authoritative allow before writing

When the system cannot establish a required condition, refuse the mutation and preserve the earlier state. A dependency error should not be presented as successful verification.
