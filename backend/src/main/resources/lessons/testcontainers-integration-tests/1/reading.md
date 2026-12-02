## Separate the startup boundaries

~~~mission
trace-integration-startup
~~~

~~~passage
study-tc-postgres
~~~
### Start the database that belongs to the test

Build on 8.1 test scopes, earlier PostgreSQL storage and the authentication lifecycle. Testcontainers uses a compatible Docker API runtime. Use a reviewed PostgreSQL image and its mapped endpoint. A reachable engine does not establish PostgreSQL readiness, and a usable JDBC connection does not establish a migrated Spring context. Keep startup checks bounded. DevQuest's native PostgreSQL setup is independent. The workbench is a model.

## Resolve the correct connection at runtime

~~~mission
bind-integration-properties
~~~

~~~passage
study-tc-properties
~~~
### Publish connection information after the dependency is ready

Spring Test uses static @DynamicPropertySource methods with DynamicPropertyRegistry suppliers. Obtain the host, port and credentials from the running fixture. Avoid a hardcoded local port and never let tests default to personal storage. Spring Boot 4.1's testcontainers module can instead derive JdbcConnectionDetails from @ServiceConnection on a supported PostgreSQL container. Boot does not replace the container runtime. Choose one configuration approach deliberately and check any separate Flyway data source.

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

Use known migrations against a fresh fixture. Check Flyway reached the expected version before calling repositories that depend on it. A startup test proves schema application for the fixture. It does not establish that a business mutation is correct. Never run cleanup or migrations against the personal database.

~~~passage
study-tc-repository
~~~
### Use the real database for database-owned guarantees

Assert committed rows, expected unique violations and rollback after the intended boundary. An in-memory fake can test the call contract. It does not provide PostgreSQL SQLSTATEs, locking or uniqueness evidence. The optional Java container mode uses real JDBC rather than a JPA repository. Extend it with the actual repository where mapping and queries are part of the claim.

## Tie the authentication journey to data

~~~mission
trace-integration-auth-journey
~~~

~~~passage
study-tc-registration
~~~
### Assert exactly one durable account

Pair status and response with stored outcome. Use a distinct fixture name, verify the protected password encoder output without logging it, and check that a duplicate does not add a row.

~~~passage
study-tc-login
~~~
### Verify independently observable login effects

Exercise real authentication and expected issuance with synthetic fixtures. An incorrect proof should not issue a grant. Inspect persisted grant state separately from the response. If the verifier is a mock, account policy may be covered while credential verification is outside the test.

~~~passage
study-tc-protected
~~~
### Exercise the intended chain and resource policy

Test a permitted request, anonymous handling and authenticated denial as the chain requires. Include no forbidden writes. A MockMvc route test can run the chain in process. A random-port test additionally uses the real server connection. List replaced dependencies.

~~~passage
study-tc-refresh
~~~
### Inspect committed lineage

Verify one durable successor, a retired predecessor, and unchanged state on a rejected request. To test simultaneous operations, control interleaving and measure the committed result using the real transaction and constraint boundaries rather than connection-count assumptions.

## Design test isolation and CI evidence

~~~mission
repair-isolation-and-ci
~~~

~~~passage
study-tc-isolation
~~~
### Align cleanup with the transaction boundary

A container shared by a class can leak changes between test methods. Use deterministic fixtures with rollback where the test owns the transaction, or explicit scoped reset when the app commits elsewhere. A request issued to a real server typically runs on a different transaction. Close the container after its intended scope.

~~~passage
study-tc-ci
~~~
### Make infrastructure failures explicit

A CI job needs a reachable supported runtime, image access or an approved cache, bounded waits and adequate resources. Fail required verification when infrastructure is unavailable rather than reporting a skipped suite as passed. Keep runtime details environment-specific and avoid connecting to a developer database. Continue to Assessment after the integration review.
