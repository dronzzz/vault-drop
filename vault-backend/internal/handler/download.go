package handler

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (h *Handler) DownloadHandler(c *gin.Context) {
	file_id := c.Param("id")

	if file_id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}
	fileUUID, err := uuid.Parse(file_id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid file ID format"})
		return
	}

	file, err := h.getMetadata(c.Request.Context(), fileUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get entry from db or entry doesn't exist"})
		return
	}

	if (file.MaxDownloads.Valid && file.DownloadsCount >= file.MaxDownloads.Int32) ||
		(file.ExpiresAt.Valid && time.Now().After(file.ExpiresAt.Time)) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file expired or max downloads reached"})
		return

	}
	url, err := generateDownloadUrl(c.Request.Context(), h.S3Client, h.Bucket, file.StorageKey)
	if err != nil {

		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate presigned  URL"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"download_url": url})

}

func generateDownloadUrl(ctx context.Context, s3Client *s3.Client, bucket, key string) (string, error) {
	expire := 15 * time.Minute

	presignClient := s3.NewPresignClient(s3Client)
	resp, err := presignClient.PresignGetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(key),
	}, s3.WithPresignExpires(expire))
	if err != nil {
		return "", fmt.Errorf("failed to generate presigned  URL: %w", err)
	}

	fmt.Print(resp)

	return resp.URL, nil

}


// resp, err := presignClient.PresignGetObject(context.TODO(), &s3.GetObjectInput{
	//         Bucket: aws.String("test-vaultdrop"),
	//         Key:    aws.String("59380a20-b1e2-4529-9f43-f16e25048449"),
	//     }, s3.WithPresignExpires(15*time.Minute))
	//     if err != nil {
	//         fmt.Printf("failed to generate presigned URL: %v\n", err)
	//         return
	//     }