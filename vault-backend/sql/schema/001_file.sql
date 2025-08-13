-- +goose Up

CREATE TABLE files (
    id UUID PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL,
    content_type TEXT,
    storage_key TEXT NOT NULL,
    filename TEXT,
    expires_at TIMESTAMPTZ,
    max_downloads INT,
    downloads_count INT NOT NULL DEFAULT 0,
    size_bytes BIGINT,
    status TEXT NOT NULL DEFAULT 'pending'

    -- CONSTRAINT check_expiry_or_limit CHECK (
    --     expires_at IS NOT NULL OR max_downloads IS NOT NULL
    -- )
);


-- +goose Down

DROP TABLE IF EXISTS files;







