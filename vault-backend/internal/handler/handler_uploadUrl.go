package handler

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/gin-gonic/gin"
)

func UploadHandler(c *gin.Context) {
	
	

	s3client := s3.GetClient(c)
	
	presignClient := s3.NewPresignClient(s3client)
	
	
	key := fmt.Sprintf("uploads/%d-file", time.Now().Unix())
	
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
