package handler 

import "github.com/gin-gonic/gin"


func UploadCompleteHandler(c *gin.Context){




}


// -- +goose Up
// CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

// CREATE TABLE files (
//     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

//     -- Expiry conditions: one or both must be non-null
//     expires_at TIMESTAMPTZ,
//     max_downloads INT,
//     downloads_count INT NOT NULL DEFAULT 0,

//     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

//     -- Optional at creation, updated later
//     filename TEXT,
//     content_type TEXT,
//     size_bytes BIGINT,
//     checksum TEXT,       -- SHA256 of encrypted file
//     storage_key TEXT,    -- S3/GCS key

//     -- Upload status
//     upload_completed BOOLEAN NOT NULL DEFAULT FALSE,

//     -- Ensure at least one condition for expiry
//     CONSTRAINT check_expiry_or_limit CHECK (
//         expires_at IS NOT NULL OR max_downloads IS NOT NULL
//     )
// );

// CREATE INDEX idx_files_expires_at ON files (expires_at);

// -- +goose Down
// DROP TABLE IF EXISTS files;
// DROP EXTENSION IF EXISTS "uuid-ossp";

