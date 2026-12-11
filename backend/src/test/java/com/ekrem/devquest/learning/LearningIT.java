package com.ekrem.devquest.learning;

import com.ekrem.devquest.curriculum.application.CurriculumReader;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.*;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.username=${DEVQUEST_TEST_DB_USERNAME:devquest_test}",
        "spring.datasource.password=${DEVQUEST_TEST_DB_PASSWORD}"
})
class LearningIT {
    @Autowired LearningController learning;
    @Autowired ReadingProgress readingProgress;
    @Test void practiceIsBoundRedactedAndStateless() throws Exception {
        var id = pilotSession();
        var before = progressSnapshot();
        var paper = get("/sessions/" + id + "/assessment");
        assertThat(paper.statusCode()).isEqualTo(200);
        assertThat(paper.body()).contains("handler-selection", "\"release\":4", "\"readingRelease\":6", "interpret-challenge")
                .doesNotContain("\"correct\"", "\"rubric\"", "\"reason\"", "\"feedback\"");
        assertThat(get("/sessions/" + UUID.randomUUID() + "/assessment").statusCode()).isEqualTo(404);
        String body = """
                {"key":"http-401-and-403","release":2,"answers":[
                {"question":"reader-policy","choices":["refusal"]},
                {"question":"challenge-evidence","choices":["proof","scheme"]},
                {"question":"regression-plan","choices":[],"text":"Compare the two entry points."}]}
                """;
        var reply = submit(id,body);
        assertThat(reply.statusCode()).isEqualTo(200);
        var rows = new tools.jackson.databind.ObjectMapper().readTree(reply.body());
        assertThat(rows.get(0).get("outcome").asString()).isEqualTo("Correct");
        assertThat(rows.get(1).get("outcome").asString()).isEqualTo("Correct");
        assertThat(rows.get(2).get("outcome").asString()).isEqualTo("Unanswered");
        assertThat(rows.get(11).get("outcome").asString()).isEqualTo("Self-review");
        assertThat(submit(id,body.replace("\"proof\",\"scheme\"","\"scheme\"")).body()).contains("\"Incorrect\"");
        for (String invalid : java.util.List.of(body.replace("proof","scheme"), body.replace("refusal","unknown"),
                body.replace("reader-policy","unknown"), body.replace("reader-policy","handler-selection").replace("refusal","split").replace("challenge-evidence","handler-selection"),
                body.replace("Compare the two entry points.", "x".repeat(4001)), "{}")) {
            assertThat(submit(id,invalid).statusCode()).isEqualTo(400);
        }
        assertThat(submit(id,body.replace("\"release\":2","\"release\":99")).statusCode()).isEqualTo(409);
        assertThat(submit(id,body + " ".repeat(33000)).statusCode()).isEqualTo(413);
        var mapper = new tools.jackson.databind.ObjectMapper();
        try (var source = getClass().getResourceAsStream("/assessments/http-401-and-403/3/assessment.json")) {
            var pack = mapper.readValue(source, AssessmentEngine.Package.class);
            var all = pack.getPaper().getQuestions().stream().map(q -> java.util.Map.of(
                    "question", q.getId(), "choices", pack.getKeys().get(q.getId()).getCorrect())).toList();
            var complete = submit(id,mapper.writeValueAsString(java.util.Map.of("key","http-401-and-403","release",3,"answers",all)));
            assertThat(complete.statusCode()).isEqualTo(200);
            var scores = mapper.readTree(complete.body());
            assertThat(scores.size()).isEqualTo(12);
            for (int i=0; i<11; i++) assertThat(scores.get(i).get("outcome").asString()).isEqualTo("Correct");
            assertThat(scores.get(11).get("outcome").asString()).isEqualTo("Unanswered");
        }
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Test void draftLifecycleUsesPinnedContentVersionedWritesAndServerOwnedReveals() throws Exception {
        var session = pilotSession();
        var path = "/sessions/" + session + "/assessment/draft";
        var mapper = new tools.jackson.databind.ObjectMapper();
        var before = progressSnapshot();
        assertThat(mapper.readTree(get(path).body()).get("draft").isNull()).isTrue();
        var first = mapper.readTree(post(session,"draft","{}").body());
        String id = first.get("id").asString();
        assertThat(first.get("paper").get("release").asInt()).isEqualTo(4);
        assertThat(first.get("paper").get("readingRelease").asInt()).isEqualTo(6);
        assertThat(mapper.readTree(post(session,"draft","{}").body()).get("id").asString()).isEqualTo(id);
        String edit = """
            {"id":"%s","version":0,"position":"regression-plan","answers":[
            {"question":"reader-policy","choices":["refusal"]},{"question":"regression-plan","choices":[],"text":"Test both paths."}]}
            """.formatted(id);
        assertThat(post(UUID.randomUUID(),"draft/save",edit).statusCode()).isEqualTo(404);
        assertThat(post(session,"draft/save",edit.replace("reader-policy","foreign")).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/save",edit.replace("refusal","foreign")).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/save",edit.replace("\"refusal\"","\"refusal\",\"challenge\"")).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/save",edit.replace("Test both paths.","x".repeat(4001))).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/save",edit.replace("regression-plan","foreign")).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/save",edit+" ".repeat(33000)).statusCode()).isEqualTo(413);
        var saved = post(session,"draft/save",edit);
        assertThat(saved.statusCode()).isEqualTo(200);
        assertThat(saved.body()).doesNotContain("\"correct\":","\"reason\":");
        assertThat(post(session,"draft/save",edit).statusCode()).isEqualTo(409);
        String current = edit.replace("\"version\":0","\"version\":1");
        assertThat(mapper.readTree(post(session,"draft/save",current).body()).get("version").asLong()).isEqualTo(1);
        assertThat(post(session,"draft/check/regression-plan",current).statusCode()).isEqualTo(400);
        var checked = post(session,"draft/check/reader-policy",current);
        assertThat(checked.statusCode()).isEqualTo(200);
        var resumed = mapper.readTree(get(path).body()).get("draft");
        assertThat(resumed.get("guided").size()).isEqualTo(1);
        assertThat(resumed.get("guided").get("reader-policy").get("outcome").asString()).isEqualTo("Correct");
        assertThat(resumed.get("position").asString()).isEqualTo("regression-plan");
        assertThat(resumed.get("answers").get(1).get("text").asString()).isEqualTo("Test both paths.");
        assertThat(post(session,"draft/save",current.replace("\"version\":1","\"version\":2").replace("refusal","challenge")).statusCode()).isEqualTo(409);
        String revision = "{\"id\":\"" + id + "\",\"version\":2}";
        assertThat(post(session,"draft/discard",revision.replace(":2",":1")).statusCode()).isEqualTo(409);
        String attemptsPath="/sessions/"+session+"/assessment/attempts";
        String rated=revision.substring(0,revision.length()-1)+",\"rating\":\"Needs review\"}";
        assertThat(post(session,"draft/submit",rated.replace("Needs review","automatic")).statusCode()).isEqualTo(400);
        assertThat(post(session,"draft/submit",rated.replace(":2",":1")).statusCode()).isEqualTo(409);
        assertThat(get(path).body()).contains(id);
        var parallel=java.util.concurrent.CompletableFuture.supplyAsync(()->{
            try { return post(session,"draft/submit",rated); }
            catch(Exception e){ throw new java.util.concurrent.CompletionException(e); }
        });
        var receipt=post(session,"draft/submit",rated);
        assertThat(receipt.statusCode()).isEqualTo(200);
        assertThat(parallel.get().body()).isEqualTo(receipt.body());
        assertThat(post(session,"draft/submit",rated).body()).isEqualTo(receipt.body());
        assertThat(post(session,"draft/save",current).statusCode()).isEqualTo(409);
        var result=mapper.readTree(get(attemptsPath+"/"+id).body());
        assertThat(result).isEqualTo(mapper.readTree(receipt.body()));
        assertThat(result.get("summary").get("guided").asInt()).isEqualTo(1);
        assertThat(result.get("summary").get("correct").asInt()).isZero();
        assertThat(result.get("summary").get("skipped").asInt()).isEqualTo(10);
        assertThat(result.get("summary").get("rating").asString()).isEqualTo("Needs review");
        assertThat(result.get("snapshot").get("paper")).isEqualTo(first.get("paper"));
        assertThat(result.get("snapshot").get("answers")).isEqualTo(resumed.get("answers"));
        assertThat(result.get("snapshot").get("results").get(0).get("guide")).isEqualTo(resumed.get("guided").get("reader-policy").get("guide"));
        assertThat(result.get("snapshot").get("results").get(11).get("outcome").asString()).isEqualTo("Self-review");
        assertThat(get("/sessions/"+UUID.randomUUID()+"/assessment/attempts/"+id).statusCode()).isEqualTo(404);
        assertThat(get(attemptsPath+"?page=-1").statusCode()).isEqualTo(400);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM devquest.assessment_attempt WHERE id=?",Integer.class,UUID.fromString(id))).isOne();
        org.assertj.core.api.Assertions.assertThatThrownBy(()->jdbc.update("UPDATE devquest.assessment_attempt SET guided=0 WHERE id=?",UUID.fromString(id)))
                .isInstanceOf(org.springframework.dao.DataAccessException.class);

        assertThat(mapper.readTree(get(path).body()).get("draft").isNull()).isTrue();
        var fresh = mapper.readTree(post(session,"draft","{}").body());
        assertThat(fresh.get("id").asString()).isNotEqualTo(id);
        assertThat(fresh.get("guided").size()).isZero();
        assertThat(post(session,"draft/submit",rated).body()).isEqualTo(receipt.body());
        assertThat(post(session,"draft/discard",revision.replace(id,fresh.get("id").asString()).replace(":2",":0")).statusCode()).isEqualTo(200);
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @ParameterizedTest
    @CsvSource({
            "Session 3.1 — Identity Data Model, identity-data-model, c, study-user-entity, inspect-identity-graph",
            "Session 4.1 — Token Design, token-design, a, study-token-purpose, review-token-purpose",
            "Session 4.2 — Cryptographic Keys and Algorithms, cryptographic-keys-and-algorithms, a, study-secret-keys, compare-jwt-signing-roles",
            "Session 4.3 — Access-Token Generation, access-token-generation, a, study-jwt-encoder, assemble-access-token",
            "Session 4.4 — Access-Token Validation, access-token-validation, a, study-jwt-decoder, trace-access-validation",
            "Session 4.5 — Bearer Authentication Flow, bearer-authentication-flow, a, study-bearer-header, inspect-bearer-carrier",
            "Session 4.6 — Custom `OncePerRequestFilter`, custom-once-per-request-filter, a, study-once-filter-purpose, inspect-once-dispatch",
            "Session 4.7 — Spring Resource Server Approach, spring-resource-server-approach, a, study-resource-starter, wire-resource-server",
            "Session 4.8 — Stateless Session Management, stateless-session-management, a, study-stateless-policy, trace-stateless-requests",
            "Session 5.1 — Authorization Models, authorization-models, a, study-authz-rbac, inspect-model-matrix",
            "Session 5.2 — Roles and Authorities in Spring Security, roles-and-authorities-in-spring-security, a, study-spring-granted-authority, inspect-authority-snapshot",
            "Session 5.3 — Request-Level Authorization, request-level-authorization, a, study-request-matchers, inspect-request-gates",
            "Session 5.4 — Method-Level Security, method-level-security, a, study-method-enable, activate-method-guard",
            "Session 5.5 — Ownership Checks, ownership-checks, a, study-owner-principal, trace-ownership-evidence",
            "Session 5.6 — Team and Manager Policies, team-and-manager-policies, a, study-team-membership, trace-team-roster",
            "Session 5.7 — Authorization Architecture, authorization-architecture, a, study-arch-ui, place-authorization-controls",
            "Session 6.1 — Why Refresh Tokens Exist, why-refresh-tokens-exist, a, study-refresh-short-access, measure-refresh-access-window",
            "Session 6.2 — Refresh-Token Model, refresh-token-model, a, study-model-opaque, inspect-refresh-secret-shape",
            "Session 6.3 — Refresh Flow, refresh-flow, a, study-flow-request, route-refresh-flow-request",
            "Session 6.4 — Token Rotation and Reuse Detection, token-rotation-and-reuse-detection, a, study-rotation-once, run-rotation-transition",
            "Session 6.5 — Logout and Revocation, logout-and-revocation, a, study-logout-session, inspect-logout-boundaries",
            "Session 6.6 — Multiple Devices and Session Management, device-session-management, a, study-device-grant, inspect-device-directory",
            "Session 7.1 — CORS, cors, a, study-cors-origin, compare-cors-origins",
            "Session 7.2 — CSRF, csrf, a, study-csrf-model, inventory-ambient-credentials",
            "Session 7.3 — Token Transport and Browser Storage, token-transport-and-browser-storage, a, study-transport-header, inspect-credential-delivery",
            "Session 7.4 — HTTPS and Security Headers, https-and-security-headers, a, study-tls-purpose, inspect-edge-transport",
            "Session 7.5 — Secret and Key Management, secret-and-key-management, a, study-no-source-secrets, separate-secret-sources",
            "Session 7.6 — Brute Force and Abuse Protection, brute-force-and-abuse-protection, a, study-login-budget, compare-login-budgets",
            "Session 7.7 — Safe Error Handling and Validation, safe-error-handling-and-validation, a, study-bean-validation, trace-normalized-command",
            "Session 7.8 — Injection and Browser Threat Context, injection-and-browser-threat-context, a, study-sql-boundary, bind-query-values",
            "'Session 7.9 — Logging, Auditing, and Privacy', logging-auditing-and-privacy, a, study-auth-success, classify-security-events",
            "Session 7.10 — Defense in Depth, defense-in-depth, a, study-network-boundary, trace-independent-layer-paths",
            "Session 8.1 — Security Test Strategy, security-test-strategy, a, study-test-unit, explore-security-test-boundaries",
            "Session 8.2 — Authentication Unit Tests, authentication-unit-tests, a, study-unit-registration, trace-registration-unit",
            "Session 8.3 — Spring Security Test, spring-security-test, a, study-test-support, inspect-security-test-context",
            "Session 8.4 — MockMvc Endpoint Tests, mockmvc-endpoint-tests, a, study-mvc-public, trace-mvc-endpoint-contract",
            "Session 8.5 — JWT Security Tests, jwt-security-tests, a, study-jwt-missing, trace-bearer-resolution",
            "Session 8.6 — Testcontainers Integration Tests, testcontainers-integration-tests, a, study-tc-postgres, trace-integration-startup",
            "Session 8.7 — Debugging Spring Security, debugging-spring-security, b, study-debug-logging, trace-security-decision",
            "Session 8.8 — Common Configuration Mistakes, common-configuration-mistakes, a, study-cfg-fallback, repair-request-policy",
            "Session 9.10 — Workplace Architecture Mapping, workplace-architecture-mapping, a, study-map-external, classify-architecture-evidence",
            "Session 9.8 — OpenID Connect, openid-connect, a, study-oidc-layer, trace-oidc-login",
            "Session 9.9 — Centralized Identity Providers, centralized-identity-providers, b, study-idp-keycloak, trace-identity-lifecycle",
            "Session 9.6 — Service-to-Service Authentication, service-to-service-authentication, a, study-svc-machine, inspect-workload-boundaries",
            "Session 9.7 — OAuth 2.0 Foundations, oauth-2-0-foundations, a, study-oauth-owner, trace-oauth-code-flow",
            "Session 9.4 — Gateway Authentication, gateway-authentication, a, study-edge-authn, trace-edge-decisions",
            "Session 9.5 — Passing User Identity Between Services, passing-user-identity-between-services, b, study-prop-forward, inspect-propagation-strategies",
            "Session 9.3 — RSA and JWKS, rsa-and-jwks, b, study-jw-rsa, verify-rsa-evidence",
            "Session 9.2 — Token Issuance and Validation, token-issuance-and-validation, a, study-issue-service, trace-issued-grant",
            "Session 9.1 — Distributed Trust Model, distributed-trust-model, c, study-trust-auth-service, inspect-distributed-roles"
    })
    void preservesReleaseOneDraftAndFeedbackAfterUpgrade(String title, String key, String choice,
                                                         String feedbackAnchor, String firstMission) throws Exception {
        int activeRelease = MODULE_NINE_KEYS.contains(key) ? 3 : 2;
        assertArchivedAssessment(title, key, choice, feedbackAnchor, firstMission, 1, activeRelease);
    }

    private static final Set<String> MODULE_NINE_KEYS = Set.of(
            "distributed-trust-model", "token-issuance-and-validation", "rsa-and-jwks",
            "gateway-authentication", "passing-user-identity-between-services", "service-to-service-authentication",
            "oauth-2-0-foundations", "openid-connect", "centralized-identity-providers", "workplace-architecture-mapping");

    @ParameterizedTest
    @CsvSource({
            "Session 9.1 — Distributed Trust Model, distributed-trust-model",
            "Session 9.2 — Token Issuance and Validation, token-issuance-and-validation",
            "Session 9.3 — RSA and JWKS, rsa-and-jwks",
            "Session 9.4 — Gateway Authentication, gateway-authentication",
            "Session 9.5 — Passing User Identity Between Services, passing-user-identity-between-services",
            "Session 9.6 — Service-to-Service Authentication, service-to-service-authentication",
            "Session 9.7 — OAuth 2.0 Foundations, oauth-2-0-foundations",
            "Session 9.8 — OpenID Connect, openid-connect",
            "Session 9.9 — Centralized Identity Providers, centralized-identity-providers",
            "Session 9.10 — Workplace Architecture Mapping, workplace-architecture-mapping"
    })
    void preservesModuleNineReleaseTwoDraftAndFeedback(String title, String key) throws Exception {
        var mapper = new tools.jackson.databind.ObjectMapper();
        String choice;
        String anchor;
        try (var archived = getClass().getResourceAsStream("/assessments/" + key + "/2/assessment.json")) {
            var guide = mapper.readTree(archived).at("/keys/question-1");
            choice = guide.at("/correct/0").asString();
            anchor = guide.get("anchor").asString();
        }
        String firstMission;
        try (var archived = getClass().getResourceAsStream("/lessons/" + key + "/2/reading.md")) {
            String reading = new String(archived.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
            firstMission = reading.lines().dropWhile(line -> !line.equals("~~~mission")).skip(1).findFirst().orElseThrow();
        }
        assertArchivedAssessment(title, key, choice, anchor, firstMission, 2, 3);
    }

    private void assertArchivedAssessment(String title, String key, String choice, String feedbackAnchor,
                                          String firstMission, int archivedRelease, int activeRelease) throws Exception {
        var session = session(title);
        var id = UUID.randomUUID();
        var before = progressSnapshot();
        var mapper = new tools.jackson.databind.ObjectMapper();
        assertThat(jdbc.update("""
                INSERT INTO devquest.assessment_draft(id,session_id,source_node_id,assessment_key,release,position,answers)
                SELECT ?,n.stable_id,n.id,?,?,'question-1',
                       jsonb_build_array(jsonb_build_object('question','question-1','choices',jsonb_build_array(CAST(? AS text))))
                FROM devquest.curriculum_node n
                JOIN devquest.curriculum c ON c.current_revision_id=n.revision_id
                WHERE n.stable_id=? AND n.kind='SESSION'
                """, id, key, archivedRelease, choice, session)).isOne();
        var resumed = post(session, "draft", "{}");
        assertThat(resumed.statusCode()).isEqualTo(200);
        var draft = mapper.readTree(resumed.body());
        assertThat(draft.get("id").asString()).isEqualTo(id.toString());
        assertThat(draft.get("paper").get("release").asInt()).isEqualTo(archivedRelease);
        assertThat(draft.get("paper").get("readingRelease").asInt()).isEqualTo(archivedRelease);
        assertThat(draft.get("answers").get(0).get("choices").get(0).asString()).isEqualTo(choice);
        var submitted = post(session, "draft/submit", "{\"id\":\"" + id + "\",\"version\":0}");
        assertThat(submitted.statusCode()).isEqualTo(200);
        var saved = get("/sessions/" + session + "/assessment/attempts/" + id);
        assertThat(saved.statusCode()).isEqualTo(200);
        var result = mapper.readTree(saved.body());
        assertThat(result.get("snapshot").get("paper")).isEqualTo(draft.get("paper"));
        assertThat(result.get("summary").get("correct").asInt()).isOne();
        assertThat(result.get("snapshot").get("results").get(0).get("guide").get("anchor").asString())
                .isEqualTo(feedbackAnchor);
        var archivedReading = get("/sessions/" + session + "/lesson?release=" + archivedRelease);
        var currentReading = get("/sessions/" + session + "/lesson");
        assertThat(archivedReading.statusCode()).isEqualTo(200);
        assertThat(currentReading.statusCode()).isEqualTo(200);
        assertThat(archivedReading.body()).contains(feedbackAnchor);
        var archivedOpening = mapper.readTree(archivedReading.body()).at("/sections/0/blocks/0");
        var currentOpening = mapper.readTree(currentReading.body()).at("/sections/0/blocks/0");
        assertThat(archivedOpening.get("kind").asString()).isEqualTo("mission");
        assertThat(archivedOpening.get("text").asString()).isEqualTo(firstMission);
        assertThat(currentOpening.get("kind").asString()).isEqualTo("mission");
        assertThat(currentOpening.get("text").asString()).isNotEqualTo(firstMission);
        assertThat(get("/sessions/" + session + "/assessment").body())
                .contains("\"release\":" + activeRelease, "\"readingRelease\":" + activeRelease);
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Test void preservesPilotReleaseThreeDraftAndResultAfterUpgrade() throws Exception {
        var session = pilotSession();
        var id = UUID.randomUUID();
        var before = progressSnapshot();
        var mapper = new tools.jackson.databind.ObjectMapper();
        assertThat(jdbc.update("""
                INSERT INTO devquest.assessment_draft(id,session_id,source_node_id,assessment_key,release,position,answers)
                SELECT ?,n.stable_id,n.id,'http-401-and-403',3,'reader-policy',
                       '[{"question":"reader-policy","choices":["refusal"]}]'::jsonb
                FROM devquest.curriculum_node n
                JOIN devquest.curriculum c ON c.current_revision_id=n.revision_id
                WHERE n.stable_id=? AND n.kind='SESSION'
                """, id, session)).isOne();
        var started = post(session, "draft", "{}");
        assertThat(started.statusCode()).isEqualTo(200);
        var draft = mapper.readTree(started.body());
        assertThat(draft.get("id").asString()).isEqualTo(id.toString());
        assertThat(draft.get("paper").get("release").asInt()).isEqualTo(3);
        assertThat(draft.get("answers").get(0).get("choices").get(0).asString()).isEqualTo("refusal");
        var response = post(session, "draft/submit", "{\"id\":\"" + id + "\",\"version\":0}");
        assertThat(response.statusCode()).isEqualTo(200);
        var historical = get("/sessions/" + session + "/assessment/attempts/" + id);
        assertThat(historical.statusCode()).isEqualTo(200);
        var result = mapper.readTree(historical.body());
        assertThat(result.get("snapshot").get("paper")).isEqualTo(draft.get("paper"));
        assertThat(result.get("summary").get("correct").asInt()).isOne();
        assertThat(result.get("snapshot").get("results").get(0).get("guide").get("anchor").asString())
                .isEqualTo("study-insufficient-authority");
        assertThat(get("/sessions/" + session + "/lesson?release=4").body()).contains("study-insufficient-authority");
        assertThat(get("/sessions/" + session + "/assessment").body()).contains("\"release\":4", "\"readingRelease\":6");
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Autowired AssessmentDraftController drafts;

    @Test @Transactional void resumesOriginalReleaseWhenTheCurrentPaperIsNewer() {
        UUID session = pilotSession();
        var draft = drafts.start(session);
        // Reproduce a pre-upgrade row inside the rolled-back test transaction.
        jdbc.update("UPDATE devquest.assessment_draft SET release=2,position='challenge-evidence' WHERE id=?", draft.getId());
        var resumed = drafts.read(session).getDraft();
        assertThat(resumed.getId()).isEqualTo(draft.getId());
        assertThat(resumed.getPaper().getRelease()).isEqualTo(2);
        assertThat(resumed.getPosition()).isEqualTo("challenge-evidence");
        var operation=new AssessmentDraftController.Submit();
        operation.setId(resumed.getId());
        operation.setVersion(resumed.getVersion());
        var historical=drafts.submit(session,operation);
        assertThat(historical.getSummary().getRelease()).isEqualTo(2);
        assertThat(historical.getSnapshot().get("results").get(1).get("guide").get("correct").size()).isEqualTo(2);
        assertThat(resumed.getPaper().getQuestions()).extracting(AssessmentEngine.Question::getId)
                .contains("challenge-evidence").doesNotContain("interpret-challenge");
    }

    @Test void failureClosingDraftRollsBackTheInsertedAttempt() throws Exception {
        var session=pilotSession();
        var mapper=new tools.jackson.databind.ObjectMapper();
        var draft=mapper.readTree(post(session,"draft","{}").body());
        UUID id=UUID.fromString(draft.get("id").asString());
        String edit="""
                {"id":"%s","version":0,"position":"regression-plan","answers":[
                  {"question":"reader-policy","choices":["refusal"]},
                  {"question":"regression-plan","choices":[],"text":"Check both response paths."}]}
                """.formatted(id);
        assertThat(post(session,"draft/save",edit).statusCode()).isEqualTo(200);
        assertThat(post(session,"draft/check/reader-policy",edit.replace("\"version\":0","\"version\":1")).statusCode()).isEqualTo(200);
        String draftPath="/sessions/"+session+"/assessment/draft";
        var saved=mapper.readTree(get(draftPath).body()).get("draft");
        assertThat(saved.get("answers").size()).isEqualTo(2);
        assertThat(saved.get("guided").size()).isOne();
        assertThat(saved.get("position").asString()).isEqualTo("regression-plan");
        String revision=mapper.writeValueAsString(java.util.Map.of("id",id,"version",saved.get("version").asLong()));
        // A real FK failure occurs after the attempt INSERT, at the draft DELETE.
        String fixture="devquest.test_hold_"+id.toString().replace("-","");
        jdbc.execute("CREATE TABLE "+fixture+" (draft_id uuid REFERENCES devquest.assessment_draft(id))");
        try {
            jdbc.update("INSERT INTO "+fixture+" VALUES (?)",id);
            assertThat(post(session,"draft/submit",revision).statusCode()).isBetween(400,599);
            assertThat(mapper.readTree(get(draftPath).body()).get("draft")).isEqualTo(saved);
            assertThat(jdbc.queryForObject("SELECT count(*) FROM devquest.assessment_attempt WHERE id=?",Integer.class,id)).isZero();
            assertThat(get("/sessions/"+session+"/assessment/attempts/"+id).statusCode()).isEqualTo(404);
        } finally {
            jdbc.execute("DROP TABLE "+fixture);
        }
        var receipt=post(session,"draft/submit",revision);
        assertThat(receipt.statusCode()).isEqualTo(200);
        assertThat(mapper.readTree(receipt.body()).get("snapshot").get("answers")).isEqualTo(saved.get("answers"));
        assertThat(mapper.readTree(get(draftPath).body()).get("draft").isNull()).isTrue();
    }

    @Test void concurrentSaveAndSubmitUseOneDraftVersion() throws Exception {
        var session=pilotSession();
        var mapper=new tools.jackson.databind.ObjectMapper();
        var draft=mapper.readTree(post(session,"draft","{}").body());
        String id=draft.get("id").asString();
        String operation="{\"id\":\""+id+"\",\"version\":0}";
        String edit=operation.substring(0,operation.length()-1)+",\"position\":\"@review\",\"answers\":[]}";
        var concurrent=java.util.concurrent.CompletableFuture.supplyAsync(()->{
            try { return post(session,"draft/save",edit).statusCode(); }
            catch(Exception e){throw new java.util.concurrent.CompletionException(e);}
        });
        int submitted=post(session,"draft/submit",operation).statusCode();
        assertThat(java.util.List.of(concurrent.get(),submitted)).containsExactlyInAnyOrder(200,409);
        if(submitted==409) assertThat(post(session,"draft/submit",operation.replace(":0",":1")).statusCode()).isEqualTo(200);
        assertThat(get("/sessions/"+session+"/assessment/attempts/"+id).statusCode()).isEqualTo(200);
    }

    private HttpResponse<String> submit(UUID id, String body) throws Exception {
        return post(id, "submit", body);
    }

    @Test void guidedFeedbackGradesOnlyOneSelectionWithoutWriting() throws Exception {
        UUID id = pilotSession();
        String before = progressSnapshot();
        String body = """
                {"key":"http-401-and-403","release":2,"answers":[{"question":"challenge-evidence","choices":["scheme"]}]}
                """;
        var reply = post(id,"check",body);
        assertThat(reply.statusCode()).isEqualTo(200);
        assertThat(reply.body()).contains("\"Incorrect\"","\"correct\"").doesNotContain("reader-policy","regression-plan");
        assertThat(post(id,"check",body.replace("\"scheme\"","\"proof\",\"scheme\"")).body()).contains("\"Correct\"");
        assertThat(post(id,"check",body.replace("scheme","unknown")).statusCode()).isEqualTo(400);
        assertThat(post(id,"check",body.replace("challenge-evidence","regression-plan")).statusCode()).isEqualTo(400);
        assertThat(post(id,"check",body.replace("\"release\":2","\"release\":99")).statusCode()).isEqualTo(409);
        String active = body.replace("challenge-evidence", "interpret-challenge")
                .replace("scheme", "offered").replace("\"release\":2", "\"release\":3");
        assertThat(post(id,"check",active).body()).contains("\"Correct\"").doesNotContain("regression-plan");
        assertThat(post(id,"check",active.replace("offered","rejected")).body()).contains("\"Incorrect\"");
        assertThat(submit(id,active.replace("\"offered\"","\"offered\",\"rejected\"")).statusCode()).isEqualTo(400);
        assertThat(post(id,"check",active.replace("interpret-challenge","challenge-evidence")).statusCode()).isEqualTo(400);
        assertThat(post(id,"check",body.replace("\"release\":2","\"release\":1")).body()).contains("\"Incorrect\"");
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    private HttpResponse<String> post(UUID id, String action, String body) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port
                + "/api/learning/sessions/" + id + "/assessment/" + action)).header("Content-Type","application/json")
                .header("X-DevQuest-Request","1").POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }
    @Autowired CurriculumReader curriculum;
    @Autowired JdbcTemplate jdbc;
    @LocalServerPort int port;

    @DynamicPropertySource
    static void testDatabase(DynamicPropertyRegistry registry) {
        String database = System.getProperty("devquest.learning.test.database", "devquest_test_db");
        if (!database.matches("devquest_test_db(?:_learning_[a-f0-9]+)?")) {
            throw new IllegalArgumentException("Dedicated DevQuest test database required");
        }
        int dbPort = Integer.parseInt(System.getenv().getOrDefault("DEVQUEST_DB_PORT", "5432"));
        registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:" + dbPort + "/" + database);
    }

    @Test void resolvesThisInstallationsSessionAndServesOnlyReadEndpoints() throws Exception {
        UUID id = pilotSession();
        UUID vocabulary = session("Session 1.1 — Identity and Access Vocabulary");
        String before = progressSnapshot();
        var catalog = get("/catalog");
        assertThat(catalog.statusCode()).isEqualTo(200);
        assertThat(catalog.body()).isEqualTo(new tools.jackson.databind.ObjectMapper().writeValueAsString(
                List.of(vocabulary, philosophySession(), httpAuthenticationSession(), statefulSession(), tokenSession(),
                        jwtSession(), mechanismSession(), threatSession(), boundarySession(), servletSession(), contextSession(), providersSession(), restSession(), configSession(), id,
                        session("Session 3.1 — Identity Data Model"), session("Session 3.2 — Password Storage"),
                        session("Session 3.3 — Registration API"), session("Session 3.4 — Database-Backed User Loading"),
                        session("Session 3.5 — Username and Password Authentication"), session("Session 3.6 — Exception Handling and Validation"),
                        session("Session 4.1 — Token Design"), session("Session 4.2 — Cryptographic Keys and Algorithms"),
                        session("Session 4.3 — Access-Token Generation"), session("Session 4.4 — Access-Token Validation"),
                        session("Session 4.5 — Bearer Authentication Flow"), session("Session 4.6 — Custom `OncePerRequestFilter`"),
                        session("Session 4.7 — Spring Resource Server Approach"), session("Session 4.8 — Stateless Session Management"),
                        session("Session 5.1 — Authorization Models"), session("Session 5.2 — Roles and Authorities in Spring Security"),
                        session("Session 5.3 — Request-Level Authorization"), session("Session 5.4 — Method-Level Security"),
                        session("Session 5.5 — Ownership Checks"), session("Session 5.6 — Team and Manager Policies"),
                        session("Session 5.7 — Authorization Architecture"), session("Session 6.1 — Why Refresh Tokens Exist"),
                        session("Session 6.2 — Refresh-Token Model"), session("Session 6.3 — Refresh Flow"),
                        session("Session 6.4 — Token Rotation and Reuse Detection"), session("Session 6.5 — Logout and Revocation"), session("Session 6.6 — Multiple Devices and Session Management"), session("Session 7.1 — CORS"), session("Session 7.2 — CSRF"), session("Session 7.3 — Token Transport and Browser Storage"), session("Session 7.4 — HTTPS and Security Headers"), session("Session 7.5 — Secret and Key Management"), session("Session 7.6 — Brute Force and Abuse Protection"), session("Session 7.7 — Safe Error Handling and Validation"), session("Session 7.8 — Injection and Browser Threat Context"), session("Session 7.9 — Logging, Auditing, and Privacy"), session("Session 7.10 — Defense in Depth"), session("Session 8.1 — Security Test Strategy"), session("Session 8.2 — Authentication Unit Tests"), session("Session 8.3 — Spring Security Test"), session("Session 8.4 — MockMvc Endpoint Tests"), session("Session 8.5 — JWT Security Tests"), session("Session 8.6 — Testcontainers Integration Tests"), session("Session 8.7 — Debugging Spring Security"), session("Session 8.8 — Common Configuration Mistakes"), session("Session 9.1 — Distributed Trust Model"), session("Session 9.2 — Token Issuance and Validation"), session("Session 9.3 — RSA and JWKS"), session("Session 9.4 — Gateway Authentication"), session("Session 9.5 — Passing User Identity Between Services"), session("Session 9.6 — Service-to-Service Authentication"), session("Session 9.7 — OAuth 2.0 Foundations"), session("Session 9.8 — OpenID Connect"), session("Session 9.9 — Centralized Identity Providers"), session("Session 9.10 — Workplace Architecture Mapping"), session("Session 10.1 — Architecture Review"), session("Session 10.2 — Documentation"), session("Session 10.3 — Delivery"), session("Session 0.1 — Repository and Learning Workflow"), session("Session 0.2 — Development Environment"), session("Session 0.3 — Project Baseline"))));
        var lesson = get("/sessions/" + id + "/lesson");
        assertThat(lesson.statusCode()).isEqualTo(200);
        assertThat(lesson.body()).contains("http-401-and-403", "predict-the-response",
                "\"release\":6", "compare-security-response-writers", "verify-security-response-commit",
                "trace-security-filters", "repair-security-response", "study-http-401");
        var prior = get("/sessions/" + id + "/lesson?release=5");
        assertThat(prior.statusCode()).isEqualTo(200);
        assertThat(prior.body()).contains("\"release\":5", "triage-security-request", "investigate-security-incident")
                .doesNotContain("compare-security-response-writers");
        var archive = get("/sessions/" + id + "/lesson?release=4");
        assertThat(archive.statusCode()).isEqualTo(200);
        assertThat(archive.body()).contains("\"release\":4", "request-flow", "BasicAuthenticationFilter", "Key takeaway");
        assertThat(get("/sessions/" + UUID.randomUUID() + "/lesson").statusCode()).isEqualTo(404);
        var links = learning.topicLinks(id);
        var items = jdbc.queryForList("""
                SELECT item_id FROM devquest.source_item_mapping m JOIN devquest.curriculum_node n ON n.id=m.node_id
                JOIN devquest.curriculum c ON c.current_revision_id=m.revision_id WHERE n.stable_id=? ORDER BY m.position
                """, UUID.class, id);
        assertThat(items.stream().map(links::get)).containsExactly("study-http-401", "study-http-403",
                "study-missing-credentials", "study-invalid-credentials", "study-insufficient-authority",
                "study-authentication-entry-point", "study-access-denied-handler", "study-json-errors", "study-safe-error-details");
        assertThat(links).hasSize(9);
        assertThat(get("/sessions/" + id + "/topics").body()).contains(items.getFirst().toString(), "study-http-401");
        assertThat(progressSnapshot()).isEqualTo(before);
        System.out.println("Learning pilot resolved to " + id);
    }

    @Test void mapsEveryVocabularyTopicAndListsBothAssessments() throws Exception {
        UUID id = session("Session 1.1 — Identity and Access Vocabulary");
        var before = progressSnapshot();
        var lesson = get("/sessions/" + id + "/lesson");
        assertThat(lesson.statusCode()).isEqualTo(200);
        assertThat(lesson.body()).contains("\"key\":\"identity-and-access-vocabulary\"", "\"release\":6", "TaskReadPolicy", "send-identity-evidence", "reconstruct-night-dispatch");
        var fifth = get("/sessions/" + id + "/lesson?release=5");
        assertThat(fifth.statusCode()).isEqualTo(200);
        assertThat(fifth.body()).contains("\"release\":5", "verify-evidence", "review-request").doesNotContain("send-identity-evidence");
        var fourth = get("/sessions/" + id + "/lesson?release=4");
        assertThat(fourth.statusCode()).isEqualTo(200);
        assertThat(fourth.body()).contains("\"release\":4", "security-decision").doesNotContain("verify-evidence");
        var archived = get("/sessions/" + id + "/lesson?release=1");
        assertThat(archived.statusCode()).isEqualTo(200);
        assertThat(archived.body()).contains("\"release\":1", "study-principal").doesNotContain("Walk through the Java policy");
        var second = get("/sessions/" + id + "/lesson?release=2");
        assertThat(second.statusCode()).isEqualTo(200);
        assertThat(second.body()).contains("\"release\":2", "Walk through the Java policy").doesNotContain("Repair the audit story");
        var third = get("/sessions/" + id + "/lesson?release=3");
        assertThat(third.statusCode()).isEqualTo(200);
        assertThat(third.body()).contains("\"release\":3", "Repair the audit story").doesNotContain("security-decision");
        assertThat(get("/sessions/" + id + "/lesson?release=99").statusCode()).isEqualTo(404);
        var links = learning.topicLinks(id);
        var items = jdbc.queryForList("""
                SELECT m.item_id FROM devquest.source_item_mapping m JOIN devquest.curriculum_node n ON n.id=m.node_id
                JOIN devquest.curriculum c ON c.current_revision_id=m.revision_id WHERE n.stable_id=? ORDER BY m.position
                """, UUID.class, id);
        assertThat(items.stream().map(links::get)).containsExactly(
                "study-identity", "study-credential", "study-authentication", "study-authorization", "study-access-control",
                "study-principal", "study-subject", "study-user", "study-client", "study-service", "study-resource",
                "study-resource-server", "study-authentication-server", "study-identity-provider", "study-human-to-service", "study-service-to-service");
        assertThat(links).hasSize(16);
        assertThat(get("/sessions/" + id + "/topics").statusCode()).isEqualTo(200);
        assertThat(learning.assessmentCatalog()).containsExactly(id, philosophySession(), httpAuthenticationSession(),
                statefulSession(), tokenSession(), jwtSession(), mechanismSession(), threatSession(),
                boundarySession(), servletSession(), contextSession(), providersSession(), restSession(), configSession(), pilotSession(),
                session("Session 3.1 — Identity Data Model"), session("Session 3.2 — Password Storage"),
                session("Session 3.3 — Registration API"), session("Session 3.4 — Database-Backed User Loading"),
                session("Session 3.5 — Username and Password Authentication"), session("Session 3.6 — Exception Handling and Validation"),
                session("Session 4.1 — Token Design"), session("Session 4.2 — Cryptographic Keys and Algorithms"),
                session("Session 4.3 — Access-Token Generation"), session("Session 4.4 — Access-Token Validation"),
                session("Session 4.5 — Bearer Authentication Flow"), session("Session 4.6 — Custom `OncePerRequestFilter`"),
                session("Session 4.7 — Spring Resource Server Approach"), session("Session 4.8 — Stateless Session Management"),
                session("Session 5.1 — Authorization Models"), session("Session 5.2 — Roles and Authorities in Spring Security"),
                session("Session 5.3 — Request-Level Authorization"), session("Session 5.4 — Method-Level Security"),
                session("Session 5.5 — Ownership Checks"), session("Session 5.6 — Team and Manager Policies"),
                session("Session 5.7 — Authorization Architecture"), session("Session 6.1 — Why Refresh Tokens Exist"),
                session("Session 6.2 — Refresh-Token Model"), session("Session 6.3 — Refresh Flow"),
                session("Session 6.4 — Token Rotation and Reuse Detection"), session("Session 6.5 — Logout and Revocation"), session("Session 6.6 — Multiple Devices and Session Management"), session("Session 7.1 — CORS"), session("Session 7.2 — CSRF"), session("Session 7.3 — Token Transport and Browser Storage"), session("Session 7.4 — HTTPS and Security Headers"), session("Session 7.5 — Secret and Key Management"), session("Session 7.6 — Brute Force and Abuse Protection"), session("Session 7.7 — Safe Error Handling and Validation"), session("Session 7.8 — Injection and Browser Threat Context"), session("Session 7.9 — Logging, Auditing, and Privacy"), session("Session 7.10 — Defense in Depth"), session("Session 8.1 — Security Test Strategy"), session("Session 8.2 — Authentication Unit Tests"), session("Session 8.3 — Spring Security Test"), session("Session 8.4 — MockMvc Endpoint Tests"), session("Session 8.5 — JWT Security Tests"), session("Session 8.6 — Testcontainers Integration Tests"), session("Session 8.7 — Debugging Spring Security"), session("Session 8.8 — Common Configuration Mistakes"), session("Session 9.1 — Distributed Trust Model"), session("Session 9.2 — Token Issuance and Validation"), session("Session 9.3 — RSA and JWKS"), session("Session 9.4 — Gateway Authentication"), session("Session 9.5 — Passing User Identity Between Services"), session("Session 9.6 — Service-to-Service Authentication"), session("Session 9.7 — OAuth 2.0 Foundations"), session("Session 9.8 — OpenID Connect"), session("Session 9.9 — Centralized Identity Providers"), session("Session 9.10 — Workplace Architecture Mapping"), session("Session 10.1 — Architecture Review"), session("Session 10.2 — Documentation"), session("Session 10.3 — Delivery"), session("Session 0.1 — Repository and Learning Workflow"), session("Session 0.2 — Development Environment"), session("Session 0.3 — Project Baseline"));
        var paper = get("/sessions/" + id + "/assessment");
        assertThat(paper.statusCode()).isEqualTo(200);
        assertThat(paper.body()).contains("identity-and-access-vocabulary", "\"release\":2", "\"readingRelease\":6")
                .doesNotContain("\"correct\"", "\"rubric\"", "\"reason\"", "\"feedback\"");
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Test void vocabularyDraftAndHistoryStayScopedToTheirOwnAssessment() throws Exception {
        UUID id = session("Session 1.1 — Identity and Access Vocabulary");
        UUID pilot = pilotSession();
        String before = progressSnapshot();
        var mapper = new tools.jackson.databind.ObjectMapper();
        var draft = mapper.readTree(post(id,"draft","{}").body());
        String attempt = draft.get("id").asString();
        assertThat(draft.get("paper").get("key").asString()).isEqualTo("identity-and-access-vocabulary");
        assertThat(draft.get("paper").get("release").asInt()).isEqualTo(2);
        assertThat(mapper.readTree(post(id,"draft","{}").body()).get("id").asString()).isEqualTo(attempt);
        String edit = """
                {"id":"%s","version":%d,"position":"@review","answers":[
                  {"question":"unverified-account","choices":["identified"]},
                  {"question":"sender-on-hop","choices":["dashboard"]},
                  {"question":"write-the-incident-review","choices":[],"text":"Verify each caller and compare stored scope."}]}
                """.formatted(attempt,draft.get("version").asLong());
        assertThat(submit(id,"{\"key\":\"http-401-and-403\",\"release\":1,\"answers\":[]}").statusCode()).isEqualTo(409);
        assertThat(submit(pilot,"{\"key\":\"identity-and-access-vocabulary\",\"release\":1,\"answers\":[]}").statusCode()).isEqualTo(409);
        assertThat(post(pilot,"draft/save",edit).statusCode()).isEqualTo(409);
        var checked = post(id,"draft/check/unverified-account",edit);
        assertThat(checked.statusCode()).isEqualTo(200);
        var current = mapper.readTree(checked.body());
        var resumed = mapper.readTree(get("/sessions/" + id + "/assessment/draft").body()).get("draft");
        assertThat(resumed).isEqualTo(current);
        assertThat(resumed.get("guided").get("unverified-account").get("outcome").asString()).isEqualTo("Correct");
        String submission = """
                {"id":"%s","version":%d,"rating":"Needs review"}
                """.formatted(attempt,resumed.get("version").asLong());
        var response = post(id,"draft/submit",submission);
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(post(id,"draft/submit",submission).body()).isEqualTo(response.body());
        var summary = mapper.readTree(response.body()).get("summary");
        assertThat(summary.get("guided").asInt()).isOne();
        assertThat(summary.get("correct").asInt()).isOne();
        assertThat(summary.get("rating").asString()).isEqualTo("Needs review");
        assertThat(get("/sessions/" + id + "/assessment/attempts").body()).contains(attempt);
        assertThat(get("/sessions/" + id + "/assessment/attempts/" + attempt).body()).isEqualTo(response.body());
        assertThat(get("/sessions/" + pilot + "/assessment/attempts").body()).doesNotContain(attempt);
        assertThat(get("/sessions/" + pilot + "/assessment/attempts/" + attempt).statusCode()).isEqualTo(404);
        var fresh = mapper.readTree(post(id,"draft","{}").body());
        assertThat(fresh.get("id").asString()).isNotEqualTo(attempt);
        assertThat(post(id,"draft/discard","{\"id\":\"" + fresh.get("id").asString() + "\",\"version\":0}").statusCode()).isEqualTo(200);
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Test @Transactional void failsClosedWhenBaselineIsMissing() {
        UUID id = pilotSession();
        jdbc.update("UPDATE devquest.curriculum_revision SET sha256 = repeat('0', 64)");
        assertUnavailable(id);
    }

    @Test @Transactional void failsClosedWhenHistoricalIdentityIsAmbiguous() {
        UUID id = pilotSession();
        UUID duplicate = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO devquest.curriculum_node(id, revision_id, parent_id, kind, title, position, source_line, stable_id)
                SELECT ?, revision_id, parent_id, kind, title, position + 1000, source_line, ?
                FROM devquest.curriculum_node WHERE stable_id = ?
                """, duplicate, duplicate, id);
        assertUnavailable(id);
    }

    @Test @Transactional void refusesSameTitleAfterSessionIdentityChanges() {
        UUID id = pilotSession();
        // Preserve the baseline row but model an accepted revision with a replacement session.
        UUID revision = UUID.randomUUID();
        UUID module = UUID.randomUUID();
        UUID session = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO devquest.curriculum_revision(id, curriculum_id, sha256, source_markdown)
                SELECT ?, id, repeat('1', 64), '' FROM devquest.curriculum
                """, revision);
        jdbc.update("""
                INSERT INTO devquest.curriculum_node(id, revision_id, kind, title, position, source_line, stable_id)
                VALUES (?, ?, 'MODULE', 'Module 2 — Spring Security Foundations', 1, 1, ?)
                """, module, revision, module);
        jdbc.update("""
                INSERT INTO devquest.curriculum_node(id, revision_id, parent_id, kind, title, position, source_line, stable_id)
                VALUES (?, ?, ?, 'SESSION', 'Session 2.6 — 401 and 403', 2, 2, ?)
                """, session, revision, module, session);
        jdbc.update("UPDATE devquest.curriculum SET current_revision_id = ?", revision);
        assertUnavailable(id);
        assertUnavailable(session);
        jdbc.update("UPDATE devquest.curriculum_node SET stable_id = ? WHERE id = ?", id, session);
        assertThat(learning.catalog()).containsExactly(id);
        assertThat(learning.topicLinks(id)).isEmpty();
        // A reviewed item survives a rename. An unrelated item with the old label does not inherit its link.
        UUID original = jdbc.queryForObject("SELECT item_id FROM devquest.source_item_mapping WHERE source_line=257", UUID.class);
        UUID replacement = jdbc.queryForObject("SELECT item_id FROM devquest.source_item_mapping WHERE source_line < 257 LIMIT 1", UUID.class);
        jdbc.update("""
                INSERT INTO devquest.source_item_mapping(revision_id,item_id,node_id,occurrence,source_line,label,position,initially_completed)
                VALUES (?,?,?,0,11,'Renamed explanation',0,false),(?,?,?,1,12,'Meaning of 403 Forbidden',1,false)
                """, revision, original, session, revision, replacement, session);
        assertThat(learning.topicLinks(id)).containsOnly(java.util.Map.entry(original, "study-http-401"));
    }

    @Test @Transactional void ambiguousOrMissingSourceLineIsNeverMatchedByLabel() {
        UUID id = pilotSession();
        jdbc.update("UPDATE devquest.source_item_mapping SET source_line=257 WHERE source_line=258");
        assertThat(learning.topicLinks(id)).hasSize(7).doesNotContainValue("study-http-401").doesNotContainValue("study-http-403");
    }

    @Test @Transactional void identicalLabelInAnotherSessionDoesNotAcquireLink() {
        UUID id = pilotSession();
        UUID other = session("Session 0.3 — Project Baseline");
        var baselineLinks = new java.util.HashMap<>(learning.topicLinks(other));
        assertThat(baselineLinks).hasSize(7).containsValue("study-baseline-project");
        baselineLinks.values().remove("study-baseline-project");
        jdbc.update("""
                UPDATE devquest.source_item_mapping m SET label='Meaning of 401 Unauthorized', source_line=257
                FROM devquest.curriculum_node n WHERE n.id=m.node_id AND n.stable_id=? AND m.position=0
                """, other);
        assertThat(learning.topicLinks(other)).containsExactlyInAnyOrderEntriesOf(baselineLinks)
                .doesNotContainValue("study-http-401");
        assertThat(learning.topicLinks(id)).hasSize(9);
    }

    private void assertUnavailable(UUID id) {
        assertThat(learning.catalog()).doesNotContain(id);
        assertThat(learning.lesson(id, null).getStatusCode().value()).isEqualTo(404);
    }

    private UUID pilotSession() {
        return session("Session 2.6 — 401 and 403");
    }

    private UUID philosophySession() {
        return session("Session 1.2 — Security Philosophy");
    }

    private UUID httpAuthenticationSession() {
        return session("Session 1.3 — HTTP Authentication Basics");
    }

    private UUID statefulSession() {
        return session("Session 1.4 — Stateful Authentication");
    }

    private UUID tokenSession() {
        return session("Session 1.5 — Stateless and Token-Based Authentication");
    }

    private UUID mechanismSession() {
        return session("Session 1.7 — Authentication Mechanism Comparison");
    }

    private UUID boundarySession() {
        return session("Session 2.1 — What Spring Security Does");
    }

    private UUID configSession() {
        return session("Session 2.7 — Security Configuration Principles");
    }

    private UUID restSession() {
        return session("Session 2.5 — Initial Secured REST API");
    }

    private UUID providersSession() {
        return session("Session 2.4 — Authentication Components");
    }

    private UUID contextSession() {
        return session("Session 2.3 — Security Context and Authentication Model");
    }

    private UUID servletSession() {
        return session("Session 2.2 — Servlet Filter Architecture");
    }

    private UUID threatSession() {
        return session("Session 1.8 — Common Authentication Threats");
    }

    private UUID jwtSession() {
        return session("Session 1.6 — JWT Foundations");
    }

    @ParameterizedTest
    @CsvSource({
            "Session 2.2 — Servlet Filter Architecture, servlet-filter-architecture, 2, Session 2.1 — What Spring Security Does, "
                    + "return-order, beta, servlet-filters;mvc-processing;pre-dispatch;delegating-filter;chain-proxy;security-filter-chain;"
                    + "multiple-chains;request-matching;filter-ordering;observe-chain",
            "Session 2.3 — Security Context and Authentication Model, security-context-and-authentication-model, 2, Session 2.2 — Servlet Filter Architecture, "
                    + "empty-container, beta, security-context;holder;authentication;principal;credentials;authorities;anonymous;authenticated-state;"
                    + "context-lifecycle;thread-local;safe-clearing",
            "Session 2.4 — Authentication Components, authentication-components, 2, Session 2.3 — Security Context and Authentication Model, "
                    + "api-contract, beta, authentication-manager;provider-manager;authentication-provider;multiple-mechanisms;user-details;user-details-service;"
                    + "granted-authority;password-encoder;account-status;success;failure",
            "Session 2.5 — Initial Secured REST API, initial-secured-rest-api, 2, Session 2.4 — Authentication Components, "
                    + "configured-chain, beta, add-chain;public-routes;authenticated-routes;basic-learning;call-public;call-protected-empty;"
                    + "call-protected-valid;inspect-principal;complete-flow",
            "Session 2.7 — Security Configuration Principles, security-configuration-principles, 2, Session 2.5 — Initial Secured REST API, "
                    + "lambda-scope, beta, lambda-config;matcher-order;deny-default;public-endpoints;stateless-session;csrf-defaults;"
                    + "cors-placement;debug-logging;current-apis",
            "Session 3.1 — Identity Data Model, identity-data-model, 3, Session 2.6 — 401 and 403, "
                    + "question-1, c, user-entity;role-entity;permission-entity;user-role;role-permission;unique-identifier;"
                    + "enabled-state;locked-state;audit-timestamps;database-constraints;safe-projection",
            "Session 3.2 — Password Storage, password-storage, 3, Session 3.1 — Identity Data Model, "
                    + "question-1, c, password-hashing;password-encryption;password-salts;work-factors;bcrypt;argon2;pbkdf2;"
                    + "delegating-encoder;hash-migration;password-comparison;password-logging;password-policy",
            "Session 3.3 — Registration API, registration-api, 3, Session 3.2 — Password Storage, "
                    + "question-1, a, registration-request;registration-response;class-dtos;bean-validation;email-normalization;duplicate-users;"
                    + "registration-hashing;default-role;registration-transaction;registration-controller;registration-service;registration-repository;registration-errors",
            "Session 3.4 — Database-Backed User Loading, database-backed-user-loading, 3, Session 3.3 — Registration API, "
                    + "question-1, a, custom-user-details;custom-user-service;mapped-authorities;mapped-status;username-not-found;enumeration-defense;loading-transaction",
            "Session 3.5 — Username and Password Authentication, username-and-password-authentication, 3, Session 3.4 — Database-Backed User Loading, "
                    + "question-1, a, login-request;login-response;login-token;login-manager;login-provider;login-password-check;login-account-check;"
                    + "login-success;login-failure;login-public-errors;login-audit",
            "Session 3.6 — Exception Handling and Validation, exception-handling-and-validation, 3, Session 3.5 — Username and Password Authentication, "
                    + "question-1, a, error-validation;error-duplicate;error-invalid;error-locked;error-disabled;error-advice;error-security-boundary;error-correlation;error-no-stack",
            "Session 4.1 — Token Design, token-design, 2, Session 3.6 — Exception Handling and Validation, "
                    + "question-1, c, token-purpose;token-issuer;token-audience;token-subject;token-lifetime;required-token-claims;private-token-claims;token-clock-skew;token-keys;token-revocation;document-token-boundary",
            "Session 4.2 — Cryptographic Keys and Algorithms, cryptographic-keys-and-algorithms, 2, Session 4.1 — Token Design, "
                    + "question-1, b, secret-keys;public-private-keys;hmac-overview;rsa-overview;signature-algorithm;signature-key-length;key-generation;key-storage;key-rotation;key-id;signing-encryption;trusted-algorithm",
            "Session 4.3 — Access-Token Generation, access-token-generation, 2, Session 4.2 — Cryptographic Keys and Algorithms, "
                    + "question-1, d, jwt-encoder;access-header;access-claims;access-subject;access-issued-at;access-expiry;access-issuer;access-audience;access-authorities;access-response;access-minimal;access-tests",
            "Session 4.4 — Access-Token Validation, access-token-validation, 2, Session 4.3 — Access-Token Generation, "
                    + "question-1, c, jwt-decoder;access-signature;validate-expiry;validate-not-before;validate-issuer;validate-audience;validate-required;reject-malformed;reject-signature;reject-expired;safe-access-errors;validator-composition",
            "Session 4.5 — Bearer Authentication Flow, bearer-authentication-flow, 2, Session 4.4 — Access-Token Validation, "
                    + "question-1, a, bearer-header;extract-bearer-header;missing-bearer-header;wrong-bearer-scheme;empty-bearer-value;validate-bearer-evidence;create-bearer-identity;bearer-authority-mapping;bearer-context;bearer-controller;bearer-cleanup",
            "Session 4.6 — Custom `OncePerRequestFilter`, custom-once-per-request-filter, 2, Session 4.5 — Bearer Authentication Flow, "
                    + "question-1, c, once-filter-purpose;once-filter-guarantees;once-filter-skip;once-filter-extract;once-filter-validate;once-filter-user;once-filter-authentication;once-filter-context;once-filter-chain;once-filter-double;once-filter-failure;once-filter-order;once-filter-risk",
            "Session 4.7 — Spring Resource Server Approach, spring-resource-server-approach, 2, Session 4.6 — Custom `OncePerRequestFilter`, "
                    + "question-1, b, resource-starter;resource-decoder;resource-bearer-chain;resource-converter;resource-authority;resource-errors;resource-validators;resource-comparison;resource-defaults;resource-reuse",
            "Session 4.8 — Stateless Session Management, stateless-session-management, 2, Session 4.7 — Spring Resource Server Approach, "
                    + "question-1, a, stateless-policy;stateless-request-auth;stateless-context;stateless-database;stateless-refresh;stateless-logout;stateless-revocation;stateless-cache",
            "Session 5.1 — Authorization Models, authorization-models, 2, Session 4.8 — Stateless Session Management, "
                    + "question-1, b, authz-rbac;authz-permission;authz-owner;authz-team;authz-abac;authz-decision;authz-enforcement;authz-least;authz-default;authz-explosion;authz-naming",
            "Session 5.2 — Roles and Authorities in Spring Security, roles-and-authorities-in-spring-security, 2, Session 5.1 — Authorization Models, "
                    + "question-1, b, spring-granted-authority;spring-role-prefix;spring-has-role;spring-has-authority;spring-role-permissions;spring-jwt-grants;spring-db-grants;spring-authority-names",
            "Session 5.3 — Request-Level Authorization, request-level-authorization, 2, Session 5.2 — Roles and Authorities in Spring Security, "
                    + "question-1, c, request-matchers;request-method;request-public;request-authenticated;request-manager;request-admin;request-order;request-fallback;request-testing",
            "Session 5.4 — Method-Level Security, method-level-security, 2, Session 5.3 — Request-Level Authorization, "
                    + "question-1, d, method-enable;method-pre;method-post;method-parameters;method-return;method-service;method-controller;method-scattering",
            "Session 5.5 — Ownership Checks, ownership-checks, 2, Session 5.4 — Method-Level Security, "
                    + "question-1, a, owner-principal;owner-record;owner-policy;owner-idor;owner-read;owner-update;owner-delete;owner-admin;owner-client;owner-enforcement;owner-response",
            "Session 5.6 — Team and Manager Policies, team-and-manager-policies, 2, Session 5.5 — Ownership Checks, "
                    + "question-1, c, team-membership;team-manager;team-manager-read;team-owner-read;team-admin-read;team-membership-change;team-stale;team-central-policy;team-combinations",
            "Session 5.7 — Authorization Architecture, authorization-architecture, 2, Session 5.6 — Team and Manager Policies, "
                    + "question-1, b, arch-policy;arch-manager;arch-evaluator;arch-domain;arch-duplication;arch-ui;arch-gateway;arch-audit",
            "Session 6.1 — Why Refresh Tokens Exist, why-refresh-tokens-exist, 2, Session 5.7 — Authorization Architecture, "
                    + "question-1, b, refresh-short-access;refresh-login-session;refresh-compromise-window;refresh-privilege;refresh-high-value;refresh-client-types;refresh-unnecessary",
            "Session 6.2 — Refresh-Token Model, refresh-token-model, 2, Session 6.1 — Why Refresh Tokens Exist, "
                    + "question-1, c, model-opaque;model-entropy;model-hash;model-entity;model-user;model-device;model-created;model-expiry;model-revoked;model-replacement;model-indexes;model-cleanup",
            "Session 6.3 — Refresh Flow, refresh-flow, 2, Session 6.2 — Refresh-Token Model, "
                    + "question-1, c, flow-request;flow-lookup;flow-compare;flow-expiry;flow-revocation;flow-user;flow-access;flow-refresh;flow-atomic;flow-response;flow-transaction",
            "Session 6.4 — Token Rotation and Reuse Detection, token-rotation-and-reuse-detection, 2, Session 6.3 — Refresh Flow, "
                    + "question-1, d, rotation-once;rotation-change;rotation-family;rotation-retired;rotation-reuse;rotation-theft;rotation-family-stop;rotation-races;rotation-concurrent;rotation-false-positive",
            "Session 6.5 — Logout and Revocation, logout-and-revocation, 2, Session 6.4 — Token Rotation and Reuse Detection, "
                    + "question-1, a, logout-session;logout-stateless;logout-refresh;logout-lifetime;logout-denylist;logout-tradeoffs;logout-one-device;logout-all-devices;logout-disable;logout-password",
            "Session 6.6 — Multiple Devices and Session Management, device-session-management, 2, Session 6.5 — Logout and Revocation, "
                    + "question-1, c, device-grant;device-label;device-list;device-revoke;device-cap;device-signals;device-privacy;device-audit",
            "Session 7.1 — CORS, cors, 2, Session 6.6 — Multiple Devices and Session Management, "
                    + "question-1, c, cors-origin;cors-sharing;cors-boundaries;cors-simple;cors-preflight;cors-origins;cors-methods;cors-headers;cors-credentials;cors-wildcards;cors-environments;cors-order",
            "Session 7.2 — CSRF, csrf, 2, Session 7.1 — CORS, "
                    + "question-1, b, csrf-model;csrf-ambient;csrf-session;csrf-cookie-token;csrf-bearer;csrf-disable;csrf-synchronizer;csrf-samesite;csrf-double-submit;csrf-policy",
            "Session 7.3 — Token Transport and Browser Storage, token-transport-and-browser-storage, 2, Session 7.2 — CSRF, "
                    + "question-1, b, transport-header;transport-http-only;transport-local;transport-session;transport-script;transport-csrf;transport-clients;transport-bff;transport-choice",
            "Session 7.4 — HTTPS and Security Headers, https-and-security-headers, 2, Session 7.3 — Token Transport and Browser Storage, "
                    + "question-1, b, tls-purpose;production-https;edge-proxy;edge-forwarded;hsts-clock;declared-types;source-policy;frame-policy;referrer-policy;cache-scope;cookie-attributes",
            "Session 7.5 — Secret and Key Management, secret-and-key-management, 2, Session 7.4 — HTTPS and Security Headers, "
                    + "question-1, d, no-source-secrets;process-env;config-boundary;runtime-manager;private-custody;key-rotation;environment-isolation;git-exposure;repository-scanning;git-ignore;operational-controls",
            "Session 7.6 — Brute Force and Abuse Protection, brute-force-and-abuse-protection, 2, Session 7.5 — Secret and Key Management, "
                    + "question-1, d, login-budget;source-budgets;account-budgets;distributed-signals;lockout-policy;timed-recovery;bounded-delay;challenge-tradeoffs;stuffing-defense;login-telemetry;retry-response",
            "Session 7.7 — Safe Error Handling and Validation, safe-error-handling-and-validation, 2, Session 7.6 — Brute Force and Abuse Protection, "
                    + "question-1, d, bean-validation;normalize-input;mass-assignment;safe-authentication;safe-authorization;trace-exposure;correlation-id;error-schema;enumeration-resistance;secure-failure",
            "Session 7.8 — Injection and Browser Threat Context, injection-and-browser-threat-context, 2, Session 7.7 — Safe Error Handling and Validation, "
                    + "question-1, a, sql-boundary;bound-parameters;jpa-query-policy;native-query-policy;browser-script-boundary;output-encoding;stored-source-data;html-response;upload-policy",
            "'Session 7.9 — Logging, Auditing, and Privacy', logging-auditing-and-privacy, 2, Session 7.8 — Injection and Browser Threat Context, "
                    + "question-1, a, auth-success;auth-failure;access-denial;refresh-outcome;admin-outcome;password-exclusion;token-exclusion;privacy-minimum;record-integrity;audit-correlation;retention-policy;audit-vs-debug",
            "Session 7.10 — Defense in Depth, defense-in-depth, 2, 'Session 7.9 — Logging, Auditing, and Privacy', "
                    + "question-1, a, deny-default;independent-layers;database-invariants;domain-authorization;gateway-boundary;network-boundary;monitoring-signals;incident-handling;dependency-updates;vulnerability-triage;security-checklist",
            "Session 8.1 — Security Test Strategy, security-test-strategy, 2, Session 7.10 — Defense in Depth, "
                    + "question-1, b, test-unit;test-slice;test-mockmvc;test-integration;test-e2e;test-positive;test-negative;test-abuse-case;test-data",
            "Session 8.2 — Authentication Unit Tests, authentication-unit-tests, 2, Session 8.1 — Security Test Strategy, "
                    + "question-1, c, unit-registration;unit-hash;unit-login;unit-lock;unit-disable;unit-generation;unit-validation;unit-refresh;unit-rotation;unit-reuse",
            "Session 8.3 — Spring Security Test, spring-security-test, 2, Session 8.2 — Authentication Unit Tests, "
                    + "question-1, d, test-support;test-mock-user;test-factory;test-authenticated;test-anonymous;test-authorities;test-csrf;test-realistic",
            "Session 8.4 — MockMvc Endpoint Tests, mockmvc-endpoint-tests, 2, Session 8.3 — Spring Security Test, "
                    + "question-1, a, mvc-public;mvc-protected;mvc-401;mvc-403;mvc-roles;mvc-permission;mvc-owner;mvc-manager;mvc-admin;mvc-errors",
            "Session 8.5 — JWT Security Tests, jwt-security-tests, 2, Session 8.4 — MockMvc Endpoint Tests, "
                    + "question-1, b, jwt-missing;jwt-scheme;jwt-malformed;jwt-signature;jwt-expired;jwt-not-before;jwt-issuer;jwt-audience;jwt-required;jwt-authority;jwt-valid",
            "Session 8.6 — Testcontainers Integration Tests, testcontainers-integration-tests, 2, Session 8.5 — JWT Security Tests, "
                    + "question-1, c, tc-postgres;tc-properties;tc-migration;tc-repository;tc-registration;tc-login;tc-protected;tc-refresh;tc-isolation;tc-ci",
            "Session 8.7 — Debugging Spring Security, debugging-spring-security, 2, Session 8.6 — Testcontainers Integration Tests, "
                    + "question-1, c, debug-logging;debug-chain-log;debug-active-chain;debug-authentication;debug-authorities;debug-auth-failure;debug-access-denial;debug-matcher-order;debug-filter-order;debug-cors;debug-csrf;debug-safe-logs",
            "Session 8.8 — Common Configuration Mistakes, common-configuration-mistakes, 2, Session 8.7 — Debugging Spring Security, "
                    + "question-1, d, cfg-fallback;cfg-match-order;cfg-role-prefix;cfg-filter-position;cfg-context-missing;cfg-context-validation;cfg-password;cfg-key;cfg-csrf;cfg-cors;cfg-status;cfg-jwt",
            "Session 9.1 — Distributed Trust Model, distributed-trust-model, 3, Session 8.8 — Common Configuration Mistakes, "
                    + "question-1, b, trust-auth-service;trust-resource;trust-gateway;trust-idp;trust-client;trust-boundaries;trust-issuer;trust-consumer;trust-policy;trust-failures;trust-network",
            "Session 9.2 — Token Issuance and Validation, token-issuance-and-validation, 3, Session 9.1 — Distributed Trust Model, "
                    + "question-1, c, issue-service;issue-consumers;issue-hmac;issue-shared-risk;issue-asymmetric;issue-private;issue-public;issue-distribution;issue-rotation;issue-audience;issue-issuer",
            "Session 9.3 — RSA and JWKS, rsa-and-jwks, 3, Session 9.2 — Token Issuance and Validation, "
                    + "question-1, d, jw-rsa;jw-sign;jw-verify;jw-jwk;jw-set;jw-endpoint;jw-kid;jw-cache;jw-rotation;jw-unknown;jw-availability",
            "Session 9.4 — Gateway Authentication, gateway-authentication, 3, Session 9.3 — RSA and JWKS, "
                    + "question-1, a, edge-authn;edge-authz;edge-resource;edge-layers;edge-relay;edge-enrich;edge-spoof;edge-network;edge-remove;edge-header-trust;edge-outage",
            "Session 9.5 — Passing User Identity Between Services, passing-user-identity-between-services, 3, Session 9.4 — Gateway Authentication, "
                    + "question-1, b, prop-forward;prop-exchange;prop-internal;prop-signed;prop-correlation;prop-actor;prop-audience;prop-scope;prop-privacy",
            "Session 9.6 — Service-to-Service Authentication, service-to-service-authentication, 3, Session 9.5 — Passing User Identity Between Services, "
                    + "question-1, c, svc-machine;svc-client-credentials;svc-account;svc-api-key;svc-mtls;svc-signed;svc-workload;svc-rotation;svc-permissions;svc-user-context",
            "Session 9.7 — OAuth 2.0 Foundations, oauth-2-0-foundations, 3, Session 9.6 — Service-to-Service Authentication, "
                    + "question-1, d, oauth-owner;oauth-client;oauth-auth-server;oauth-resource-server;oauth-access;oauth-refresh;oauth-code;oauth-pkce;oauth-client-grant;oauth-scope;oauth-consent;oauth-token-endpoint;oauth-authorization-endpoint;oauth-framework;oauth-format",
            "Session 9.8 — OpenID Connect, openid-connect, 3, Session 9.7 — OAuth 2.0 Foundations, "
                    + "question-1, a, oidc-layer;oidc-id;oidc-access;oidc-userinfo;oidc-authz;oidc-scopes;oidc-claims;oidc-nonce;oidc-discovery;oidc-format",
            "Session 9.9 — Centralized Identity Providers, centralized-identity-providers, 3, Session 9.8 — OpenID Connect, "
                    + "question-1, b, idp-keycloak;idp-managed;idp-build-buy;idp-lifecycle;idp-password;idp-mfa;idp-federation;idp-social;idp-admin;idp-patching;idp-build-boundary",
            "Session 9.10 — Workplace Architecture Mapping, workplace-architecture-mapping, 3, Session 9.9 — Centralized Identity Providers, "
                    + "question-1, c, map-external;map-issuer;map-validator;map-policy;map-headers;map-gateway;map-resources;map-keys;map-failure;map-safe",
            "Session 10.1 — Architecture Review, architecture-review, 1, Session 9.10 — Workplace Architecture Mapping, "
                    + "question-1, a, review-trust;review-authentication;review-authorization;review-lifetime;review-refresh;review-secrets;review-logs;review-failure;review-tests;review-dependencies",
            "Session 10.2 — Documentation, documentation, 1, Session 10.1 — Architecture Review, "
                    + "question-1, a, docs-readme;docs-architecture;docs-flow;docs-api;docs-decisions;docs-threats;docs-setup;docs-tests;docs-limits;docs-future",
            "Session 10.3 — Delivery, delivery, 1, Session 10.2 — Documentation, "
                    + "question-1, a, deliver-compose;deliver-env;deliver-migrate;deliver-ci;deliver-tests;deliver-secrets;deliver-generated;deliver-tag;deliver-technical;deliver-interview",
            "Session 0.1 — Repository and Learning Workflow, repository-and-learning-workflow, 2, Session 10.3 — Delivery, "
                    + "question-1, c, setup-repository;setup-readme;setup-roadmap;setup-template;setup-architecture;setup-commits;setup-module-tags;setup-notes",
            "Session 0.2 — Development Environment, development-environment, 3, Session 0.1 — Repository and Learning Workflow, "
                    + "driver-observation, c, environment-java;environment-boot;environment-maven;environment-idea;environment-postgresql;environment-datagrip;environment-lombok;environment-validation;environment-security;environment-jpa;environment-tests;environment-testcontainers",
            "Session 0.3 — Project Baseline, project-baseline, 2, Session 0.2 — Development Environment, "
                    + "question-1, b, baseline-project;baseline-startup;baseline-connection;baseline-health;baseline-test;baseline-versions;baseline-managed-security"
    })
    void servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(String title, String key, int readingRelease, String otherTitle,
            String question, String option, String anchors) throws Exception {
        UUID id = session(title);
        UUID other = session(otherTitle);
        String before = progressSnapshot();
        var reading = get("/sessions/" + id + "/lesson");
        assertThat(reading.statusCode()).isEqualTo(200);
        assertThat(reading.body()).contains("\"key\":\"" + key + "\"", "\"release\":" + readingRelease);
        var orderedItems = jdbc.queryForList("""
                SELECT m.item_id FROM devquest.source_item_mapping m JOIN devquest.curriculum_node n ON n.id=m.node_id
                JOIN devquest.curriculum c ON c.current_revision_id=m.revision_id WHERE n.stable_id=? ORDER BY m.position
                """, UUID.class, id);
        var links = learning.topicLinks(id);
        assertThat(orderedItems.stream().map(links::get)).containsExactly(
                Arrays.stream(anchors.split(";")).map(anchor -> "study-" + anchor).toArray(String[]::new));
        var paper = get("/sessions/" + id + "/assessment");
        assertThat(paper.statusCode()).isEqualTo(200);
        int pinnedReading = Set.of("identity-data-model", "password-storage", "registration-api",
                "database-backed-user-loading", "username-and-password-authentication", "exception-handling-and-validation").contains(key) ? 2
                : (Set.of("development-environment", "repository-and-learning-workflow", "project-baseline",
                "http-authentication-basics", "stateful-authentication", "stateless-and-token-based-authentication",
                "jwt-foundations", "authentication-mechanism-comparison", "common-authentication-threats",
                "what-spring-security-does", "servlet-filter-architecture", "security-context-and-authentication-model",
                "authentication-components", "initial-secured-rest-api", "security-configuration-principles", "request-level-authorization", "authorization-models",
                "roles-and-authorities-in-spring-security", "method-level-security", "ownership-checks", "team-and-manager-policies", "authorization-architecture", "refresh-flow", "why-refresh-tokens-exist", "refresh-token-model", "token-rotation-and-reuse-detection", "logout-and-revocation", "device-session-management", "cors", "csrf", "token-transport-and-browser-storage", "https-and-security-headers", "secret-and-key-management", "brute-force-and-abuse-protection", "safe-error-handling-and-validation", "injection-and-browser-threat-context", "logging-auditing-and-privacy", "defense-in-depth", "debugging-spring-security", "security-test-strategy", "authentication-unit-tests", "spring-security-test", "mockmvc-endpoint-tests", "jwt-security-tests", "testcontainers-integration-tests", "common-configuration-mistakes", "distributed-trust-model", "token-issuance-and-validation", "rsa-and-jwks", "gateway-authentication", "passing-user-identity-between-services", "service-to-service-authentication", "oauth-2-0-foundations", "openid-connect", "centralized-identity-providers", "workplace-architecture-mapping", "access-token-validation", "stateless-session-management", "spring-resource-server-approach", "custom-once-per-request-filter", "bearer-authentication-flow", "access-token-generation", "cryptographic-keys-and-algorithms", "token-design")
                .contains(key) ? readingRelease : 1);
        assertThat(paper.body()).contains("\"readingRelease\":" + pinnedReading)
                .doesNotContain("\"correct\"", "\"reason\"", "\"rubric\"", "\"feedback\"");

        var mapper = new tools.jackson.databind.ObjectMapper();
        var otherDraftBefore = get("/sessions/" + other + "/assessment/draft");
        // A failed assertion can leave a guided answer locked in the dedicated test database.
        var previous = mapper.readTree(get("/sessions/" + id + "/assessment/draft").body()).get("draft");
        if (!previous.isNull()) {
            String revision = "{\"id\":\"%s\",\"version\":%d}"
                    .formatted(previous.get("id").asString(), previous.get("version").asLong());
            assertThat(post(id, "draft/discard", revision).statusCode()).isEqualTo(200);
        }
        var draft = mapper.readTree(post(id, "draft", "{}").body());
        String attempt = draft.get("id").asString();
        assertThat(draft.get("paper").get("key").asString()).isEqualTo(key);
        String edit = """
                {"id":"%s","version":%d,"position":"@review","answers":[{"question":"%s","choices":["%s"]}]}
                """.formatted(attempt, draft.get("version").asLong(), question, option);
        var foreign = post(other, "draft/check/" + question, edit);
        assertThat(foreign.statusCode()).isBetween(400, 499);
        var check = post(id, "draft/check/" + question, edit);
        assertThat(check.statusCode()).isEqualTo(200);
        var saved = mapper.readTree(check.body());
        assertThat(check.body()).contains("\"outcome\":\"Correct\"");
        assertThat(mapper.readTree(get("/sessions/" + id + "/assessment/draft").body()).get("draft")).isEqualTo(saved);
        var submitted = post(id, "draft/submit", "{\"id\":\"" + attempt + "\",\"version\":" + saved.get("version").asLong() + "}");
        assertThat(submitted.statusCode()).isEqualTo(200);
        assertThat(mapper.readTree(submitted.body()).get("summary").get("guided").asInt()).isOne();
        assertThat(get("/sessions/" + id + "/assessment/attempts").body()).contains(attempt);
        assertThat(get("/sessions/" + id + "/assessment/attempts/" + attempt).body()).isEqualTo(submitted.body());
        assertThat(get("/sessions/" + other + "/assessment/attempts/" + attempt).statusCode()).isEqualTo(404);
        assertThat(get("/sessions/" + other + "/assessment/draft").body()).isEqualTo(otherDraftBefore.body());
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    @Test void servesHttpTheaterLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.3 — HTTP Authentication Basics", "http-authentication-basics", 3,
                "Session 1.4 — Stateful Authentication", "pair-the-exchange", "beta",
                "request-and-response;authentication-headers;authorization-header;www-authenticate;"
                        + "basic-auth;bearer-auth;cookie-credentials;login-body;https-boundary;http-statuses;challenge-or-denial");
    }

    @Test void servesChronographLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.4 — Stateful Authentication", "stateful-authentication", 3,
                "Session 1.3 — HTTP Authentication Basics", "where-authentication-lives", "gamma",
                "server-side-state;session-identifiers;session-cookies;session-creation;"
                        + "session-lookup;session-expiration;session-invalidation;session-logout;shared-session-storage;session-fixation;"
                        + "session-theft;cookie-attributes;cookie-httponly;cookie-secure;cookie-samesite");
    }

