package configs

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port         string
	Bucket       string
	DB_URL       string
	FRONTEND_URL string
}

const defaultPort = "9000"

func LoadConfig() Config {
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

	db_URL := os.Getenv("DB_URL")
	if db_URL == "" {
		log.Fatal("DB_URL is not found in the environment ")
	}

	Frontend_URL := os.Getenv("FRONTEND_URL")
	if Frontend_URL == "" {
		log.Fatal("FRONTEND_URL is not found in the environment ")
	}

	return Config{
		Port:         portString,
		Bucket:       bucket,
		DB_URL:       db_URL,
		FRONTEND_URL: Frontend_URL,
	}

}
