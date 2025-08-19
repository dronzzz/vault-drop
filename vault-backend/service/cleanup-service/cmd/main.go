package main

import (
	"log"
	"time"

	cleanup "github.com/dronzzz/vault-drop/service/cleanup-service/internal"
	"github.com/dronzzz/vault-drop/service/cleanup-service/internal/database"
	configs "github.com/dronzzz/vault-drop/shared/config"
	s3_client "github.com/dronzzz/vault-drop/shared/s3"
	_ "github.com/lib/pq"
)

func main() {

	cfg := configs.LoadConfig()
	dbConn := configs.NewDatabaseInstance(cfg.DB_URL)
	db := database.New(dbConn)
	s3client, err := s3_client.GetClient()
	if err != nil {
		log.Fatal("Failed to create S3 client:", err)
	}

	cleanupService := cleanup.CleanupService{
		DB:       db,
		SQLDB:    dbConn,
		S3Client: s3client,
		Bucket:   cfg.Bucket,
	}

	expireTicker := time.NewTicker(20 * time.Minute)
	processTicker := time.NewTicker(1 * time.Hour)

	defer expireTicker.Stop()
	defer processTicker.Stop()

	log.Printf("Cleanup Serive has started ..")
	cleanupService.MarkExpiredFiles()
	cleanupService.ProcessExpiredFiles()

	for {
		select {
		case <-expireTicker.C:
			log.Println("Running cron expire ...")
			cleanupService.MarkExpiredFiles()
		case <-processTicker.C:
			log.Println("processing Expired files")
			cleanupService.ProcessExpiredFiles()
		}
	}

}
