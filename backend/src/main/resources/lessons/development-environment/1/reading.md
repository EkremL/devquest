## Align the toolchain

~~~mission
align-learning-java-toolchain
~~~

~~~passage
study-environment-java
~~~
### Inspect the active Java process

Report Ledger uses Java 25 with a Java 25.0.3 fixture. On PowerShell, `Get-Command java`, `java -version` and `javac -version` resolve and report the terminal tools. A Java installation on disk is distinct from the executable selected by the shell, IDE or build launcher. `javac --release 25` selects the language, class-file and documented platform API level for compilation. [Java 25 compiler reference](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)

~~~passage
study-environment-boot
~~~
### Confirm the Spring Boot release

Inspect the parent or imported dependency management in the Maven POM. The fixture uses Spring Boot 4.1.0 and its managed Spring Security 7.1.0 line. Treat the version in the descriptor and the resolved dependency tree as separate evidence. An IDE plugin version has no bearing on which runtime dependencies Maven resolves. [Spring Boot build systems](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

~~~passage
study-environment-maven
~~~
### Check Maven and the Java runtime it launches

In the project directory, `mvn -version` confirms Maven and its Java runtime. Here the verified fixture uses Maven 3.9.16. If the project ships a Maven Wrapper, use `.\mvnw.cmd -version` on Windows or `./mvnw -version` on Unix-like systems. If Maven uses an older JDK, inspect its launcher and settings. An explicit compiler toolchain can select a different compiler, so validate compilation as well.

~~~java
record EnvironmentEvidence(int requiredFeature, int mavenFeature, int ideFeature) {
    boolean aligned() {
        return mavenFeature == requiredFeature && ideFeature == requiredFeature;
    }

    public static void main(String[] args) {
        int active = Runtime.version().feature();
        if (active != 25 || !new EnvironmentEvidence(25, active, 25).aligned()
                || new EnvironmentEvidence(25, 21, 25).aligned()) {
            throw new AssertionError("Expected the Java 25 fixture and the mismatched JVM rejection");
        }
    }
}
~~~

Compile with `javac EnvironmentEvidence.java` and run `java EnvironmentEvidence`. It inspects its own JVM and supplied IDE/Maven evidence. Check those external tools directly for their actual versions.

~~~passage
study-environment-idea
~~~
### Align the project SDK and Maven runner

In IntelliJ IDEA, select the installed JDK in Project Structure and inspect module SDK settings if they differ. Confirm the Maven runner and importer also use the intended Java installation. Reimport the Maven project after changing the POM. Compare an IDE result with the terminal build before concluding that an error is project-wide.

## Resolve managed capabilities

~~~mission
resolve-learning-project-dependencies
~~~

~~~passage
study-environment-validation
~~~
### Add Bean Validation for input constraints

Use `org.springframework.boot:spring-boot-starter-validation`. Jakarta Validation constraints describe validity, for example a nonblank request name. Boundary integration such as MVC's `@Valid` requests validation where appropriate. Constraints do not select who may perform an operation. Add both an accepted input and a rejected input to the fixture tests.

~~~passage
study-environment-security
~~~
### Add Spring Security with managed versions

Use `org.springframework.boot:spring-boot-starter-security` in the learning project. Boot supplies security integration, and the project defines intended access by configuring and verifying its boundary. Dependency management selects compatible versions. Test the application policy independently of downloading the starter. [Spring Security authorization rules](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

~~~passage
study-environment-jpa
~~~
### Add Spring Data JPA and the runtime driver

Use `org.springframework.boot:spring-boot-starter-data-jpa` for JPA and repository support. Include the PostgreSQL JDBC driver at runtime where appropriate. The dependency describes capabilities; JDBC URL, role and schema are still explicit environment concerns. A resolving POM and a configured database are independent prerequisites.

## Compare database connection profiles

~~~mission
trace-setup-postgres-connections
~~~

~~~passage
study-environment-postgresql
~~~
### Establish PostgreSQL readiness

A server listens at a specific address and port. A database and user role are selected when the client connects. The fixture uses PostgreSQL 18.7, host `127.0.0.1` and a fictional database `report_ledger`. Use `pg_isready -h 127.0.0.1 -p 55432 -t 3` for a bounded readiness probe when those are your fixture coordinates. A server accepting connections can still reject the selected database or authentication. With a dedicated practice database and secure credential setup, use an authenticated query such as `SELECT current_database(), current_user;` to verify the exact target. [PostgreSQL readiness](https://www.postgresql.org/docs/18/app-pg-isready.html)

~~~passage
study-environment-datagrip
~~~
### Configure DataGrip as a separate client

Set the PostgreSQL driver, host, port, database and role in a DataGrip data source and run Test Connection. Compare the settings with the application's JDBC URL and active profile. A DataGrip session cannot supply Spring Boot with configuration. If network acceptance works and authentication fails, confirm the role and database independently without putting password values in logs.

## Diagnose the failing build layer

~~~mission
diagnose-learning-environment
~~~

~~~passage
study-environment-lombok
~~~
### Verify Lombok processing in both build paths

Declare `org.projectlombok:lombok` and explicitly register it as an annotation processor in the Maven compiler configuration on JDK 25. IntelliJ's build must also use the processor configuration when it performs compilation. A missing getter after processing is disabled is a compile-time build issue. Compare Maven and IDE outcomes to locate the faulty build path before changing source code.

~~~passage
study-environment-tests
~~~
### Add testing dependencies with test scope

Use the general Spring Boot test starter under test scope for JUnit and core Spring tests. Boot 4 also supplies focused test starters for feature-specific facilities, such as its Web MVC test starter, when the exercise needs them. A test dependency may be visible to tests while excluded from the application runtime. Use the first suite to verify a small explicit behavior instead of inferring readiness from compilation alone. [Spring Boot test utilities](https://docs.spring.io/spring-boot/4.1/reference/testing/test-utilities.html)

## Evaluate core and container readiness

~~~mission
evaluate-core-environment-readiness
~~~

~~~passage
study-environment-testcontainers
~~~
### Reserve Testcontainers for integration-specific evidence

The native PostgreSQL build and SQL checks in this setup can use an isolated server database. A later integration suite can provision a disposable PostgreSQL instance through Testcontainers if a compatible container runtime is available. Record missing runtime evidence as deferred and leave it out of core readiness. A container-capable runner, startup probe and explicit integration test selection are separate evidence requirements.
