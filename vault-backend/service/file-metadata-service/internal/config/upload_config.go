package file_config

import (
	"log"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type UploadConfig struct {
	MaxPartSize          int64
	MaxParts             int64
	MinPartSize          int64
	MaxMultipartFileSize int64
	// ExpiryDuration       int32
}

func LoadUploadConfig() UploadConfig {
	cfg := UploadConfig{
		MaxPartSize:          getEnv("MAX_PART_SIZE", 100*1024*1024), // 100MB
		MinPartSize:          getEnv("MIN_PART_SIZE", 5*1024*1024), // 5MB
		MaxParts:             getEnv("MAX_PARTS", 10000),
		MaxMultipartFileSize: getEnv("MAX_MULTIPART_FILE_SIZE", 5*1024*1024*1024), // 5GB
		// ExpiryDuration:  getEnv("ExpiryDuration",15),
	}
	return cfg
}

func getEnv(name string, defaultValue int64) int64 {

	err := godotenv.Load(".env")
	if err != nil {
		log.Printf("Warning: .env file not found: %v", err)
	}

	val := os.Getenv(name)
	if val == "" {
		log.Printf("%v not found in environment, using default: %s", defaultValue)
		return defaultValue
	}
	v, err := strconv.ParseInt(val, 10, 64)
	if err != nil {
		log.Printf("%v is not of type int64", val)
		return defaultValue
	}
	return v

}
