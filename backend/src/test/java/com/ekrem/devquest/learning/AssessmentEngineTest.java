package com.ekrem.devquest.learning;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import static org.assertj.core.api.Assertions.*;

class AssessmentEngineTest {
    @Test void rejectsUnresolvablePassagesDuplicateQuestionsAndForeignChoices() throws Exception {
        try (var file = getClass().getResourceAsStream("/assessments/http-401-and-403/2/assessment.json")) {
            var pack = new ObjectMapper().readValue(file, AssessmentEngine.Package.class);
            var anchors = pack.getKeys().values().stream().map(AssessmentEngine.Key::getAnchor).collect(Collectors.toSet());
            pack.getKeys().values().forEach(k -> anchors.addAll(k.getTopics()));
            assertThatCode(() -> AssessmentEngine.validate(pack,"http-401-and-403",anchors)).doesNotThrowAnyException();
            assertThatIllegalArgumentException().isThrownBy(() -> AssessmentEngine.validate(pack,"http-401-and-403",Set.of()));
            var q = pack.getPaper().getQuestions().getFirst();
            q.setId("challenge-evidence");
            assertThatIllegalArgumentException().isThrownBy(() -> AssessmentEngine.validate(pack,"http-401-and-403",anchors));
            q.setId("reader-policy");
            pack.getKeys().get(q.getId()).setCorrect(java.util.List.of("unknown"));
            assertThatIllegalArgumentException().isThrownBy(() -> AssessmentEngine.validate(pack,"http-401-and-403",anchors));
        }
    }

    @ParameterizedTest
    @CsvSource({"http-401-and-403, 4", "identity-and-access-vocabulary, 2", "security-philosophy, 2",
            "http-authentication-basics, 2", "stateful-authentication, 2", "stateless-and-token-based-authentication, 2",
            "jwt-foundations, 2", "authentication-mechanism-comparison, 2", "common-authentication-threats, 2",
            "what-spring-security-does, 2", "servlet-filter-architecture, 2", "security-context-and-authentication-model, 2",
            "authentication-components, 2", "initial-secured-rest-api, 2", "security-configuration-principles, 2",
            "identity-data-model, 2", "password-storage, 2", "registration-api, 2", "database-backed-user-loading, 2",
            "username-and-password-authentication, 2", "exception-handling-and-validation, 2", "token-design, 2", "cryptographic-keys-and-algorithms, 2", "access-token-generation, 2", "access-token-validation, 2", "bearer-authentication-flow, 2", "custom-once-per-request-filter, 2", "spring-resource-server-approach, 2", "stateless-session-management, 2", "authorization-models, 2", "roles-and-authorities-in-spring-security, 2", "request-level-authorization, 2", "method-level-security, 2", "ownership-checks, 2", "team-and-manager-policies, 2", "authorization-architecture, 2", "why-refresh-tokens-exist, 2", "refresh-token-model, 2", "refresh-flow, 2", "token-rotation-and-reuse-detection, 2", "logout-and-revocation, 2", "device-session-management, 2", "cors, 1", "csrf, 1", "token-transport-and-browser-storage, 1", "https-and-security-headers, 1", "secret-and-key-management, 1", "brute-force-and-abuse-protection, 1", "safe-error-handling-and-validation, 1", "injection-and-browser-threat-context, 1", "logging-auditing-and-privacy, 1", "defense-in-depth, 1", "security-test-strategy, 1", "authentication-unit-tests, 1", "spring-security-test, 1", "mockmvc-endpoint-tests, 1", "jwt-security-tests, 1", "testcontainers-integration-tests, 1", "debugging-spring-security, 1", "common-configuration-mistakes, 1", "distributed-trust-model, 1", "token-issuance-and-validation, 1", "rsa-and-jwks, 1", "gateway-authentication, 1", "passing-user-identity-between-services, 1", "service-to-service-authentication, 1", "oauth-2-0-foundations, 1", "openid-connect, 1", "centralized-identity-providers, 1", "workplace-architecture-mapping, 1", "architecture-review, 1", "documentation, 1", "delivery, 1", "repository-and-learning-workflow, 2", "development-environment, 3", "project-baseline, 2"})
    void activePaperUsesTheSingleAnswerBlueprint(String key, int release) {
        var mapper = new ObjectMapper();
        var engine = new AssessmentEngine(mapper, new LessonPackage(mapper));
        var paper = engine.paper(key).orElseThrow();
        assertThat(paper.getRelease()).isEqualTo(release);
        var questions = paper.getQuestions();
        assertThat(questions).hasSize(12);
        assertThat(questions.subList(0, 11)).allSatisfy(q -> {
            assertThat(q.getType()).isEqualTo("single");
            assertThat(q.getChoices().size()).isBetween(4, 5);
        });
        assertThat(questions.getLast().getType()).isEqualTo("written");
        assertThat(questions.subList(0, 3)).allMatch(q -> q.getDifficulty().equals("Foundation"));
        assertThat(questions.subList(3, 8)).allMatch(q -> q.getDifficulty().equals("Intermediate"));
        assertThat(questions.subList(8, 12)).allMatch(q -> q.getDifficulty().equals("Advanced"));
    }

