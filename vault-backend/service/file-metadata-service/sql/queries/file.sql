-- name: CreateFile :one

INSERT INTO files (
    id,
    created_at,
    storage_key,
    status,
    filename,
    expires_at ,
    max_downloads,
    content_type,
    size_bytes,
    part_count,
    part_size,
    upload_id

) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
) RETURNING *;

-- name: UpdatePendingFile :one
UPDATE files
SET
    filename = $1,
    expires_at = $2,
    max_downloads = $3,
    content_type = $4,
    status = $5,
    size_bytes = $6,
    part_count = $7,
    part_size = $8,
    upload_id = $9
WHERE storage_key = $10
RETURNING *;

-- name: GetFileMetadata :one

SELECT * FROM files WHERE id = $1;


-- name: UpdateFileStatus :exec

UPDATE files
SET status = $1
WHERE id = $2;


-- name: GetPartMetadata :one

SELECT part_size,part_count
FROM files
WHERE storage_key = $1;
