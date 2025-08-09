package main

import (
	"fmt"
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/dronzzz/vault-drop/internal/handler"
)

const defaultPort = "9000"

func main() {
	err := godotenv.Load(".env")
	if err != nil {
		log.Printf("Warning: .env file not found: %v", err)
	}


	portString := os.Getenv("PORT")
	if portString == "" {
		portString = defaultPort
		log.Printf("PORT not found in environment, using default: %s", defaultPort)
	}
	

	region := os.Getenv("AWS_REGION")
	bucket := os.Getenv("AWS_BUCKET")
	access := os.Getenv("AWS_ACCESS_KEY_ID")
	secret := os.Getenv("AWS_SECRET_ACCESS_KEY")
	endpoint := os.Getenv("S3_ENDPOINT")


	if region == "" || bucket == "" || access == "" || secret == "" {
		log.Fatal("Missing required AWS environment variables (AWS_REGION, AWS_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)")
	}

	
	router := gin.Default()
	

	router.Use(func(c *gin.Context) {
	c.Set("AWS_REGION", region)
		c.Set("AWS_BUCKET", bucket)
		c.Set("AWS_ACCESS_KEY_ID", access)
		c.Set("AWS_SECRET_ACCESS_KEY", secret)
		c.Set("S3_ENDPOINT", endpoint)
		c.Next()
	})

	
	router.POST("/upload", handler.UploadHandler)
router.POST("/upload_complete",handler.UploadCompleteHandler)
	
	serverAddr := fmt.Sprintf(":%s", portString)
	log.Printf("Starting server on %s", serverAddr)
	router.Run(serverAddr)
}
