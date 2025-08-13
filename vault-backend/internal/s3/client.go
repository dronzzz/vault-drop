package s3 

import (
	"fmt"
	"context"
	"log"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/gin-gonic/gin"
)


func GetClient(c *gin.Context) (*s3.Client, error){

	region := c.GetString("AWS_REGION")
	bucket := c.GetString("AWS_BUCKET")
	access := c.GetString("AWS_ACCESS_KEY_ID")
	secret := c.GetString("AWS_SECRET_ACCESS_KEY")
	endpoint := c.GetString("S3_ENDPOINT")

	if region == "" || bucket == "" || access == "" || secret == "" {
		c.JSON(400, gin.H{"error": "Missing AWS configuration"})
		return nil, fmt.Errorf("missing AWS configuration")
	}

	ctx := context.Background()
	cfg, err := config.LoadDefaultConfig(ctx,
		config.WithRegion(region),
		config.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(access, secret, "")),
		config.WithEndpointResolverWithOptions(
			aws.EndpointResolverWithOptionsFunc(
			func(service, region string, options ...interface{}) (aws.Endpoint, error) {
			if service == s3.ServiceID {
			return aws.Endpoint{
			URL: endpoint,
			SigningRegion: region,
			}, nil
			}
			return aws.Endpoint{}, &aws.EndpointNotFoundError{}
			},
			),
			),
	)
	if err != nil {
		log.Printf("failed to load AWS config: %v", err)
		c.JSON(500, gin.H{"error": "Failed to configure AWS"})
		return nil, err
	}

	s3client := s3.NewFromConfig(cfg)
	return s3client, nil	
}