## One server, two clients

~~~mission
compare-client-paths
~~~

~~~passage
study-environment-datagrip
~~~
### Read the name on the observation

DataGrip returned a row. That establishes something quite specific: its PostgreSQL driver reached a listener, opened the selected database and ran SQL as the reported user. Open the data source's General settings to inspect its host, port, database and user. Retain the successful observation as a control while investigating the service. Changing a saved DataGrip connection changes only that client.

~~~passage
study-environment-postgresql
~~~
### Follow the service to its first failure

The local application profile resolves a JDBC URL such as `jdbc:postgresql://127.0.0.1:55432/ledger`. Inspect the effective profile and any overriding environment settings before editing the file. A refusal at the socket occurs before PostgreSQL can assess a login. A server error naming an unavailable database establishes that the listener answered. An authenticated query can still succeed against the wrong database.

For an isolated practice database, `pg_isready -h 127.0.0.1 -p 55432 -t 3` checks listener readiness. Obtain the stronger observation through the application's configured data source with `SELECT current_database(), current_user`. Compare both returned values with the application contract. Keep credentials out of diagnostic output. The browser workspaces in this lesson evaluate fixed fictional profiles locally. They never connect to PostgreSQL or inspect your computer. [PostgreSQL 18 readiness semantics](https://www.postgresql.org/docs/18/app-pg-isready.html)

## Who chose the compiler?

~~~mission
trace-compiler-binding
~~~

~~~passage
study-environment-java
~~~
### Name the process that produced the version

A JDK installation is available to a process only through the binding that process actually uses. In a Windows terminal, resolve `java` and `javac` with `Get-Command`, then run each with `-version`. The reference project uses Java 25.0.3. Compiling with `--release 25` selects Java 25 language, class-file and supported platform API targets. It cannot give an older compiler knowledge of a future platform. [Java 25 compiler options](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)

~~~passage
study-environment-maven
~~~
### Read the launcher's own receipt

Run `mvn -version` from the same execution context as the failing build. Look for both Maven 3.9.16 and the Java home and version it reports. In the fixture Maven uses its own JDK's compiler. If a real build configures Maven Toolchains or a forked compiler, inspect that selection too. A successful terminal compile and a failed IDE-launched Maven build can both be accurate.

~~~passage
study-environment-idea
~~~
### Separate an IDE build from an IDE-launched Maven build

IntelliJ IDEA can inherit a project SDK, override it for an individual module, and launch Maven with a separately selected runner JRE. Check which action produced the error. For the IDE compiler, inspect Project Structure and the module SDK. For a Maven goal, inspect the Maven runner and its version output. Reimport after changing the descriptor, then repeat the original failing action on the same source revision.

## Repair the dependency graph

~~~mission
repair-managed-graph
~~~

~~~passage
study-environment-boot
~~~
### Find the owner of a resolved version

The project inherits Spring Boot 4.1.0. Its dependency management supplies a compatible set of versions for artifacts the project declares. A property override can move one component away from that set. Compare the effective POM with `mvn dependency:tree`: the first explains the model Maven built, the second shows dependencies actually selected. A difference from the managed baseline calls for compatibility evidence. It does not by itself establish a runtime failure. [Spring Boot 4.1 dependency management](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

~~~passage
study-environment-validation
~~~
### A managed version does not add the validator

Declare `org.springframework.boot:spring-boot-starter-validation` to bring in Jakarta Validation support. A constraint such as `@NotBlank` describes valid data. In an MVC request, `@Valid` on the appropriate bound argument requests validation. Prove the boundary using an accepted value and a rejected one. A successful compile establishes that the constraint type resolved.

~~~passage
study-environment-security
~~~
### Resolving Security and enforcing a rule are different observations

The learning project declares `org.springframework.boot:spring-boot-starter-security` and takes its versions from Boot's managed set. Inspect an unexpected direct override before adding another one. Once the graph is aligned, a request against a configured route can test its actual access policy. Dependency resolution alone cannot tell you whether a particular caller should receive access.

~~~passage
study-environment-jpa
~~~
### A repository interface cannot supply a working connection

`spring-boot-starter-data-jpa` provides repository and persistence integration. The PostgreSQL JDBC driver also needs to be on the application runtime classpath. These are independent of the database name and role used when the data source opens a connection. A missing driver, a refused connection and a successful query against staging each warrant a different repair.

## The getter that only one build can see

~~~mission
localize-missing-accessor
~~~

~~~passage
study-environment-lombok
~~~
### Inspect the compiler that should have generated the method

The source annotation can resolve even when the getter it should generate is missing. On this Java 25 Maven project, declare Lombok and configure it on the Maven compiler plugin's annotation processor path. A separate IDEA compiler also needs annotation processing enabled and the processor available. In the fixture its processor path is imported correctly. Only its execution setting differs. Compare clean outputs so a stale class cannot masquerade as a successful repair.

~~~passage
study-environment-tests
~~~
### Give a passing test a precise meaning

Declare `spring-boot-starter-test` in test scope for JUnit and Spring's general testing support. Add an appropriate feature-specific test starter if the selected Boot 4 test requires it. Test scope supplies the test classpath. It does not make a dependency part of the production runtime. Keep the test count, revision and tested boundary together in the handoff. [Spring Boot test support](https://docs.spring.io/spring-boot/4.1/reference/testing/index.html)

This runnable Java 25 example checks two successful fictional query receipts. Only one meets the handoff contract. Its explicit checks also reject the wrong role. Save it as `TargetReceipt.java`, compile with `javac --release 25 TargetReceipt.java` and run `java TargetReceipt`. The program compares supplied observations. An actual JDBC integration test would first have to obtain those observations through the service's data source.

~~~java
public record TargetReceipt(String database, String role) {
    boolean verifies(String intendedDatabase, String intendedRole) {
        return intendedDatabase.equals(database) && intendedRole.equals(role);
    }

    public static void main(String[] args) {
        var stage = new TargetReceipt("ledger_stage", "ledger_app");
        var desktop = new TargetReceipt("ledger", "analyst");
        var service = new TargetReceipt("ledger", "ledger_app");
        if (stage.verifies("ledger", "ledger_app")
                || desktop.verifies("ledger", "ledger_app")
                || !service.verifies("ledger", "ledger_app")) {
            throw new AssertionError("A receipt was attributed to the wrong target");
        }
        System.out.println("Only the intended service receipt verified.");
    }
}
~~~

## The handoff from West Quay

~~~mission
defend-environment-handoff
~~~

~~~passage
study-environment-testcontainers
~~~
### Record the limit of the release evidence

A native PostgreSQL query establishes one environment's connection contract. A Testcontainers integration case has a different prerequisite: a supported container runtime capable of starting the disposable database used by that test. The West Quay handoff asks for a package and a native database observation now. Carry the container-dependent result forward as unexecuted, with the prerequisite and test to run on a capable runner. A skipped suite adds no passing tests.
