-- name: CreateFile :one

INSERT INTO files (
    id,
    created_at,
    storage_key,
    status
) VALUES (
    $1, $2, $3, $4
) RETURNING *;

-- name: UpdatePendingFile :one
UPDATE files
SET
    filename = $1,
    expires_at = $2,
    max_downloads = $3,
    content_type = $4,
    status = $5,
    size_bytes = $6
WHERE storage_key = $7
RETURNING *;

-- name: GetFileMetadata :one

SELECT * FROM files WHERE id = $1;


-- name: UpdateFileStatus :exec

UPDATE files
SET status = $1
WHERE id = $2;

