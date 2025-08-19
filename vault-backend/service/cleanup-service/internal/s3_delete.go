package cleanup

import (
	"context"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"log"
)

func (s *CleanupService) DeleteFromS3(key string) error {

	_, err := s.S3Client.DeleteObject(context.TODO(), &s3.DeleteObjectInput{
		Bucket: aws.String(s.Bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		log.Printf("failed to delete obj form s3 from Bucket %v with key : %v", s.Bucket, key)
		return err
	}
	return nil
}
