## Classify README evidence

~~~mission
classify-documentation-evidence
~~~

~~~passage
study-docs-readme
~~~
### Keep README claims tied to records

Start with purpose, supported entry points, context, prerequisites and a tested path. Link to verified API behavior and reproducible setup. Separate evidence, intended design and future changes. A README is maintained alongside the source and reviewed as behavior changes.

## Assemble architecture and flow diagrams

~~~mission
assemble-documentation-flow
~~~

~~~passage
study-docs-architecture
~~~
### Document the static architecture

Use stable role labels and named trust boundaries. Show Console, configured issuer, Reports and PostgreSQL, with the relationship each connector represents. The issuer is not automatically on every API call when resource verification is local.

~~~passage
study-docs-flow
~~~
### Document request execution separately

A sequence diagram shows what happens for one input and which components are reached. Trace verified evidence, authenticated subject, current ownership and storage. Include a denied alternative and show where execution stops. A static edge does not mean that a call always runs.

## Review the API contract

~~~mission
review-api-documentation
~~~

~~~passage
study-docs-api
~~~
### Document sanitized and tested HTTP examples

For this contract, an owner receives 200, a missing credential receives 401 with Bearer challenge, and a verified non-owner receives 403. Use an explicitly invalid placeholder and synthetic identifiers. A service can deliberately choose another denial contract in a different verified profile. The Java 25 fixture checks the declared status, challenge and protected effect with normalized inputs. It does not execute HTTP or Spring Security filters.

~~~java
class ApiDocumentationEvidence {
    record Result(int status, boolean bearerChallenge, boolean recordRead) {}

    static Result expected(boolean verified, boolean ownsRecord) {
        if (!verified) return new Result(401, true, false);
        if (!ownsRecord) return new Result(403, false, false);
        return new Result(200, false, true);
    }

    static void verify(Result actual, Result documented) {
        if (!actual.equals(documented)) throw new AssertionError(actual + " differs from " + documented);
    }

    public static void main(String[] args) {
        verify(expected(false, false), new Result(401, true, false));
        verify(expected(false, true), new Result(401, true, false));
        verify(expected(true, false), new Result(403, false, false));
        verify(expected(true, true), new Result(200, false, true));
    }
}
~~~

## Connect decisions, risks and tests

~~~mission
connect-security-decision-evidence
~~~

~~~passage
study-docs-decisions
~~~
### Record decisions and their consequences

State the chosen mechanism, context, alternatives, rationale, operational trade-offs, and verification required. Keep local authorization, token lifetime, renewal lifecycle and signing custody as separate decisions. A record that describes a control supplies intent, while tests and review demonstrate behavior.

~~~passage
study-docs-threats
~~~
### Summarize threats and residual risks

Identify protected assets, trust boundaries, threats and mitigating controls. For each important risk, link verification evidence or label the gap and assign next action. Avoid copying sensitive data into a summary. Do not imply a tested success path rules out all threats.

## Assemble a reproducible documentation package

~~~mission
compose-documentation-preview
~~~

~~~passage
study-docs-setup
~~~
### Make local setup reproducible

Name the pinned Java and Maven versions, PostgreSQL prerequisites and database role assumptions. List environment-variable names and fictional placeholders rather than secrets. Prepare the isolated database, check readiness, apply or verify migrations, then start the application according to its configuration. State platform assumptions and show the expected healthy result. [Spring Boot externalized configuration](https://docs.spring.io/spring-boot/4.1/reference/features/external-config.html)

~~~passage
study-docs-tests
~~~
### Document distinct verification commands

Describe unit tests and integration tests separately. Maven test runs the unit phase. Maven verify also reaches later lifecycle phases, but integration tests run only when bound and enabled in the chosen build. Document the exact integration profile, isolated data prerequisites and expected results. Keep skipped or infrastructure-blocked tests visible.

~~~passage
study-docs-limits
~~~
### Write limitations that readers can act on

An untested outage or cache behavior is an open verification item. State its scope, the assumptions required by current operation and the next verification step. Do not generalize a fixture result to live systems.

~~~passage
study-docs-future
~~~
### Hold future improvements to a separate list

Describe the future benefit, acceptance evidence and prerequisite. A staged provider-outage exercise can compare warm and cold consumers and report actual behavior. Keep it outside current claims until executed.
