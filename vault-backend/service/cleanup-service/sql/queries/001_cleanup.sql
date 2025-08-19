-- name: MarkFilesExpired :exec
UPDATE files
SET status = 'expired'
WHERE status = 'active'
AND(
    expires_at < $1
    OR  downloads_count >= max_downloads
);


-- name: GetExpiredFiles :many
SELECT * FROM files
WHERE status = 'expired'
ORDER BY expires_at ASC
LIMIT 500;

-- name: DeleteFile :exec
DELETE FROM files
WHERE ID = $1;


-- name: MarkDeletionFailed :exec
UPDATE files
SET status = 'deletion_failed'
WHERE ID = $1;

