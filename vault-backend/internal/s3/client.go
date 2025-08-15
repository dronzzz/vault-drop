package s3

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

func GetClient() (*s3.Client, error){

	region := os.Getenv("AWS_REGION")
	bucket := os.Getenv("AWS_BUCKET")
	access := os.Getenv("AWS_ACCESS_KEY_ID")
	secret := os.Getenv("AWS_SECRET_ACCESS_KEY")
	endpoint := os.Getenv("S3_ENDPOINT")
	fmt.Print("region is :",region)
	fmt.Print("bucket is :",bucket)
	fmt.Print("access is :",access)

	if region == "" || bucket == "" || access == "" || secret == "" {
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
	
	// cfg, err := config.LoadDefaultConfig(ctx,
	// 	config.WithRegion(region),
	// 	config.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(access, secret, "")),
	// 	config.WithEndpointResolverWithOptions(
	// 		aws.EndpointResolverWithOptionsFunc(
	// 		func(service, region string, options ...interface{}) (aws.Endpoint, error) {
	// 		if service == s3.ServiceID {
	// 		return aws.Endpoint{
	// 		URL: endpoint,
	// 		SigningRegion: region,
	// 		}, nil
	// 		}
	// 		return aws.Endpoint{}, &aws.EndpointNotFoundError{}
	// 		},
	// 		),
	// 		),
	// )
	if err != nil {
		log.Printf("failed to load AWS config: %v", err)
		return nil, err
	}

	s3client := s3.NewFromConfig(cfg)
	//  s3client := s3.NewFromConfig(cfg, func(o *s3.Options) {
    //     o.UsePathStyle = true // ✅ This is critical for Wasabi
    // })
	return s3client, nil	
}


// Pre-signed URL: https://test-vaultdrop.s3.us-east-1.wasabisys.com/59380a20-b1e2-4529-9f43-f16e25048449?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Checksum-Mode=ENABLED&X-Amz-Credential=YOUR_ACCESS_KEY%2F20250815%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20250815T162007Z&X-Amz-Expires=900&X-Amz-SignedHeaders=host&x-id=GetObject&X-Amz-Signature=65e3f23e4da1e248422190a21659ffaad81eb39e9d124f72e47c05e30af8231f

// https://test-vaultdrop.s3.wasabisys.com/test-vaultdrop/59380a20-b1e2-4529-9f43-f16e25048449?X-Amz-Algorithm=AWS4-HMAC-SHA256\u0026X-Amz-Checksum-Mode=ENABLED\u0026X-Amz-Credential=V8H6RB17I9BT5E7WV6WX%2F20250815%2Fus-east-1%2Fs3%2Faws4_request\u0026X-Amz-Date=20250815T161726Z\u0026X-Amz-Expires=900\u0026X-Amz-SignedHeaders=host\u0026x-id=GetObject\u0026X-Amz-Signature=99f6e4b7204e61752ba5c42a8abc297abbc1de3ea87b232fc964d7a002414028

// https://test-vaultdrop.s3.us-east-1.wasabisys.com/59380a20-b1e2-4529-9f43-f16e25048449?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Checksum-Mode=ENABLED&X-Amz-Credential=V8H6RB17I9BT5E7WV6WX%2F20250815%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20250815T160425Z&X-Amz-Expires=900&X-Amz-SignedHeaders=host&x-id=GetObject&X-Amz-Signature=5cfb8d031635c774c524074748dc710e6d38ff3c6a07b944327658bd66ccf794

// https://s3.us-east-1.wasabisys.com/test-vaultdrop/59380a20-b1e2-4529-9f43-f16e25048449?AWSAccessKeyId=V8H6RB17I9BT5E7WV6WX&Signature=ZEKVVpydI2Y%2BKTwCdEMcc1uCnDw%3D&Expires=1755276077