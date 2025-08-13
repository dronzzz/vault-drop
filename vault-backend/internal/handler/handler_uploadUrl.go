package handler

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/gin-gonic/gin"
	s3client "github.com/dronzzz/vault-drop/internal/s3"
)

func UploadHandler(c *gin.Context) {
	bucket := c.GetString("AWS_BUCKET")
	if bucket == "" {
		c.JSON(400, gin.H{"error": "Missing bucket configuration"})
		return
	}

	s3client, err := s3client.GetClient(c)
	if err != nil {
		log.Printf("failed to get S3 client: %v", err)
		c.JSON(500, gin.H{"error": "Failed to get S3 client"})
		return
	}
	
	presignClient := s3.NewPresignClient(s3client)
	key := uuid.New().String()
	fmt.Sprintf("uploads/%d-file", key)
	
	ctx := c.Request.Context()
	url, err := generatePresignedUrl(ctx, presignClient, bucket, key)
	if err != nil {
		log.Printf("failed to generate presigned URL: %v", err)
		c.JSON(500, gin.H{"error": "Failed to generate upload URL"})
		return
	}

	log.Printf("Generated presigned URL: %s", url)
	c.JSON(200, gin.H{"upload_url": url, "key": key})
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


// func CreatePendingFile(ctx context.Context, storageKey string) (*File, error) {
//     return db.CreateFile(ctx, CreateFileParams{
//         ID: uuid.New(),
//         CreatedAt: time.Now(),
//         StorageKey: storageKey,
//         Status: "pending",
//     })
// }
