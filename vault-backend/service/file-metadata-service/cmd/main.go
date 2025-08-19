package main

import (
	"fmt"
	"log"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/handler"
	configs "github.com/dronzzz/vault-drop/shared/config"
	s3_client "github.com/dronzzz/vault-drop/shared/s3"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)



func main() {
	
	cfg := configs.LoadConfig()
	dbConn :=  configs.NewDatabaseInstance(cfg.DB_URL)
	db :=   database.New(dbConn)

	s3client, err := s3_client.GetClient()
	if err != nil {
		log.Fatal("Failed to create S3 client:", err)
	}

	h := handler.Handler{
		DB:       db,
		S3Client: s3client,
		Bucket:   cfg.Bucket,
	}

	router := gin.Default()

	router.POST("/upload", h.UploadHandler)
	router.POST("/upload_complete", h.UploadCompleteHandler)
	router.GET("/healthz", handler_healthz)
	router.GET("/metadata/:id", h.MetadataHandler)
	router.GET("/download/:id", h.DownloadHandler)
	serverAddr := fmt.Sprintf(":%s", cfg.Port)
	log.Printf("Starting server on %s", serverAddr)
	router.Run(serverAddr)
}

func handler_healthz(c *gin.Context) {
	c.JSON(200, gin.H{"msg": "working correclty"})

}
