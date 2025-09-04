package handler

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"

	file_config "github.com/dronzzz/vault-drop/service/file-metadata-service/internal/config"
	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type Handler struct {
	DB           *database.Queries
	S3Client     *s3.Client
	Bucket       string
	UploadCache  *sync.Map
	UploadConfig file_config.UploadConfig
}
type singleUploadReq struct {
	Filename     string `json:"filename" binding:"required"`
	MaxDownloads int    `json:"maxDownloads"`
	ExpiresAt    int    `json:"expiresAt binding:"required"`
	Status       string `json:"status" binding:"required"`
	ContentType  string `json:"contentType" binding:"required"`
	Size         int64  `json:"size" binding:"required,min=1"`
}

func (h *Handler) UploadHandler(c *gin.Context) {
	var req singleUploadReq

	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("Failed to bind JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}
	log.Printf("data %v", req)

	duration, ok := expiryOptions[req.ExpiresAt]
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid expiry value"})
		return

	}

	expiresAt := time.Now().Add(duration)

	presignClient := s3.NewPresignClient(h.S3Client)
	key := uuid.New().String()

	ctx := c.Request.Context()
	resp, err := generatePresignedUrl(ctx, presignClient, h.Bucket, key, req)
	if err != nil {
		log.Printf("failed to generate presigned URL: %v", err)
		c.JSON(500, gin.H{"error": "Failed to generate upload URL"})
		return
	}

	file, err := h.DB.CreateFile(c.Request.Context(), database.CreateFileParams{
		ID:           uuid.New(),
		CreatedAt:    time.Now().UTC(),
		StorageKey:   key,
		Filename:     sql.NullString{String: req.Filename, Valid: true},
		ExpiresAt:    sql.NullTime{Time: expiresAt, Valid: true},
		MaxDownloads: sql.NullInt32{Int32: int32(req.MaxDownloads), Valid: true},
		Status:       req.Status,
		ContentType:  sql.NullString{String: req.ContentType, Valid: true},
		SizeBytes:    sql.NullInt64{Int64: req.Size, Valid: true},
	})

	if err != nil {
		log.Printf("Failed to create entry in db with id %s: %v", key, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create file record"})
		return
	}

	log.Printf("Generated presigned URL: %+v", resp.URL)
	log.Print("Response:", resp)
	c.JSON(http.StatusOK, gin.H{
		"message":   "Successfully generated presigned upload URL",
		"uploadUrl": resp.URL,
		"fields":    resp.Values,
		"key":       key,
		"fileId":    file.ID,
	})
}

func generatePresignedUrl(ctx context.Context, presignClient *s3.PresignClient, bucket, key string, req singleUploadReq) (*s3.PresignedPostRequest, error) {
	expire := 15 * time.Minute
	constraints := []interface{}{
		[]interface{}{"content-length-range", 1, req.Size},
		map[string]string{"Content-Type": req.ContentType},
	}
	resp, err := presignClient.PresignPostObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(bucket),
		Key:         aws.String(key),
		ContentType: aws.String(req.ContentType),
	}, func(opts *s3.PresignPostOptions) {
		opts.Expires = expire
		opts.Conditions = constraints
	})
	if err != nil {
		return nil, fmt.Errorf("failed to generate presigned  URL: %w", err)
	}

	log.Printf("presigned url : %s", resp)

	return resp, nil

}
