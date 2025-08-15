package configs

import (
	"database/sql"
	"log"
	"os"

	"github.com/dronzzz/vault-drop/internal/database"
	// _ "github.com/lib/pq"
)

func NewDatabaseInstance() *database.Queries {
	db_URL := os.Getenv("DB_URL")
	if db_URL == "" {
		log.Fatal("DB_URL is not found in the environment ")
	}

	conn, err := sql.Open("postgres", db_URL)
	if err != nil {
		log.Fatal("error while connecting to DB", err)
	}

	return database.New(conn)
}