    @Test void servesCredentialJourneysLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.5 — Stateless and Token-Based Authentication", "stateless-and-token-based-authentication", 2,
                "Session 1.6 — JWT Foundations", "independent-request", "beta",
                "stateless-request;opaque;self-contained;access;refresh;issuance;validation;expiration;revocation;rotation;replay;introspection;state-boundaries");
    }

    @Test void servesJwtBenchLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.6 — JWT Foundations", "jwt-foundations", 2, "Session 1.5 — Stateless and Token-Based Authentication",
                "envelope-inspection", "delta", "jwt-header;jwt-payload;jwt-signature;claims;registered-claims;subject;issued-at;expires;"
                        + "not-before;issuer;audience;signing-and-encryption;payload-readability;symmetric;asymmetric;algorithm;invalid-signature;"
                        + "expired;algorithm-confusion;jwt-or-session");
    }

    @Test void servesMechanismStudioLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.7 — Authentication Mechanism Comparison", "authentication-mechanism-comparison", 2,
                "Session 1.8 — Common Authentication Threats", "session-reference", "beta",
                "server-sessions;opaque-access;jwt-access;api-keys;mutual-tls;identity-providers;revoke;scaling;storage;client-context;choose-mechanism");
    }

    @Test void servesIncidentDeskLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 1.8 — Common Authentication Threats", "common-authentication-threats", 2,
                "Session 1.7 — Authentication Mechanism Comparison", "exposure-triage", "beta",
                "credential-theft;password-reuse;brute-force;stuffing;token-leakage;replay;fixation;hijacking;"
                        + "enumeration;logging;expiration;missing-revocation;broken-flow");
    }

    @Test void servesExecutionBoundaryLinksAndIsolatesItsAssessmentHistory() throws Exception {
        servesBatchTopicsAndKeepsDraftsAndAttemptsSessionScoped(
                "Session 2.1 — What Spring Security Does", "what-spring-security-does", 2, "Session 1.8 — Common Authentication Threats",
                "verified-caller", "beta", "authentication-support;authorization-support;common-protection;servlet-integration;"
                        + "before-controller;business-rules;framework-protocol");
    }

    @Test void servesPhilosophyLinksAndIsolatesItsAssessmentHistory() throws Exception {
        UUID id = philosophySession();
        UUID other = session("Session 1.1 — Identity and Access Vocabulary");
        String before = progressSnapshot();
        var reading = get("/sessions/" + id + "/lesson");
        assertThat(reading.statusCode()).isEqualTo(200);
        assertThat(reading.body()).contains("\"key\":\"security-philosophy\"", "\"release\":3", "ExportReadPolicy", "shape-export-perimeter", "verify-export-perimeter");
        var previous = get("/sessions/" + id + "/lesson?release=2");
        assertThat(previous.statusCode()).isEqualTo(200);
        assertThat(previous.body()).contains("build-export-grants", "review-export-release").doesNotContain("shape-export-perimeter");
        var archive = get("/sessions/" + id + "/lesson?release=1");
        assertThat(archive.statusCode()).isEqualTo(200);
        assertThat(archive.body()).contains("\"release\":1", "study-policy-enforcement").doesNotContain("trace-export-enforcement");
        var links = learning.topicLinks(id);
        var ordered = jdbc.queryForList("""
                SELECT m.item_id FROM devquest.source_item_mapping m JOIN devquest.curriculum_node n ON n.id=m.node_id
                JOIN devquest.curriculum c ON c.current_revision_id=m.revision_id WHERE n.stable_id=? ORDER BY m.position
                """, UUID.class, id);
        assertThat(ordered.stream().map(links::get)).containsExactly("study-assets", "study-trust-boundaries",
                "study-threat-modeling", "study-attack-surface", "study-least-privilege", "study-deny-by-default",
                "study-secure-defaults", "study-defense-in-depth", "study-secure-failure", "study-authentication-and-trust",
                "study-authentication-and-policy", "study-policy-enforcement");
        var mapper = new tools.jackson.databind.ObjectMapper();
        var paper = get("/sessions/" + id + "/assessment");
        assertThat(paper.statusCode()).isEqualTo(200);
        assertThat(paper.body()).contains("\"readingRelease\":3").doesNotContain("\"correct\"", "\"reason\"", "\"rubric\"");
        var draft = mapper.readTree(post(id,"draft","{}").body());
        String attempt = draft.get("id").asString();
        assertThat(draft.get("paper").get("key").asString()).isEqualTo("security-philosophy");
        String edit = """
                {"id":"%s","version":%d,"position":"@review","answers":[
                  {"question":"asset-in-the-status","choices":["protect"]},
                  {"question":"boundary-evidence","choices":["verified"]}]}
                """.formatted(attempt,draft.get("version").asLong());
        var check = post(id,"draft/check/asset-in-the-status",edit);
        assertThat(check.statusCode()).isEqualTo(200);
        var saved = mapper.readTree(check.body());
        assertThat(mapper.readTree(get("/sessions/" + id + "/assessment/draft").body()).get("draft")).isEqualTo(saved);
        String submit = "{\"id\":\"" + attempt + "\",\"version\":" + saved.get("version").asLong() + "}";
        var submitted = post(id,"draft/submit",submit);
        assertThat(submitted.statusCode()).isEqualTo(200);
        var summary = mapper.readTree(submitted.body()).get("summary");
        assertThat(summary.get("guided").asInt()).isOne();
        assertThat(summary.get("correct").asInt()).isOne();
        assertThat(get("/sessions/" + id + "/assessment/attempts").body()).contains(attempt);
        assertThat(get("/sessions/" + other + "/assessment/attempts/" + attempt).statusCode()).isEqualTo(404);
        assertThat(get("/sessions/" + pilotSession() + "/assessment/attempts/" + attempt).statusCode()).isEqualTo(404);
        assertThat(progressSnapshot()).isEqualTo(before);
    }

    private UUID session(String title) {
        return curriculum.sections("SESSION").stream().filter(node -> node.getTitle().equals(title))
                .findFirst().orElseThrow().getId();
    }

    private HttpResponse<String> get(String path) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(
                URI.create("http://127.0.0.1:" + port + "/api/learning" + path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test void readsAllInteractiveReleasesAndRejectsInvalidMissionMutations() throws Exception {
        var catalog = new tools.jackson.databind.ObjectMapper().readTree(get("/catalog").body());
        assertThat(catalog.size()).isEqualTo(76);
        for (var id : catalog) {
            var lesson = readResponse(get("/sessions/" + id.asString() + "/lesson"), 200);
            var snapshot = readResponse(get(missionPath(UUID.fromString(id.asString()), lesson.get("release").asInt())), 200);
            assertThat(snapshot.get("missions").isObject()).isTrue();
        }
        var vocabulary = session("Session 1.1 — Identity and Access Vocabulary");
        assertThat(get(missionPath(vocabulary, 4)).statusCode()).isEqualTo(404);
        assertThat(get(missionPath(vocabulary, 999)).statusCode()).isEqualTo(404);
        assertThat(get(missionPath(UUID.randomUUID(), 5)).statusCode()).isEqualTo(404);
        var path = missionPath(vocabulary, 5);
        var before = readResponse(get(path), 200);
        for (var body : List.of(
                missionSave(before, "absent-mission", "COMPLETED"),
                missionSave(before, "verify-evidence", "NOT_EXPLORED"),
                missionSave(before, "verify-evidence", "IN_PROGRESS").replace(
                        "\"resumeMission\":\"verify-evidence\"", "\"resumeMission\":\"inspect-context\""),
                "{\"missions\":{},\"resumeMission\":null}",
                missionSave(before, "verify-evidence", "COMPLETED").replace("\"COMPLETED\"", "null"))) {
            assertThat(sendMission(path, "PUT", body).statusCode()).isEqualTo(400);
        }
        assertThat(readResponse(get(path), 200)).isEqualTo(before);
    }

    @Test void mergesConcurrentMissionAdvancesAndMakesResetAnIdempotentBarrier() throws Exception {
        var path = missionPath(session("Session 1.1 — Identity and Access Vocabulary"), 5);
        var otherPath = missionPath(pilotSession(), 5);
        var otherBefore = readResponse(get(otherPath), 200);
        var roadmap = progressSnapshot();
        var base = readResponse(get(path), 200);
        var empty = readResponse(sendMission(path + "/reset", "POST", missionReset(base, UUID.randomUUID())), 200);
        assertThat(empty.get("missions").size()).isZero();
        var started = readResponse(sendMission(path, "PUT", missionSave(empty, "verify-evidence", "IN_PROGRESS")), 200);
        assertThat(started.get("missions").get("verify-evidence").asString()).isEqualTo("IN_PROGRESS");
        assertThat(started.get("updatedAt").isNull()).isFalse();

        var firstBody = missionSave(started, "verify-evidence", "COMPLETED");
        var secondBody = missionSave(started, "inspect-context", "COMPLETED");
        var client = HttpClient.newHttpClient();
        var first = client.sendAsync(missionRequest(path, "PUT", firstBody), HttpResponse.BodyHandlers.ofString());
        var second = client.sendAsync(missionRequest(path, "PUT", secondBody), HttpResponse.BodyHandlers.ofString());
        var firstResult = readResponse(first.get(), 200);
        var secondResult = readResponse(second.get(), 200);
        var saved = readResponse(get(path), 200);
        assertThat(saved.get("missions").get("verify-evidence").asString()).isEqualTo("COMPLETED");
        assertThat(saved.get("missions").get("inspect-context").asString()).isEqualTo("COMPLETED");
        var firstCommit = firstResult.get("version").asLong() < secondResult.get("version").asLong()
                ? firstResult : secondResult;
        assertThat(saved.get("resumeMission")).isEqualTo(firstCommit.get("resumeMission"));
        assertThat(readResponse(sendMission(path, "PUT", firstBody), 200)).isEqualTo(saved);
        assertThat(readResponse(sendMission(path, "PUT", secondBody), 200)).isEqualTo(saved);
        var older = readResponse(sendMission(path, "PUT", missionSave(started, "verify-evidence", "IN_PROGRESS")), 200);
        assertThat(older).isEqualTo(saved);
        assertThat(readResponse(sendMission(path + "/reset", "POST", missionReset(started, UUID.randomUUID())), 409))
                .isEqualTo(saved);

        String resetRequest = missionReset(saved, UUID.randomUUID());
        var reset = readResponse(sendMission(path + "/reset", "POST", resetRequest), 200);
        assertThat(reset.get("generation").asLong()).isEqualTo(saved.get("generation").asLong() + 1);
        assertThat(reset.get("missions").size()).isZero();
        assertThat(reset.get("resumeMission").isNull()).isTrue();
        assertThat(readResponse(sendMission(path, "PUT", secondBody), 409)).isEqualTo(reset);
        var newProgress = readResponse(sendMission(path, "PUT", missionSave(reset, "inspect-context", "IN_PROGRESS")), 200);
        assertThat(readResponse(sendMission(path + "/reset", "POST", resetRequest), 200)).isEqualTo(newProgress);

        var pendingBody = missionSave(newProgress, "inspect-context", "COMPLETED");
        var concurrentSave = client.sendAsync(missionRequest(path, "PUT", pendingBody), HttpResponse.BodyHandlers.ofString());
        var concurrentReset = client.sendAsync(missionRequest(path + "/reset", "POST",
                missionReset(newProgress, UUID.randomUUID())), HttpResponse.BodyHandlers.ofString());
        var saveResponse = concurrentSave.get();
        var resetResponse = concurrentReset.get();
        var afterRace = readResponse(get(path), 200);
        if (resetResponse.statusCode() == 200) {
            assertThat(readResponse(saveResponse, 409)).isEqualTo(afterRace);
            assertThat(afterRace.get("missions").size()).isZero();
        } else {
            assertThat(readResponse(resetResponse, 409)).isEqualTo(readResponse(saveResponse, 200));
            assertThat(afterRace.get("missions").get("inspect-context").asString()).isEqualTo("COMPLETED");
        }
        assertThat(readResponse(get(otherPath), 200)).isEqualTo(otherBefore);
        assertThat(progressSnapshot()).isEqualTo(roadmap);
    }

    private static String missionPath(UUID session, int release) {
        return "/sessions/" + session + "/lesson/" + release + "/mission-progress";
    }

    @Test @Transactional void storesTheSameMissionInDifferentReleaseScopesIndependently() {
        var id = "verify-evidence";
        var oldRelease = new ReadingProgress.Scope("mission-scope-test", 1, Set.of(id));
        var newRelease = new ReadingProgress.Scope(oldRelease.getKey(), 2, Set.of(id));
        var completed = new ReadingProgressController.Save(0L, 0L, Map.of(id, ReadingProgress.State.COMPLETED), id);
        var earlier = readingProgress.save(oldRelease, completed).getSnapshot();
        assertThat(readingProgress.get(newRelease).getMissions()).isEmpty();
        var later = readingProgress.save(newRelease, completed).getSnapshot();
        assertThat(earlier.getCompletedCount()).isEqualTo(1);
        assertThat(later.getCompletedCount()).isEqualTo(1);
        assertThat(readingProgress.reset(oldRelease,
                new ReadingProgressController.Reset(earlier.getGeneration(), earlier.getVersion(), UUID.randomUUID()))
                .getSnapshot().getMissions()).isEmpty();
        assertThat(readingProgress.get(newRelease)).isEqualTo(later);
    }

    private static tools.jackson.databind.JsonNode readResponse(HttpResponse<String> response, int expected) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(expected);
        return new tools.jackson.databind.ObjectMapper().readTree(response.body());
    }

    private static String missionSave(tools.jackson.databind.JsonNode snapshot, String mission, String state) {
        return """
                {"generation":%d,"version":%d,"missions":{"%s":"%s"},"resumeMission":"%s"}
                """.formatted(snapshot.get("generation").asLong(), snapshot.get("version").asLong(), mission, state, mission);
    }

    private static String missionReset(tools.jackson.databind.JsonNode snapshot, UUID id) {
        return """
                {"generation":%d,"version":%d,"operationId":"%s"}
                """.formatted(snapshot.get("generation").asLong(), snapshot.get("version").asLong(), id);
    }

    private HttpResponse<String> sendMission(String path, String method, String payload) throws Exception {
        return HttpClient.newHttpClient().send(missionRequest(path, method, payload), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest missionRequest(String path, String method, String payload) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/learning" + path))
                .header("Content-Type", "application/json").header("X-DevQuest-Request", "1")
                .method(method, HttpRequest.BodyPublishers.ofString(payload)).build();
    }

    private String progressSnapshot() {
        return jdbc.queryForObject("""
                SELECT jsonb_build_array(
                    (SELECT jsonb_agg(to_jsonb(p) ORDER BY item_id) FROM devquest.item_progress p),
                    (SELECT jsonb_agg(to_jsonb(e) ORDER BY id) FROM devquest.progress_event e)
                )::text
                """, String.class);
    }
}
