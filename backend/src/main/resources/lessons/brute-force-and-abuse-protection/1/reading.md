## Compare admission scopes

~~~mission
compare-login-budgets
~~~

~~~passage
study-login-budget
~~~
### Account for work before costly authentication

Build on the Spring Security authentication provider and filter-chain lessons. Place an explicit admission decision before expensive authentication work and apply separate rules to credential failures. A budget has a dimension, window, capacity and recovery policy. Here the counters describe prior requests in one fixed window. At the cap, the modeled next request waits. Other window algorithms handle boundary bursts differently. Spring Security's DaoAuthenticationProvider checks credentials and account state using its configured services. It does not define or distribute a login budget for your application. [Spring Security 7.1 authentication provider](https://docs.spring.io/spring-security/reference/7.1/servlet/authentication/passwords/dao-authentication-provider.html).

~~~passage
study-source-budgets
~~~
### Treat a source address as coarse attribution

A source budget can limit broad traffic and help preserve capacity, but proxies, carrier NAT, and office networks aggregate people behind one address. Establish trusted source metadata at the edge as in 7.4. Normalize identifiers carefully and keep privacy, retention, and recovery proportional. A source reaching its cap does not establish malicious intent.

~~~passage
study-account-budgets
~~~
### Bound attempts toward the same logical account

An account dimension notices a concentrated failure pattern spread across sources. Apply the same public policy to plausible unknown identifiers, bound counter cardinality and lifetime, and avoid exposing which account triggered a response. Internal counters can pair this with a network, client, or route dimension. Keep enforcement atomic across replicas.

## Trace the lockout and recovery clock

~~~mission
trace-lockout-and-backoff
~~~

~~~passage
study-lockout-policy
~~~
### Protect accounts without creating indefinite denial

An account hold means a normally eligible identity cannot proceed under the policy. Spring Security can use account status supplied by UserDetails, including accountNonLocked. The application owns the decision, lifetime, and shared state of a hold. A permanent automatic lock based only on unauthenticated failures makes recovery difficult and can harm legitimate users.

~~~passage
study-timed-recovery
~~~
### Recover at an explicit deadline

This fixture uses a strictly active hold while now < allowedAt. At equality the hold clears. Choose a clock strategy for distributed enforcement and apply recovery, successful sign-in and administrative unlock under the same account policy. Requests already denied by the hold do not extend it in this example.

~~~passage
study-bounded-delay
~~~
### Cap progressive delays

Exponential backoff can slow repeated failures while preserving a recovery path. The lab applies no hold at two failures, gives four seconds at three, and eight at four, with an eight-second cap. These are instructional values, not production guidance. Apply a checked bound before multiplying in production, return a scheduling decision without blocking a Servlet thread for the wait, and monitor legitimate impact. [NIST SP 800-63B-4 rate limiting](https://pages.nist.gov/800-63-4/sp800-63b.html#rate-limiting).

## Choose an available step-up path

~~~mission
review-challenge-accessibility
~~~

~~~passage
study-challenge-tradeoffs
~~~
### Use optional friction proportionate to evidence

A CAPTCHA may increase friction for automated traffic, but its effectiveness varies and it can exclude users, add external dependencies and raise privacy concerns. Keep layered limits in place. Define an accessible alternative and a safe, observable recovery path. Measure completion and denial rates rather than treating challenge completion as proof of identity. An approved step-up is one signal before subsequent checks.

## Triage aggregate login signals

~~~mission
triage-login-telemetry
~~~

~~~passage
study-distributed-signals
~~~
### Use multi-dimensional evidence

Distributed abuse appears across multiple network sources, so interpret source counts alongside failed attempts per account, breadth across accounts and aggregate service pressure. A broad signal alone cannot attribute ownership of wrongdoing. Correlate time windows and normalized event types and account for shared networks before acting.

~~~passage
study-stuffing-defense
~~~
### Protect against reuse of leaked credentials

Credential stuffing is a class of abuse that relies on previously exposed credentials being reused across services, distinct from guessing an unknown password. Defenses include phishing-resistant authentication where suitable, controls on known compromised passwords, throttling, and detecting suspicious successes as well as failures. The inbox uses already aggregated summaries and sends no authentication traffic.

~~~passage
study-login-telemetry
~~~
### Collect events that support a safe decision

Record coarse, access-controlled counts for successes, failures, throttles, and step-ups, with time windows and scoped identifiers. Never record attempted passwords, bearer credentials or challenge secrets. Compare expected bursts and source diversity, monitor the reliability of the metrics and escalate suspicious successes for incident response. Treat missing telemetry as unknown. [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).

## Join shared enforcement with the public HTTP response

~~~mission
verify-abuse-response
~~~

~~~passage
study-retry-response
~~~
### Return an actionable, generic rate-limit response

HTTP 429 communicates rate limiting. A Retry-After value can tell the caller when to retry if the server can calculate a reliable bound. Its value can be delay seconds or an HTTP date. RFC 6585 prohibits storing a 429 response in a cache. Avoid exposing which internal dimension, user, or account state caused the decision, and distinguish a limiter-store outage from actual budget exhaustion. Define an outage policy such as a controlled service failure or a reviewed bounded fallback rather than treating loss of state as a successful authorization.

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
