package com.ekrem.devquest.learning;

import lombok.RequiredArgsConstructor;
import lombok.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class ReadingProgress {
    private static final TypeReference<Map<String, State>> STATES = new TypeReference<>() {};
    private static final String SELECT = """
            SELECT generation, version, missions, resume_mission, updated_at, last_reset_id
            FROM devquest.reading_mission_progress WHERE lesson_key = ? AND reading_release = ?
            """;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    enum State { IN_PROGRESS, COMPLETED }

    @Value static class Scope {
        String key;
        int release;
        Set<String> missions;
    }

    @Value static class Snapshot {
        long generation;
        long version;
        Map<String, State> missions;
        String resumeMission;
        Instant updatedAt;

        public long getCompletedCount() {
            return missions.values().stream().filter(State.COMPLETED::equals).count();
        }
    }

    @Value static class Change {
        Snapshot snapshot;
        boolean conflict;
    }

    @Value private static class Stored {
        Snapshot snapshot;
        UUID resetId;
    }

    Snapshot get(Scope scope) {
        return read(scope, false).getSnapshot();
    }

    @Transactional
    Change save(Scope scope, ReadingProgressController.Save change) {
        if (!scope.missions.containsAll(change.getMissions().keySet())
                || !change.getMissions().containsKey(change.getResumeMission())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown mission or invalid resume location");
        }
        var row = lock(scope);
        var previous = row.snapshot;
        if (previous.generation != change.getGeneration() || change.getVersion() > previous.version) {
            return new Change(previous, true);
        }

        var next = new HashMap<>(previous.missions);
        change.getMissions().forEach((id, state) -> next.merge(id, state,
                (current, requested) -> current == State.COMPLETED ? current : requested));
        // Older tabs can contribute earned states but cannot replace a newer resume location.
        String resume = change.getVersion() == previous.version ? change.getResumeMission() : previous.resumeMission;
        if (next.equals(previous.missions) && java.util.Objects.equals(resume, previous.resumeMission)) {
            return new Change(previous, false);
        }
        return new Change(write(scope, previous.generation, next, resume, row.resetId), false);
    }

    @Transactional
    Change reset(Scope scope, ReadingProgressController.Reset change) {
        var row = lock(scope);
        var previous = row.snapshot;
        if (change.getOperationId().equals(row.resetId)) return new Change(previous, false);
        if (previous.generation != change.getGeneration() || previous.version != change.getVersion()) {
            return new Change(previous, true);
        }
        return new Change(write(scope, previous.generation + 1, Map.of(), null, change.getOperationId()), false);
    }

    private Stored lock(Scope scope) {
        jdbc.update("""
                INSERT INTO devquest.reading_mission_progress (lesson_key, reading_release)
                VALUES (?, ?) ON CONFLICT DO NOTHING
                """, scope.key, scope.release);
        return read(scope, true);
    }

    private Stored read(Scope scope, boolean lock) {
        return jdbc.query(SELECT + (lock ? " FOR UPDATE" : ""), (row, n) -> {
            var time = row.getTimestamp("updated_at");
            return new Stored(new Snapshot(row.getLong("generation"), row.getLong("version"),
                    json.readValue(row.getString("missions"), STATES), row.getString("resume_mission"),
                    time == null ? null : time.toInstant()), row.getObject("last_reset_id", UUID.class));
        }, scope.key, scope.release).stream().findFirst()
                .orElseGet(() -> new Stored(new Snapshot(0, 0, Map.of(), null, null), null));
    }

    private Snapshot write(Scope scope, long generation, Map<String, State> missions, String resume, UUID resetId) {
        return jdbc.queryForObject("""
                UPDATE devquest.reading_mission_progress
                SET generation = ?, version = version + 1, missions = CAST(? AS jsonb),
                    resume_mission = ?, last_reset_id = ?, updated_at = statement_timestamp()
                WHERE lesson_key = ? AND reading_release = ?
                RETURNING version, updated_at
                """, (row, n) -> new Snapshot(generation, row.getLong("version"), Map.copyOf(missions), resume,
                row.getTimestamp("updated_at").toInstant()),
                generation, json.writeValueAsString(missions), resume, resetId, scope.key, scope.release);
    }
}
