## Classify the source of a security decision

~~~mission
classify-security-events
~~~

~~~passage
study-auth-success
~~~
### Record the authentication decision once at the intended boundary

Build on authentication providers, filter chains, and 7.7's safe public error contract. Authentication success establishes an identity for the recorded check. It does not mean a session was created, a downstream resource was authorized, or a later write committed. Define the operation you are auditing so framework events and application handlers do not unintentionally duplicate it. Spring Security can publish AuthenticationSuccessEvent through a configured AuthenticationEventPublisher. [Spring Security 7.1 authentication events](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/events.html).

~~~passage
study-auth-failure
~~~
### Keep failure taxonomy private and bounded

Select a stable internal reason family and a correlation handle. Use generic public responses for comparable identity failures. Never copy the exception message, authentication object, attempted password, or arbitrary details into the record. Spring's DefaultAuthenticationEventPublisher maps known exception classes to events. Its default mappings use exact classes, so verify custom exceptions and publisher configuration.

The offline Java example runs Spring Security 7.1.0's event publisher with synthetic authentication objects and no credentials. A local consumer projects each selected event onto an allowlisted pair of fields. It verifies exact failure mapping and projection behavior. No sign-in or network request occurs.

~~~java
import java.util.ArrayList;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DefaultAuthenticationEventPublisher;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.event.AuthenticationFailureBadCredentialsEvent;
import org.springframework.security.authentication.event.AuthenticationSuccessEvent;

class AuditEventProjection {
    record Entry(String eventType, String requestId) {}

    public static void main(String[] args) {
        var entries = new ArrayList<Entry>();
        String requestId = "rq-fixture";
        ApplicationEventPublisher sink = event -> {
            if (event instanceof AuthenticationSuccessEvent) {
                entries.add(new Entry("AUTHENTICATION_SUCCEEDED", requestId));
            } else if (event instanceof AuthenticationFailureBadCredentialsEvent) {
                entries.add(new Entry("AUTHENTICATION_FAILED", requestId));
            }
        };
        var publisher = new DefaultAuthenticationEventPublisher(sink);
        publisher.publishAuthenticationSuccess(
                UsernamePasswordAuthenticationToken.authenticated("fixture", null, List.of()));
        var request = UsernamePasswordAuthenticationToken.unauthenticated("fixture", null);
        publisher.publishAuthenticationFailure(new BadCredentialsException("fixture"), request);
        publisher.publishAuthenticationFailure(new LocalFailure(), request);
        require(entries.equals(List.of(
                new Entry("AUTHENTICATION_SUCCEEDED", requestId),
                new Entry("AUTHENTICATION_FAILED", requestId))));
    }

    static final class LocalFailure extends BadCredentialsException {
        LocalFailure() {
            super("fixture subclass");
        }
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Audit projection failed");
        }
    }
}
~~~

~~~passage
study-access-denial
~~~
### Capture authorization evidence at the decision point

Record a denial with the stable action, minimally scoped resource reference, reason family and outcome. Authentication failure and authorization denial describe different decisions. A configured AuthorizationEventPublisher can emit Spring Security AuthorizationDeniedEvent on instrumented paths. Granted-event publication is a separate choice. Verify which filter or method boundaries publish and avoid counting a single decision twice. [Spring Security 7.1 authorization events](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/events.html).

## Trace evidence across a transaction

~~~mission
trace-committed-audit-events
~~~

~~~passage
study-refresh-outcome
~~~
### Record transitions without carrying tokens

Useful issuer events include successful rotation, denial by stable reason family, observed verified reuse, and revocation. Use a non-secret grant or family reference only when justified. Record verified state transitions and distinguish attempts from committed outcomes. For a successful state change, a transaction can write the mutation and an outbox record together. A downstream relay may deliver more than once. Use the stable event ID for deduplication. If rollback occurs, there is no committed success from that transaction.

~~~passage
study-admin-outcome
~~~
### Preserve who changed policy or revoked access

Record the trusted administrator, operation, scoped target, reason, outcome and time. If the application supports acting on behalf of another operator or account, retain the actor and the affected subject separately under the access policy. Use distinct event types for denied attempts, failures, and committed outcomes. Protect both audit correctness and business transaction integrity.

## Build a deliberately small event

~~~mission
project-minimal-event-fields
~~~

~~~passage
study-password-exclusion
~~~
### Keep passwords out of all event streams

Exclude submitted and stored password material from logs, traces, structured arguments, snapshots and diagnostic exports. Do not serialize request bodies or framework authentication objects for diagnosis. Use a stable reason code and field name when appropriate. A debug flag never authorizes collecting a password.

~~~passage
study-token-exclusion
~~~
### Use operational references instead of complete credentials

Do not log access or refresh tokens, Authorization values, session cookies, or equivalent credentials. A token can be replayable and may contain claims. When correlation is needed, use the server-owned grant or correlation reference with appropriate scope. Verify defaults at the gateway, application and downstream collector.

~~~passage
study-privacy-minimum
~~~
### Collect enough evidence for a stated purpose

Use scoped pseudonymous references where practical and treat linkable fields as potentially personal. Purpose and access determine whether a field is necessary. Prefer allowlisted structured projection, safe serialization, bounded values and redaction. Record trusted server time and controlled reason families. A collector should reject unapproved fields or records that fail its contract. [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

## Protect records through their lifecycle

~~~mission
evaluate-audit-retention
~~~

~~~passage
study-record-integrity
~~~
### Protect the writer, store, and reader boundaries

Use authenticated transport and restricted writer permissions, ideally with append-oriented storage and separate reader and retention roles. Monitor gaps, clock drift and storage health. Tamper-evident controls such as signed batches can help detect modification only if verification trust and expected checkpoints are protected. Agree how to detect missing records and how to respond to an unavailable sink. Audit data is sensitive even when it contains no credentials.

~~~passage
study-retention-policy
~~~
### Expire records under an explicit policy

Choose retention according to purpose, applicable requirements and operational needs. The workbench uses an illustrative 30-day boundary and an approved hold. Apply authorized expiry to eligible data across active stores, exports and backups according to their separate lifecycle. Scope access during investigations and review when to release a hold. Integrity controls do not imply retaining personal information forever.

## Use the correct evidence in an incident

~~~mission
correlate-audit-incident
~~~

~~~passage
study-audit-correlation
~~~
### Propagate a safe correlation handle

Use an opaque server-generated identifier or a validated trusted trace context appropriate to the boundary. Connect related events without storing raw payloads. Treat external identifiers as untrusted until they pass policy, and remember that an identifier is no permission credential. A request can produce multiple independently meaningful event IDs.

~~~passage
study-audit-vs-debug
~~~
### Give audit and debug streams distinct contracts

Audit must explain material decisions, committed changes and responsibility. It needs stable semantics, controlled retention and restricted access. Debug telemetry explains runtime behavior, can be sampled or short-lived, and still requires redaction. Neither stream should automatically serialize authentication secrets. In the investigation, verify a committed revoke outcome through the audit ledger and locate a rendering symptom through the debug stream. Continue to Assessment after both matches.