    @ParameterizedTest
    @CsvSource({"identity-and-access-vocabulary, 4, 16", "security-philosophy, 1, 12",
            "http-authentication-basics, 1, 11", "stateful-authentication, 1, 15", "stateless-and-token-based-authentication, 1, 13",
            "jwt-foundations, 1, 20", "authentication-mechanism-comparison, 1, 11", "common-authentication-threats, 1, 13",
            "what-spring-security-does, 1, 7", "servlet-filter-architecture, 1, 10", "security-context-and-authentication-model, 1, 11",
            "authentication-components, 1, 11", "initial-secured-rest-api, 1, 9",
            "security-configuration-principles, 1, 9", "identity-data-model, 1, 11", "password-storage, 1, 12", "registration-api, 1, 13", "database-backed-user-loading, 1, 7",
            "username-and-password-authentication, 1, 11", "exception-handling-and-validation, 1, 9", "token-design, 1, 11", "cryptographic-keys-and-algorithms, 1, 12", "access-token-generation, 1, 12", "access-token-validation, 1, 12", "bearer-authentication-flow, 1, 11", "custom-once-per-request-filter, 1, 13", "spring-resource-server-approach, 1, 10", "stateless-session-management, 1, 8", "authorization-models, 1, 11", "roles-and-authorities-in-spring-security, 1, 8", "request-level-authorization, 1, 9", "method-level-security, 1, 8", "ownership-checks, 1, 11", "team-and-manager-policies, 1, 9", "authorization-architecture, 1, 8", "why-refresh-tokens-exist, 1, 7", "refresh-token-model, 1, 12", "refresh-flow, 1, 11", "token-rotation-and-reuse-detection, 1, 10", "logout-and-revocation, 1, 10", "device-session-management, 1, 8", "cors, 1, 12", "csrf, 1, 10", "token-transport-and-browser-storage, 1, 9", "https-and-security-headers, 1, 11", "secret-and-key-management, 1, 11", "brute-force-and-abuse-protection, 1, 11", "safe-error-handling-and-validation, 1, 10", "injection-and-browser-threat-context, 1, 9", "logging-auditing-and-privacy, 1, 12", "defense-in-depth, 1, 11", "security-test-strategy, 1, 9", "authentication-unit-tests, 1, 10", "spring-security-test, 1, 8", "mockmvc-endpoint-tests, 1, 10", "jwt-security-tests, 1, 11", "testcontainers-integration-tests, 1, 10", "debugging-spring-security, 1, 12", "common-configuration-mistakes, 1, 12", "distributed-trust-model, 1, 11", "token-issuance-and-validation, 1, 11", "rsa-and-jwks, 1, 11", "gateway-authentication, 1, 11", "passing-user-identity-between-services, 1, 9", "service-to-service-authentication, 1, 10", "oauth-2-0-foundations, 1, 15", "openid-connect, 1, 10", "centralized-identity-providers, 1, 11", "workplace-architecture-mapping, 1, 10", "architecture-review, 1, 10", "documentation, 1, 10", "delivery, 1, 10", "repository-and-learning-workflow, 1, 8", "development-environment, 1, 12", "project-baseline, 1, 7"})
    void authoredReleaseGradesEachChoiceAgainstItsOwnAnswerKey(String key, int readingRelease, int topicCount) throws Exception {
        verifyGrading(key, 1, readingRelease, topicCount);
    }

