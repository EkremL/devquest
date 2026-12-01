## Follow a command from input to validation

~~~mission
trace-normalized-command
~~~

~~~passage
study-bean-validation
~~~
### Validate command shape at the right boundary

This session builds on validation in 3.6 and the 401/403 boundaries in 2.6. Apply Jakarta Validation constraints such as @NotBlank and @Size to a command DTO. In ordinary Spring MVC argument validation, @Valid on a request body can produce MethodArgumentNotValidException. Method-level constraints can instead produce HandlerMethodValidationException, so design error mapping for the path actually used. The framework can validate immediately after binding, before controller code runs. If the domain requires validation of a normalized representation, construct and validate that approved command explicitly before persistence, while retaining raw ingress bounds.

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

Apply a stable, reviewed rule appropriate to the field. Here a display title is stripped and normalized to NFC, then checked as a UTF-16 string. The lab input uses ASCII spaces, so Java String.strip and JavaScript trim agree here. Compare and test intended Unicode whitespace semantics for production. Length in code units can differ from visible characters. Avoid silently trimming passwords or changing opaque tokens. A format check and normalization do not supply authorization or escaping.

## Project writable fields by purpose

~~~mission
project-allowed-write-fields
~~~

~~~passage
study-mass-assignment
~~~
### Keep caller-controlled and server-controlled state separate

Broad binding happens when application code maps all client properties into internal state without deciding which fields the route owns. Use a narrow input DTO, explicit field mapping, and a separate domain authorization check. Configure whether the parser rejects or ignores unknown fields, but test the effective mapping independently. A frontend hiding a field does not constrain what the server binds. A validated value may still be outside the caller’s permitted operation. [OWASP mass assignment guidance](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html).

## Compare public outcomes across internal causes

~~~mission
compare-public-error-contracts
~~~

~~~passage
study-safe-authentication
~~~
### Reject failed authentication without giving account detail

An API using HTTP authentication can issue 401 with the appropriate WWW-Authenticate challenge. Keep the public message for comparable authentication failures generic. Different mechanisms and form flows have their own entry-point behavior. In the Servlet security chain, configure the AuthenticationEntryPoint for unauthenticated access as appropriate, and the failure handler for the actual login mechanism. Inspect the actual wire response. [RFC 9110, 401](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.2).

~~~passage
study-safe-authorization
~~~
### Keep authorization denial precise and discreet

The workbench chooses 403 for an authenticated operation denial. Some APIs intentionally use 404 to avoid confirming a protected resource exists. Apply that contract consistently. In the security filter chain, AccessDeniedHandler commonly handles denied authenticated requests. MVC exception advice alone does not necessarily shape filter-chain responses. Preserve failure status, policy enforcement and safe detail together.

~~~passage
study-enumeration-resistance
~~~
### Align the whole public contract for comparable failures

Compare status, challenge, body shape, redirect behavior and response timing for plausible unknown and known identities. Use equivalent public failure handling and review conspicuous work differences. Keep throttling and recovery responses consistent where they might otherwise disclose identity. Internal event types can remain specific under access control. These checks reduce observable differences. A generic message by itself is insufficient. [OWASP authentication error guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).

~~~passage
study-error-schema
~~~
### Make the public error machine-readable

RFC 9457 defines Problem Details for HTTP APIs, with fields such as type, title, status, detail and instance and room for stable extensions. Spring MVC offers ProblemDetail and ResponseEntityExceptionHandler for MVC errors. Reuse a public contract in filter responses through explicit security handlers. Keep a stable problem type, safe detail and approved extensions. Use the actual HTTP status and include only discriminators the caller may know. [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html). [Spring MVC 7.0 error responses](https://docs.spring.io/spring-framework/reference/7.0/web/webmvc/mvc-ann-rest-exceptions.html).

## Connect public and private diagnostics

~~~mission
link-redacted-diagnostics
~~~

~~~passage
study-trace-exposure
~~~
### Keep implementation detail in access-controlled diagnostics

Public errors should avoid exception class names, stack traces, SQL, filesystem paths, internal hosts, raw inputs, and credentials. A client-facing field message can use a known field and stable code. Internally, redact sensitive data before recording diagnostic detail and restrict access, retention and exports. Configure both expected and unexpected error paths and verify the final API response.

~~~passage
study-correlation-id
~~~
### Use an opaque lookup handle

Generate IDs on the server or accept a normalized trusted trace context under an explicit boundary. If accepting a caller value, validate size and charset before use and keep it separate from authoritative correlation if necessary. Propagate the safe ID to relevant events and the public response. It is a diagnostic handle with no authorization role. A caller knowing the ID cannot read restricted logs.

## Prove failure leaves protected state unchanged

~~~mission
verify-secure-failure
~~~

~~~passage
study-secure-failure
~~~
### Require an authoritative allow before writing

A protected mutation should proceed only after validation and trusted authorization. If a policy dependency is unavailable, the fixture fails closed with a generic 503 and a private diagnostic. If a transactional dependency fails after writing begins, roll back partial mutations and keep cross-system side effects coordinated. Distinguish validation failure, denial and temporary service failure publicly only at an approved level of detail. Preserve the current state and test the negative cases directly. Do not report success on a failed check. Continue to Assessment when every branch meets the contract.
