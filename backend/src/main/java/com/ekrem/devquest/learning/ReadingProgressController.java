package com.ekrem.devquest.learning;

import com.ekrem.devquest.learning.ReadingProgress.State;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import lombok.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/learning/sessions/{sessionId}/lesson/{release}/mission-progress")
@RequiredArgsConstructor
class ReadingProgressController {
    static final String MISSION_ID = "[a-z][a-z0-9-]{0,79}";
    private final LearningController learning;
    private final ReadingProgress progress;

    @GetMapping
    ReadingProgress.Snapshot get(@PathVariable UUID sessionId, @PathVariable @Positive int release) {
        return progress.get(learning.missionScope(sessionId, release));
    }

    @PutMapping
    ResponseEntity<ReadingProgress.Snapshot> save(@PathVariable UUID sessionId, @PathVariable @Positive int release,
                                                   @Valid @RequestBody Save body) {
        return response(progress.save(learning.missionScope(sessionId, release), body));
    }

    @PostMapping("/reset")
    ResponseEntity<ReadingProgress.Snapshot> reset(@PathVariable UUID sessionId, @PathVariable @Positive int release,
                                                    @Valid @RequestBody Reset body) {
        return response(progress.reset(learning.missionScope(sessionId, release), body));
    }

    private static ResponseEntity<ReadingProgress.Snapshot> response(ReadingProgress.Change change) {
        return ResponseEntity.status(change.isConflict() ? 409 : 200).body(change.getSnapshot());
    }

    @Value static class Save {
        @NotNull @PositiveOrZero Long generation;
        @NotNull @PositiveOrZero Long version;
        @NotNull @Size(min = 1, max = 40)
        Map<@NotNull @Pattern(regexp = MISSION_ID) String, @NotNull State> missions;
        @NotNull @Pattern(regexp = MISSION_ID) String resumeMission;
    }

    @Value static class Reset {
        @NotNull @PositiveOrZero Long generation;
        @NotNull @PositiveOrZero Long version;
        @NotNull UUID operationId;
    }
}
