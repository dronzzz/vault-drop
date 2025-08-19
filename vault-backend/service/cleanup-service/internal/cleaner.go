package cleanup

import (
	"context"
	"database/sql"
	"log"
	"time"

	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/dronzzz/vault-drop/service/cleanup-service/internal/database"
	"github.com/google/uuid"
)

type CleanupService struct {
	DB       *database.Queries
	SQLDB    *sql.DB
	S3Client *s3.Client
	Bucket   string
}

func (s *CleanupService) MarkExpiredFiles() error {
	err := s.DB.MarkFilesExpired(context.Background(), sql.NullTime{
		Time:  time.Now(),
		Valid: true,
	})
	if err != nil {
		log.Printf("failed to mark files as expired %v", err)
		return err
	}

	return nil

}
func (s *CleanupService) ProcessExpiredFiles() error {

	expired_files, err := s.DB.GetExpiredFiles(context.Background())

	if err != nil {
		log.Printf("failed to get expired files %v", err)
		return err
	}

	for _, file := range expired_files {

		err = s.safelyDelete(file.ID, file.StorageKey)

		if err != nil {
			log.Printf("failed to delete file with ID :  %v  and s3 id :%v", file.ID, file.StorageKey)
			continue
		}

	}

	return nil

}

func (s *CleanupService) safelyDelete(file_id uuid.UUID, s3_key string) error {

	ctx := context.Background()
	tx, err := s.SQLDB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}

	qtx := s.DB.WithTx(tx)
	defer tx.Rollback()

	//tx 1
	err = qtx.DeleteFile(ctx, file_id)
	if err != nil {
		log.Printf("failed to delete file with ID : %v", err)

		return err
	}

	//tx 2
	err = s.DeleteFromS3(s3_key)
	if err != nil {
		log.Printf("failed to delete from s3 wiht it %v", err)
		err = s.DB.MarkDeletionFailed(ctx, file_id)
		if err != nil {
			log.Printf("failed to mark file %v as deletion_failed ", err)
		}
		return err
	}

	if err := tx.Commit(); err != nil {
		log.Printf("failed to commit transaction for file: %v, error: %v", file_id, err)
		return err
	}

	log.Printf("Successfully deleted file id : %v from db and key :%v from s3 ", file_id, s3_key)

	return nil

}
