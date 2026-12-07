
## Assemble the project skeleton

~~~mission
assemble-boot-layer-bench
~~~

~~~passage
study-baseline-project
~~~
### Put the entry point where its scan can discover the app

A controller may compile and still remain invisible at runtime. Generate a Maven project with Spring Initializr or your IDE using Java 25 and Spring Boot 4.1.0. Place the `@SpringBootApplication` main class in `example.ledger`, above application package names such as `example.ledger.web`. In the standard component-scan arrangement, `example.diagnostics` is outside that root. Keep app sources under `src/main/java`, configuration in `src/main/resources` and tests under `src/test/java`. Externalize credentials. [Spring Boot code structure](https://docs.spring.io/spring-boot/4.1/reference/using/structuring-your-code.html)

~~~passage
study-baseline-managed-security
~~~
### Inspect the resolved graph before moving a version alone

Declare Web MVC and Security for the HTTP practice project. Add Data JPA and the PostgreSQL JDBC driver for the persistence fixture. A starter describes a capability, while the Boot parent manages a compatible version set. DevQuest uses Boot 4.1.0 with managed Spring Security 7.1.0. The simulation deliberately rejects the mismatched version at a fixture compatibility gate. Maven itself can resolve an explicit override. Assess that choice using an effective POM, the dependency tree and behavioral tests. [Spring Boot dependency management](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html)

## Trace application startup

~~~mission
step-boot-execution-track
~~~

~~~passage
study-baseline-startup
~~~
### Keep the evidence for each startup gate separate

Run `mvn spring-boot:run` in the isolated practice project. A successful compilation records a build result. The context creates beans and discovers mappings according to configuration. A listener can open and still lack a particular handler. The startup theater models one fixture with an explicit database validator that blocks completion when it cannot connect. Actual initialization order, database use and readiness depend on selected components and configuration. In a real run record the first failing component and independently probe the endpoint.

## Trace liveness and database probes

~~~mission
compare-boot-probe-streams
~~~

~~~passage
study-baseline-connection
~~~
### Ask the application's own connection where it landed

Use a dedicated practice database and role. A bounded readiness probe measures server reachability. Through the configured datasource, `SELECT current_database(), current_user` reveals the catalog and authenticated role that served the query. It does not establish access to a particular table or the correctness of a migration. Verify those separately and keep credentials outside output. In the probe station the database connection is deferred until SQL is requested, so HTTP liveness can succeed while SQL is unavailable.

~~~passage
study-baseline-health
~~~
### Give the liveness route a deliberately small contract

The demonstration's custom `GET /live` returns `200 alive` when the app can handle that request. It is not an Actuator endpoint. Boot Actuator can expose health with configurable groups and controls. A readiness predicate may include required dependencies according to the deployment contract, but liveness generally answers a narrower question. The sample permits anonymous GET to exactly `/live` under a local HTTP Basic configuration, while a separate route remains protected. Check status and body and avoid publishing internal exception details. [Spring Boot health endpoints](https://docs.spring.io/spring-boot/4.1/reference/actuator/endpoints.html) · [Spring Security request authorization](https://docs.spring.io/spring-security/reference/7.1/servlet/authorization/authorize-http-requests.html)

## Exercise the first application test

~~~mission
trace-baseline-http-assertions
~~~

~~~passage
study-baseline-test
~~~
### Reproduce the failing assertion at the boundary it exercises

A context loading successfully proves neither liveness nor the security rule. In this exercise, the missing explicit exception gives an anonymous request a 401 before MVC handles it. In the exact Java example below, a positive assertion checks the liveness route and body. The negative control sends an anonymous request to an explicitly declared private endpoint. Add `spring-boot-starter-webmvc`, `spring-boot-starter-security` and test-scoped `spring-boot-starter-webmvc-test` to a Boot 4.1.0 fixture. Put it in `src/test/java/example/ledger/BaselineLiveTest.java` and run `mvn -Dtest=BaselineLiveTest test`.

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

Compile the exact source with javac using the project JDK. Run the class to compare the passing receipt with stale or missing evidence. It models the decision from supplied observations.

The test slice exercises the loaded MVC and Security components with a mock request. It opens neither a listening port nor a PostgreSQL session. Removing the liveness permit rule makes the positive test fail, while the negative control still protects the other route. A passing slice is one observation, not a complete deployment readiness result.

## Review the versioned baseline

~~~mission
reconstruct-baseline-launch
~~~

~~~passage
study-baseline-versions
~~~
### Record the effective version set with the launch it describes

Keep the source revision and active Java, Maven, Boot parent, resolved Security modules and actual PostgreSQL server version beside the evidence from that launch. In this fixture they are Java 25.0.3, Maven 3.9.16, Boot 4.1.0, Security 7.1.0 and PostgreSQL 18.7. Inspect Maven's effective model and dependency tree where the plugins are available. Query the intended server for its version rather than inferring it from a client executable. The final incident starts with a green context. Require a mapped route, independent SQL evidence and both scoped HTTP assertions on the corrected configuration before recording the baseline.
