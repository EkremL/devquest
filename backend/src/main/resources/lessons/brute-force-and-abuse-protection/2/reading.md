## Compare admission scopes

~~~mission
diagnose-independent-admission-budgets
~~~

~~~passage
study-login-budget
~~~
### Account for work before costly authentication

Reject or delay work before expensive verification under a bounded admission policy. Track multiple constraints and monitor whether ordinary sign-in can still reach authentication.

~~~passage
study-source-budgets
~~~
### Treat a source address as coarse attribution

Source budgets help protect shared resources. Shared networks can carry many legitimate users. Derive client addressing only through a trusted network boundary.

~~~passage
study-account-budgets
~~~
### Bound attempts toward the same logical account

Account budgets track pressure on a principal, independent of source. Use uniform public behavior and protect a user’s recovery path against externally induced lockout.

## Trace the lockout and recovery clock

~~~mission
trace-lockout-and-backoff
~~~

~~~passage
study-lockout-policy
~~~
### Protect accounts without creating indefinite denial

A temporary hold can limit repeated verification. An indefinite or externally extendable lockout can instead deny legitimate service. State the release and recovery conditions.

~~~passage
study-timed-recovery
~~~
### Recover at an explicit deadline

A bounded hold has an explicit end. The learning window refuses before the deadline and resumes ordinary authentication at it. It does not bypass verification.

~~~passage
study-bounded-delay
~~~
### Cap progressive delays

A graduated delay may slow repeated requests. Bound growth, avoid consuming scarce server threads and verify that recovery remains possible.

## Choose an available step-up path

~~~mission
review-challenge-accessibility
~~~

~~~passage
study-challenge-tradeoffs
~~~
### Use optional friction proportionate to evidence

Treat an extra challenge as one possible control. Measure accessibility, privacy and availability and retain a supported verification path if the challenge is unavailable.

## Triage aggregate login signals

~~~mission
triage-login-telemetry
~~~

~~~passage
study-distributed-signals
~~~
### Use multi-dimensional evidence

Read aggregate account, source and service pressure together. A single source metric cannot establish who is responsible or how widely activity is distributed.

~~~passage
study-stuffing-defense
~~~
### Protect against reuse of leaked credentials

Repeated reuse of compromised credentials requires layered defense. Combine bounded admission with appropriate stronger authentication, exposure response and monitoring.

~~~passage
study-login-telemetry
~~~
### Collect events that support a safe decision

Aggregate relevant outcomes with limited identifiers and preserve reasons for operator review. Do not log credentials or use public error differences to disclose accounts.

## Join shared enforcement with the public HTTP response

~~~mission
prove-bounded-admission-recovery
~~~

~~~passage
study-retry-response
~~~
### Return an actionable, generic rate-limit response

429 can express a modeled admission refusal, with Retry-After when useful. Make client advice match the actual window and verify recovery without resetting unrelated accounting.

The offline Java example models one shared, fixed-capacity counter within a process. With one slot left, two threads make decisions from the same component. The atomic update admits exactly one. A distributed system needs an authoritative shared operation that covers the read and reservation or a store-enforced invariant. This model does not make network requests, check passwords or enforce window rollover.

~~~java
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

class AdmissionBudget {
    static boolean reserve(AtomicInteger used, int cap) {
        int observed = used.get();
        while (observed < cap) {
            if (used.compareAndSet(observed, observed + 1)) {
                return true;
            }
            observed = used.get();
        }
        return false;
    }

    public static void main(String[] args) throws InterruptedException {
        var used = new AtomicInteger();
        require(reserve(used, 2));
        var ready = new CountDownLatch(2);
        var start = new CountDownLatch(1);
        var admitted = new AtomicInteger();
        Runnable contender = () -> {
            ready.countDown();
            try {
                start.await();
                if (reserve(used, 2)) {
                    admitted.incrementAndGet();
                }
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
            }
        };
        var first = Thread.startVirtualThread(contender);
        var second = Thread.startVirtualThread(contender);
        ready.await();
        start.countDown();
        first.join();
        second.join();
        require(admitted.get() == 1 && used.get() == 2);
        require(!reserve(used, 2) && used.get() == 2);
        require(!reserve(new AtomicInteger(), 0));
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Admission invariant failed");
        }
    }
}
~~~

[HTTP 429, RFC 6585 section 4](https://www.rfc-editor.org/rfc/rfc6585.html#section-4). Continue to the independent Assessment once the deployment contract passes.
