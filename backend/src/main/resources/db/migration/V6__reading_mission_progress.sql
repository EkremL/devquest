CREATE TABLE devquest.reading_mission_progress (
    lesson_key text NOT NULL CHECK (lesson_key ~ '^[a-z][a-z0-9-]{0,79}$'),
    reading_release integer NOT NULL CHECK (reading_release > 0),
    generation bigint NOT NULL DEFAULT 0 CHECK (generation >= 0),
    version bigint NOT NULL DEFAULT 0 CHECK (version >= generation),
    missions jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(missions) = 'object'),
    resume_mission text CHECK (resume_mission ~ '^[a-z][a-z0-9-]{0,79}$' AND missions ? resume_mission),
    last_reset_id uuid,
    updated_at timestamptz,
    PRIMARY KEY (lesson_key, reading_release)
);
