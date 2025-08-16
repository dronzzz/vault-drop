package configs

import (
	"database/sql"
	"log"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	// _ "github.com/lib/pq"
)

func NewDatabaseInstance(db_URL string) *database.Queries {

	conn, err := sql.Open("postgres", db_URL)
	if err != nil {
		log.Fatal("error while connecting to DB", err)
	}

	return database.New(conn)
}
