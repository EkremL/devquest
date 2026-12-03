## Assemble the project skeleton

~~~mission
assemble-spring-learning-project
~~~

~~~passage
study-baseline-project
~~~
### Generate a minimal practice project

Use Spring Initializr or the equivalent IDE project wizard with Maven, Java 25 and Spring Boot 4.1.0. Select Spring Web MVC for HTTP, Spring Security for the explicit boundary, and Spring Data JPA with the runtime PostgreSQL driver when the practice app needs persistence. The Boot parent manages dependency and plugin defaults. Place `@SpringBootApplication` in a root such as `com.example.ledger` so the ordinary component scan covers its nested controller, configuration and persistence packages. Keep test source separate. Externalize credential values. [Spring Boot code structure](https://docs.spring.io/spring-boot/4.1/reference/using/structuring-your-code.html)

~~~passage
study-baseline-managed-security
~~~
### Understand why Spring Boot manages Security

Spring Boot dependency management provides a coordinated set of versions for Spring Security modules and other libraries. Adding a starter selects capabilities while the Boot release selects compatible defaults. The usual practice is to use the managed versions and upgrade Boot as a coordinated change when appropriate. If an override is necessary, explain the reason, inspect the resolved dependency graph and test the actual security behavior. [Spring Boot dependency management](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

## Trace application startup

~~~mission
trace-learning-project-startup
~~~

~~~passage
study-baseline-startup
~~~
### Verify each startup gate

For a locally configured fictional practice project, `mvn spring-boot:run` launches its boot application. Compilation only proves source can compile under resolved dependencies. Boot context startup exercises initialization by the selected beans and profiles. An embedded listener may start before all readiness gates succeed. A bound port or a final startup log is weaker evidence than sending a request to the intended route and checking its behavior. In the modeled JPA setup, a persistence initialization failure prevents completion. Startup dependencies vary by configuration.

## Trace liveness and database probes

~~~mission
compare-learning-health-and-database
~~~

~~~passage
study-baseline-connection
~~~
### Verify the dedicated PostgreSQL target

Check host and port, selected database, application role and schema independently. Start with a bounded server probe and verify the specific data source with an authenticated query. For a practice role using its isolated machine fixture, `SELECT current_database(), current_user;` identifies the actual SQL session. For a practice application with the PostgreSQL driver available, a JDBC connection executing the same query verifies the configured data source. This does not prove the application can access every required table under least privilege. Verify migrations and a representative read separately. [PostgreSQL 18 psql reference](https://www.postgresql.org/docs/18/app-psql.html)

~~~passage
study-baseline-health
~~~
### Create an explicit liveness policy

The example defines a custom `GET /live` returning `200 alive`. In this fixture its purpose is to show that the process can handle a request. Its Spring Security rule permits exactly anonymous GET to that path and requires authentication elsewhere, using HTTP Basic in a local fixture. Actuator uses a different endpoint and configurable health groups. Decide separately which checks belong in readiness or dependency health. Keep detailed dependency errors out of a public response. [Spring Boot health groups](https://docs.spring.io/spring-boot/4.1/reference/actuator/endpoints.html) · [Spring Security route authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

## Exercise the first application test

~~~mission
verify-first-spring-behavior-test
~~~

~~~passage
study-baseline-test
~~~
### Verify intended behavior with the first test

Put this class in `src/test/java/example/ledger/BaselineLiveTest.java` in an isolated Boot 4.1.0 Maven fixture with the `spring-boot-starter-webmvc`, `spring-boot-starter-security` and test-scoped `spring-boot-starter-webmvc-test` dependencies. Run `mvn -Dtest=BaselineLiveTest test`. MockMvc exercises the explicitly configured MVC and security behavior without a listening port or PostgreSQL. The protected route exists and a missing credential yields 401 in this HTTP Basic setup. Removing just the GET permit rule makes the positive test fail with 401. A separate PostgreSQL integration test would establish connection and data evidence.

~~~java
package example.ledger;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.http.HttpMethod.GET;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest
@ContextConfiguration(classes = {BaselineLiveTest.App.class, BaselineLiveTest.Liveness.class,
        BaselineLiveTest.SecurityPolicy.class})
class BaselineLiveTest {
    @Autowired MockMvc mvc;

    @Test
    void allowsAnonymousLiveness() throws Exception {
        mvc.perform(get("/live"))
                .andExpect(status().isOk())
                .andExpect(content().string("alive"));
    }

    @Test
    void challengesAnonymousRequestToProtectedRoute() throws Exception {
        mvc.perform(get("/private"))
                .andExpect(status().isUnauthorized());
    }

    @SpringBootConfiguration
    static class App {}

    @RestController
    static class Liveness {
        @GetMapping("/live")
        String live() {
            return "alive";
        }

        @GetMapping("/private")
        String privateRecord() {
            return "protected";
        }
    }

    @Configuration(proxyBeanMethods = false)
    @EnableWebSecurity
    static class SecurityPolicy {
        @Bean
        SecurityFilterChain security(HttpSecurity http) throws Exception {
            return http.authorizeHttpRequests(rules -> rules
                            .requestMatchers(GET, "/live").permitAll()
                            .anyRequest().authenticated())
                    .httpBasic(Customizer.withDefaults())
                    .build();
        }
    }
}
~~~

The nested application configuration deliberately restricts this example to a web test slice. It is a verification example for the lesson. The actual practice project uses its own main entry point and separately configured datasource.

## Review the versioned baseline

~~~mission
review-learning-project-baseline
~~~

~~~passage
study-baseline-versions
~~~
### Record versions as part of the baseline

Record the candidate revision, active JDK, Maven version, Boot parent, resolved Spring Security modules and PostgreSQL server version together with test scope and known gaps. The lesson fixtures use Java 25.0.3, Maven 3.9.16, Boot 4.1.0, Security 7.1.0 and PostgreSQL 18.7. Inspect `mvn dependency:tree` when its plugin is available and `SHOW server_version;` in the intended database connection. This baseline provides a controlled start. Continue with Module 1 to explain the identity and authorization vocabulary before implementing authentication.
