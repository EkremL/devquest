## Classify the source of a security decision

~~~mission
project-minimal-audit-evidence
~~~

~~~passage
study-auth-success
~~~
### Record the authentication decision once at the intended boundary

Record a success only when the authentication decision succeeds. Keep the purpose, time and scoped reference. Avoid storing credentials or more identity data than the event requires.

~~~passage
study-auth-failure
~~~
### Keep failure taxonomy private and bounded

Record meaningful refusal classes for authorized operations. Keep public errors consistent where appropriate. Never include secrets or raw authentication fields.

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

Capture the trusted policy decision and relevant context while respecting privacy and resource disclosure boundaries.

## Trace evidence across a transaction

~~~mission
inspect-committed-audit-delivery
~~~

~~~passage
study-refresh-outcome
~~~
### Record transitions without carrying tokens

Separate renewal outcomes, refusal, committed rotation and delivery failure. Correlate through stable internal references that do not expose credentials.

~~~passage
study-admin-outcome
~~~
### Preserve who changed policy or revoked access

Tie successful administrative events to the confirmed persistent change. A committed outbox intent and subsequent delivery are separate durable observations.

## Build a deliberately small event

~~~mission
project-minimal-event-fields
~~~

~~~passage
study-password-exclusion
~~~
### Keep passwords out of all event streams

Passwords and password-equivalent values do not belong in audit or debug output. Exclude them when projecting the event rather than relying on redaction after publication.

~~~passage
study-token-exclusion
~~~
### Use operational references instead of complete credentials

Exclude complete tokens and other raw bearer credentials. Use opaque purpose-limited event references instead.

~~~passage
study-privacy-minimum
~~~
### Collect enough evidence for a stated purpose

Start with the questions authorized reviewers must answer. Prefer decision, bounded policy provenance and an opaque correlation identifier. Apply tighter controls to any necessary personal data.

## Protect records through their lifecycle

~~~mission
evaluate-audit-retention
~~~

~~~passage
study-record-integrity
~~~
### Protect the writer, store, and reader boundaries

Protect append, read and administrative privileges separately. Verify integrity signals against trustworthy provenance and rehearse the expected behavior when delivery fails.

~~~passage
study-retention-policy
~~~
### Expire records under an explicit policy

Define necessary retention and access by purpose and applicable obligations. Remove or restrict expired data through the approved process, including relevant copies.

## Use the correct evidence in an incident

~~~mission
correlate-audit-incident
~~~

~~~passage
study-audit-correlation
~~~
### Propagate a safe correlation handle

Join approved event streams with an opaque correlation reference and verify reader scope for every source. Correlation does not grant new access.

~~~passage
study-audit-vs-debug
~~~
### Give audit and debug streams distinct contracts

Audit records explain durable security-relevant decisions. Debug output helps diagnose technical behavior and has different access and retention needs. Verify which stream can support a particular decision.
