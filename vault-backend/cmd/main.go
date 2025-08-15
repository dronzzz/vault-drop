package main

import (
	"fmt"
	"log"
	"os"

	configs "github.com/dronzzz/vault-drop/config"
	"github.com/dronzzz/vault-drop/internal/handler"
	s3_client "github.com/dronzzz/vault-drop/internal/s3"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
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
	bucket := os.Getenv("AWS_BUCKET")
	if bucket == "" {
		portString = defaultPort
		log.Printf("BUCKET not found in environment, using default: %s", defaultPort)
	}

	db := configs.NewDatabaseInstance()

	s3client, err := s3_client.GetClient()
	if err != nil {
		log.Fatal("Failed to create S3 client:", err)
	}

	h := handler.Handler{
		DB:       db,
		S3Client: s3client,
		Bucket:   bucket,
	}

	router := gin.Default()

	router.POST("/upload", h.UploadHandler)
	router.POST("/upload_complete", h.UploadCompleteHandler)
	router.GET("/healthz", handler_healthz)
	router.POST("/metadata/:id", h.MetadataHandler)
	router.GET("/download/:id", h.DownloadHandler)
	serverAddr := fmt.Sprintf(":%s", portString)
	log.Printf("Starting server on %s", serverAddr)
	router.Run(serverAddr)
}

func handler_healthz(c *gin.Context) {
	c.JSON(200, gin.H{"msg": "working correclty"})

}