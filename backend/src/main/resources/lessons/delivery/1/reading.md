## Rebuild the launch environment

~~~mission
reconstruct-delivery-environment
~~~

~~~passage
study-deliver-compose
~~~
### Launch PostgreSQL with Compose

Start by tracing the service network, connection check and application gate in the model above. The example defines only PostgreSQL. An application container on the same Compose network would use `jdbc:postgresql://db:5432/reports_fixture`. Inside that application container, `localhost` points to the application container itself. A host-run app needs a separately configured host port or another host-reachable endpoint. This fixture publishes no ports.

~~~text
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_DB: reports_fixture
      POSTGRES_USER: reports_fixture
      POSTGRES_PASSWORD: ${REPORTS_DB_PASSWORD:?provide a local value}
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U reports_fixture -d reports_fixture"]
      interval: 5s
      timeout: 3s
      retries: 5
    volumes:
      - reports_data:/var/lib/postgresql
volumes:
  reports_data: {}
~~~

The named volume uses the PostgreSQL 18 image's parent data-directory mount. It provides storage across ordinary container replacement. Plan backups independently of the volume. A healthy `pg_isready` result means the server accepts connections, so test the application's actual connection, schema and readiness separately. If Compose also manages the application, a dependency marked `service_healthy` can delay its initial start until the database probe passes. [PostgreSQL 18 readiness reference](https://www.postgresql.org/docs/18/app-pg-isready.html)

~~~passage
study-deliver-env
~~~
### Provide environment examples without credentials

Track a file such as `.env.example` with the required names and safe placeholders. Set real values in ignored local configuration or a controlled CI secret store. For this fictional example, copy the variable name to your private environment and supply a local value. Keep expanded configuration and credential-bearing logs out of evidence attachments.

~~~text
REPORTS_DB_PASSWORD=
~~~

For a Spring Boot application, map the supplied value to its configured datasource password. Review property-source precedence when an otherwise valid value appears to be ignored. [Spring Boot 4.1 external configuration](https://docs.spring.io/spring-boot/4.1/reference/features/external-config.html)

## Compare clean and upgrade paths

~~~mission
compare-migration-paths
~~~

~~~passage
study-deliver-migrate
~~~
### Validate both migration paths

Flyway records applied versions and checksums. A change to an applied versioned migration can pass on a blank database while failing validation against an upgraded database. Keep the applied file and append a migration with an unused greater version for the planned forward change. Verify both a clean install and an upgrade from an earlier schema with representative rows. On the upgrade path, check row preservation, constraints and the resulting schema. A migration validation result does not measure outage duration or prove restorability. Exercise backup and recovery independently before a risky release.

## Inspect required pipeline evidence

~~~mission
inspect-required-ci-stages
~~~

~~~passage
study-deliver-ci
~~~
### Make CI report each required stage

Bind the unit suite to Maven Surefire and the configured integration suite to Maven Failsafe. The fictional pipeline provisions an isolated PostgreSQL database, runs the project’s documented integration profile through `verify`, and uploads suite reports for the candidate revision. If required integration has prerequisites, give it an explicit stage and make the release gate fail on missing evidence. Set runner inputs deliberately and keep credentials in the runner's private secret configuration.

~~~passage
study-deliver-tests
~~~
### Run all required tests and record what ran

A successful `mvn test` run gives unit-phase evidence. Even `mvn verify` proves only the suites the project actually configured and enabled. Review named reports and case counts for unit, PostgreSQL integration and security checks. Record the exact revision, environment and scope. If a mandatory suite is skipped or blocked, the release gate stays closed until that evidence exists. Keep coverage of external identity-provider failover separate from application tests running against controlled fixtures.

## Classify release contents

~~~mission
classify-release-contents
~~~

~~~passage
study-deliver-secrets
~~~
### Review secret exposure before handing off

Inspect proposed tracked content and use the repository's approved secret checks. Ignore local credential files and keep dumps in controlled storage. If a real credential was already tracked, restrict exposure, revoke or rotate it, and follow the organization’s incident process. Deleting a file or adding an ignore entry does not invalidate a credential or remove existing copies. Pass around sanitized evidence only.

~~~passage
study-deliver-generated
~~~
### Check generated files and artifacts

Review the tracked file list and candidate diff, including files already tracked before a new ignore rule. Commit source, versioned migrations and placeholder configuration. Keep disposable build output out of source history. Publish approved artifacts through the delivery channel with retention and access controls. A local database dump can contain data and belongs in controlled backup storage, even when a developer can regenerate it.

## Resolve the release handoff

~~~mission
resolve-delivery-candidate
~~~

~~~passage
study-deliver-tag
~~~
### Associate a release tag with its verified revision

Use the full candidate object ID and revision-bound test evidence before a release decision. An annotated tag can record release metadata. A tag identifies a Git object and does not run tests or prove deployment. If evidence refers to a different commit, rerun the required checks for the candidate. The mission evaluates fictional release records only.

~~~java
record DeliveryCandidate(String revision, String testedRevision, boolean cleanInstall,
                         boolean upgraded, boolean requiredSuites, boolean contentsReviewed) {
    boolean eligible() {
        return revision.equals(testedRevision) && cleanInstall && upgraded
                && requiredSuites && contentsReviewed;
    }

    public static void main(String[] args) {
        expect(new DeliveryCandidate("fixture-c", "fixture-c", true, true, true, true), true);
        expect(new DeliveryCandidate("fixture-b", "fixture-a", true, true, true, true), false);
        expect(new DeliveryCandidate("fixture-c", "fixture-c", true, false, true, true), false);
        expect(new DeliveryCandidate("fixture-c", "fixture-c", true, true, false, true), false);
        expect(new DeliveryCandidate("fixture-c", "fixture-c", true, true, true, false), false);
    }

    static void expect(DeliveryCandidate candidate, boolean wanted) {
        if (candidate.eligible() != wanted) {
            throw new AssertionError(candidate);
        }
    }
}
~~~

This Java example models a release policy with already collected evidence. It does not run migration, Git, scanning or production operations.

~~~passage
study-deliver-technical
~~~
### Prepare a technical explanation

Start with the request path and trust boundaries. In the Reports fixture, the issuer grants credentials, Reports validates the presented evidence, and an application service enforces current ownership before data is read. Explain how verified failures are translated to HTTP responses and which component owns each decision. Connect each test result to the behavior it can actually demonstrate.

~~~passage
study-deliver-interview
~~~
### Explain the design under interview follow-up

Describe one design decision, the trade-off and an observation that supports it. For example, local token validation reduces runtime issuer dependencies for ordinary requests. Key delivery, token lifetime and provider failover still need separate evidence. If asked whether the system handles a provider outage, state which tests actually ran, explain the current assumption, and identify the next experiment that would reduce uncertainty.
