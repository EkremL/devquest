## Separate the startup boundaries

~~~mission
prove-isolated-integration-readiness
~~~

~~~passage
study-tc-postgres
~~~
### Start the database that belongs to the test

A PostgreSQL container needs a supported runtime and a reviewed image. A running container is an early observation. Verify its reachable endpoint before using the schema or repository.

## Resolve the correct connection at runtime

~~~mission
bind-integration-properties
~~~

~~~passage
study-tc-properties
~~~
### Publish connection information after the dependency is ready

Use properties supplied by the actual fixture, such as dynamically mapped host and port. Spring DynamicPropertySource registers suppliers before the relevant context consumes the values.

The exact Java 25 example needs Spring Test 7.0.8, Testcontainers 2.0.5 core and PostgreSQL module with their runtime dependencies, Flyway 12.4.0 core and PostgreSQL support, PostgreSQL JDBC, and JUnit 6.0.3. Run IntegrationEvidence without arguments to execute real Spring property binding with inert fixture metadata and no network calls. Use --container in a sandbox with a working compatible engine and the PostgreSQL 18.7 image to also verify disposable schema and constraint behavior.

~~~java
import static org.junit.jupiter.api.Assertions.*;

import java.nio.file.Files;
import java.sql.DriverManager;
import java.sql.SQLException;
import org.flywaydb.core.Flyway;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestContextManager;
import org.testcontainers.postgresql.PostgreSQLContainer;

@ContextConfiguration(classes = IntegrationEvidence.LocalConfig.class)
class IntegrationEvidence {
    @Configuration
    static class LocalConfig {}

    record Database(String url, String username, String password) {}
    private static Database fixture;

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", fixture::url);
        registry.add("spring.datasource.username", fixture::username);
        registry.add("spring.datasource.password", fixture::password);
    }

    public static void main(String[] args) throws Exception {
        if (args.length == 0) {
            fixture = new Database("jdbc:postgresql://test-host:54281/fixture",
                    "fixture", "unused-fixture");
            verifyBinding();
        } else if (args.length == 1 && args[0].equals("--container")) {
            try (var database = new PostgreSQLContainer("postgres:18.7")
                    .withDatabaseName("fixture")) {
                database.start();
                fixture = new Database(database.getJdbcUrl(), database.getUsername(), database.getPassword());
                verifyBinding();
                verifyDatabase();
            }
        } else {
            throw new IllegalArgumentException("Expected no argument or --container");
        }
    }

    private static void verifyBinding() {
        var manager = new TestContextManager(IntegrationEvidence.class);
        var context = manager.getTestContext().getApplicationContext();
        try {
            Environment environment = context.getEnvironment();
            assertEquals(fixture.url(), environment.getRequiredProperty("spring.datasource.url"));
            assertEquals(fixture.username(), environment.getRequiredProperty("spring.datasource.username"));
            assertTrue(fixture.password().equals(environment.getRequiredProperty("spring.datasource.password")));
        } finally {
            manager.getTestContext().markApplicationContextDirty(null);
        }
    }

    private static void verifyDatabase() throws Exception {
        var folder = Files.createTempDirectory("devquest-fixture-migrations");
        var migration = folder.resolve("V1__fixture_account.sql");
        try {
            Files.writeString(migration, """
                    CREATE TABLE fixture_account (
                        account_name text NOT NULL UNIQUE
                    );
                    """);
            var flyway = Flyway.configure().dataSource(fixture.url(), fixture.username(), fixture.password())
                    .locations("filesystem:" + folder.toAbsolutePath()).load();
            assertEquals(1, flyway.migrate().migrationsExecuted);
            try (var connection = DriverManager.getConnection(fixture.url(), fixture.username(), fixture.password());
                 var insert = connection.prepareStatement("INSERT INTO fixture_account VALUES (?)")) {
                insert.setString(1, "account-fixture");
                assertEquals(1, insert.executeUpdate());
                assertEquals("23505", assertThrows(SQLException.class, insert::executeUpdate).getSQLState());
                try (var count = connection.prepareStatement("SELECT count(*) FROM fixture_account");
                     var rows = count.executeQuery()) {
                    assertTrue(rows.next());
                    assertEquals(1, rows.getInt(1));
                }
            }
        } finally {
            Files.deleteIfExists(migration);
            Files.deleteIfExists(folder);
        }
    }
}
~~~

[Spring dynamic property sources](https://docs.spring.io/spring-framework/reference/7.0/testing/testcontext-framework/ctx-management/dynamic-property-sources.html). [Spring Boot Testcontainers integration](https://docs.spring.io/spring-boot/4.1/reference/testing/testcontainers.html).

## Verify schema and durable outcomes

~~~mission
inspect-postgres-constraints
~~~

~~~passage
study-tc-migration
~~~
### Apply the same schema path your tests rely on

After connecting to the intended fixture, verify the expected schema and successful migrations. A ready listener alone says nothing about the database revision.

~~~passage
study-tc-repository
~~~
### Use the real database for database-owned guarantees

Exercise the real repository and database when query mapping, constraints and transaction matter. Check the stored result and expected refusal using ordinary data.

## Tie the authentication journey to data

~~~mission
pair-integration-request-and-data
~~~

~~~passage
study-tc-registration
~~~
### Assert exactly one durable account

Pair successful registration with the persisted encoded account and a meaningful duplicate rejection. Keep identity and stored data synthetic and isolated.

~~~passage
study-tc-login
~~~
### Verify independently observable login effects

Verify the real configured verifier and stored account behavior where they are in scope. Compare a valid and refused proof with no unintended credential effect.

~~~passage
study-tc-protected
~~~
### Exercise the intended chain and resource policy

Exercise the intended filter and resource policy. Assert a successful application operation and unchanged stored state in refused cases.

~~~passage
study-tc-refresh
~~~
### Inspect committed lineage

Verify the committed predecessor/successor transition and refusal state. Separate service outcome, transaction result and optional delivery evidence.

## Design test isolation and CI evidence

~~~mission
repair-isolation-and-ci
~~~

~~~passage
study-tc-isolation
~~~
### Align cleanup with the transaction boundary

Each test suite needs controlled initial state and reliable cleanup. Avoid reusing a personal database or test state across independently configured contexts.

~~~passage
study-tc-ci
~~~
### Make infrastructure failures explicit

Check compatible runtime, reviewed image availability, bounded readiness and clear diagnostics in CI. A native local database run supplies database evidence separately from container and CI evidence.