    @Test void redesignedEnvironmentGradesAgainstItsNewPaperAndPassages() throws Exception {
        verifyGrading("development-environment", 2, 2, 12);
        verifyGrading("development-environment", 3, 3, 12);
    }

    @Test void redesignedRepositoryGradesAgainstReadingTwo() throws Exception {
        verifyGrading("repository-and-learning-workflow", 2, 2, 8);
    }

    @Test void identityDispatchAssessmentGradesAgainstReadingSix() throws Exception {
        verifyGrading("identity-and-access-vocabulary", 2, 6, 16);
    }

    @Test void exportPerimeterAssessmentGradesAgainstReadingThree() throws Exception {
        verifyGrading("security-philosophy", 2, 3, 12);
    }

    @Test void exchangeTheaterAssessmentGradesAgainstReadingThree() throws Exception {
        verifyGrading("http-authentication-basics", 2, 3, 11);
    }

    @Test void sessionChronographAssessmentGradesAgainstReadingThree() throws Exception {
        verifyGrading("stateful-authentication", 2, 3, 15);
    }

    @Test void credentialJourneysAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("stateless-and-token-based-authentication", 2, 2, 13);
    }

    @Test void jwtBenchAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("jwt-foundations", 2, 2, 20);
    }

    @Test void mechanismStudioAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("authentication-mechanism-comparison", 2, 2, 11);
    }

    @Test void incidentDeskAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("common-authentication-threats", 2, 2, 13);
    }

    @Test void redesignedBaselineGradesAgainstReadingTwo() throws Exception {
        verifyGrading("project-baseline", 2, 2, 7);
    }

    @Test void executionBoundaryAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("what-spring-security-does", 2, 2, 7);
    }

    @Test void servletUnwindAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("servlet-filter-architecture", 2, 2, 10);
    }

    @Test void providerDispatchAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("authentication-components", 2, 2, 11);
    }

    @Test void routeContractAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("initial-secured-rest-api", 2, 2, 9);
    }

    @Test void responseWritersAssessmentGradesAgainstReadingSix() throws Exception {
        verifyGrading("http-401-and-403", 4, 6, 9);
    }

    @Test void contextWatchAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("security-context-and-authentication-model", 2, 2, 11);
    }

    @Test void reviewedConfigurationAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("security-configuration-principles", 2, 2, 9);
    }

    @Test void accountDossierAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("identity-data-model", 2, 2, 11);
    }

    @Test void credentialBenchAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("password-storage", 2, 2, 12);
    }

    @Test void enrollmentJournalAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("registration-api", 2, 2, 13);
    }

    @Test void accountSnapshotAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("database-backed-user-loading", 2, 2, 7);
    }

    @Test void signInLedgerAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("username-and-password-authentication", 2, 2, 11);
    }

    @Test void incidentDocketAssessmentGradesAgainstReadingTwo() throws Exception {
        verifyGrading("exception-handling-and-validation", 2, 2, 9);
    }

    @ParameterizedTest
    @CsvSource({"token-design, 11", "cryptographic-keys-and-algorithms, 12",
            "access-token-generation, 12", "access-token-validation, 12", "bearer-authentication-flow, 11",
            "custom-once-per-request-filter, 13", "spring-resource-server-approach, 10",
            "stateless-session-management, 8"})
    void tokenLaboratoryPapersGradeAgainstPinnedReadingTwo(String key, int topicCount) throws Exception {
        verifyGrading(key, 2, 2, topicCount);
    }

    @ParameterizedTest
    @CsvSource({"authorization-models, 11", "roles-and-authorities-in-spring-security, 8",
            "request-level-authorization, 9", "method-level-security, 8", "ownership-checks, 11",
            "team-and-manager-policies, 9", "authorization-architecture, 8"})
    void accessCommandPapersGradeAgainstPinnedReadingTwo(String key, int topicCount) throws Exception {
        verifyGrading(key, 2, 2, topicCount);
    }

    @ParameterizedTest
    @CsvSource({"why-refresh-tokens-exist, 7", "refresh-token-model, 12", "refresh-flow, 11",
            "token-rotation-and-reuse-detection, 10", "logout-and-revocation, 10", "device-session-management, 8"})
    void sessionLifecyclePapersGradeAgainstPinnedReadingTwo(String key, int topicCount) throws Exception {
        verifyGrading(key, 2, 2, topicCount);
    }

    private void verifyGrading(String key, int release, int readingRelease, int topicCount) throws Exception {
        var mapper = new ObjectMapper();
        var engine = new AssessmentEngine(mapper, new LessonPackage(mapper));
        var paper = engine.paper(key, release).orElseThrow();
        assertThat(paper.getReadingRelease()).isEqualTo(readingRelease);
        try (var file = getClass().getResourceAsStream("/assessments/" + key + "/" + release + "/assessment.json")) {
            var packageContent = mapper.readValue(file, AssessmentEngine.Package.class);
            assertThat(packageContent.getKeys().values().stream().flatMap(guide -> guide.getTopics().stream()).distinct()).hasSize(topicCount);
            var submission = new AssessmentEngine.Submission();
            submission.setKey(key);
            submission.setRelease(release);
            for (var question : paper.getQuestions().subList(0, 11)) {
                var guide = packageContent.getKeys().get(question.getId());
                assertThat(guide.getCorrect()).hasSize(1);
                var answer = new AssessmentEngine.Answer();
                answer.setQuestion(question.getId());
                submission.setAnswers(List.of(answer));
                for (String choice : question.getChoices().keySet()) {
                    answer.setChoices(List.of(choice));
                    assertThat(engine.check(submission).getOutcome()).isEqualTo(guide.getCorrect().contains(choice) ? "Correct" : "Incorrect");
                }
                answer.setChoices(question.getChoices().keySet().stream().limit(2).toList());
                assertThatThrownBy(() -> engine.check(submission)).isInstanceOfSatisfying(
                        ResponseStatusException.class, error -> assertThat(error.getStatusCode().value()).isEqualTo(400));
            }
        }
    }

    @ParameterizedTest
    @CsvSource({
            "challenge-evidence, proof;scheme, Correct",
            "challenge-evidence, scheme, Incorrect",
            "challenge-evidence, scheme;account, Incorrect",
            "challenge-evidence, scheme;account;proof, Incorrect",
            "challenge-evidence, account, Incorrect",
            "challenge-evidence, '', Unanswered",
            "reader-policy, refusal, Correct",
            "reader-policy, challenge, Incorrect"
    })
    void verifiesExactSelectionForSubmissionAndGuidedCheck(String question, String choices, String outcome) {
        var mapper = new ObjectMapper();
        var engine = new AssessmentEngine(mapper, new LessonPackage(mapper));
        var answer = new AssessmentEngine.Answer();
        answer.setQuestion(question);
        answer.setChoices(choices.isEmpty() ? List.of() : List.of(choices.split(";")));
        var submission = new AssessmentEngine.Submission();
        submission.setKey("http-401-and-403");
        submission.setRelease(2);
        submission.setAnswers(List.of(answer));

        assertThat(engine.grade(submission))
                .filteredOn(feedback -> feedback.getQuestion().equals(question))
                .extracting(AssessmentEngine.Feedback::getOutcome)
                .containsExactly(outcome);
        if (choices.isEmpty()) {
            assertThatThrownBy(() -> engine.check(submission)).isInstanceOfSatisfying(
                    ResponseStatusException.class, error -> assertThat(error.getStatusCode().value()).isEqualTo(400));
        } else {
            assertThat(engine.check(submission).getOutcome()).isEqualTo(outcome);
        }
    }
}
