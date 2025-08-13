-- name: CreateFile :one

INSERT INTO files (
    id,
    created_at,
    storage_key,
    status
) VALUES (
    $1, $2, $3, $4
) RETURNING *;

