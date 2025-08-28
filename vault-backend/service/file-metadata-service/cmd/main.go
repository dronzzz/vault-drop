package main

import (
	"fmt"
	"log"
	"time"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/handler"
	configs "github.com/dronzzz/vault-drop/shared/config"
	s3_client "github.com/dronzzz/vault-drop/shared/s3"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"github.com/ulule/limiter/v3"
	ginlimiter "github.com/ulule/limiter/v3/drivers/middleware/gin"
	memory "github.com/ulule/limiter/v3/drivers/store/memory"
)

func main() {

	cfg := configs.LoadConfig()
	dbConn := configs.NewDatabaseInstance(cfg.DB_URL)
	db := database.New(dbConn)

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

	corsConfig := cors.Config{
		AllowOrigins:  []string{cfg.FRONTEND_URL},
		AllowMethods:  []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:  []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders: []string{"Content-Length"},
		MaxAge:        12 * time.Hour,
	}

	router.Use(cors.New(corsConfig))

	rate, _ := limiter.NewRateFromFormatted("40-M")
	store := memory.NewStore()
	middleware := ginlimiter.NewMiddleware(limiter.New(store, rate))
	router.Use(middleware)

	router.GET("/upload", h.UploadHandler)
	router.POST("/upload_register", h.UploadCommitHandler)
	router.POST("/update_status", h.UpdateStatusHandler)
	router.GET("/healthz", handler_healthz)
	router.GET("/metadata/:id", h.MetadataHandler)
	router.GET("/download/:id", h.DownloadHandler)
	serverAddr := fmt.Sprintf(":%s", cfg.Port)
	log.Printf("Starting server on %s", serverAddr)
	router.Run(serverAddr)
}

func handler_healthz(c *gin.Context) {
	c.JSON(200, gin.H{"msg": "online"})

}
