package configs

import (
	"database/sql"
	"log"
	// _ "github.com/lib/pq"
)

func NewDatabaseInstance(db_URL string)*sql.DB {

	conn, err := sql.Open("postgres", db_URL)
	if err != nil {
		log.Fatal("error while connecting to DB", err)
	}

	return conn
}
