package handler

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)
type Handler struct {
	DB *database.Queries
	S3Client *s3.Client
	Bucket string
}

func (h *Handler) UploadHandler(c *gin.Context) {

	
	presignClient := s3.NewPresignClient(h.S3Client)
	key := uuid.New().String()
	fmt.Sprintf("uploads/%s-file", key)
	
	ctx := c.Request.Context()
	url, err := generatePresignedUrl(ctx, presignClient, h.Bucket, key)
	if err != nil {
		log.Printf("failed to generate presigned URL: %v", err)
		c.JSON(500, gin.H{"error": "Failed to generate upload URL"})
		return
	}

	file, err := h.DB.CreateFile(ctx,database.CreateFileParams{
		ID : uuid.New(),
		CreatedAt: time.Now().UTC(),
		StorageKey : key,
		Status : "pending",

	})

	if err != nil {
		log.Printf("Failed to add entry in db with key : %v ",key)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add entry in db"})
		return
	}

	

	log.Printf("File Created: %s", file)
	log.Printf("Generated presigned URL: %s", url)
	c.JSON(http.StatusOK, gin.H{ "msg": "successfully generated presigned url ","upload_url": url, "key": key})
}

func generatePresignedUrl(ctx context.Context, presignClient *s3.PresignClient, bucket, key string) (string, error) {
	expire := 15 * time.Minute

	resp, err := presignClient.PresignPutObject(ctx, &s3.PutObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(key),
	}, s3.WithPresignExpires(expire))
	if err != nil {
		return "", fmt.Errorf("failed to generate presigned  URL: %w", err)
	}






log.Printf("presigned url : %s",resp)

	return resp.URL, nil

}


