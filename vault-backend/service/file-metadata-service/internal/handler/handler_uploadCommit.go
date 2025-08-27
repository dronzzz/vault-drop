package handler

import (
	"database/sql"
	"log"
	"net/http"
	"time"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
)

type parameters struct {
	Filename     string `json:"filename" binding:"required"`
	MaxDownloads int    `json:"max_downloads"`
	ExpiresAt    int    `json:"expires_at"`
	Status       string `json:"status" binding:"required"`
	ContentType  string `json:"content_type" binding:"required"`
	StorageKey   string `json:"storage_key" binding:"required"`
	Size         int64  `json:"size" binding:"required"`
}

var expiryOptions = map[int]time.Duration{
	1:  1 * time.Hour,
	3:  3 * time.Hour,
	6:  6 * time.Hour,
	12: 12 * time.Hour,
	24: 24 * time.Hour,
	48: 48 * time.Hour,
}

func (h *Handler) UploadCommitHandler(c *gin.Context) {

	var params parameters

	if err := c.ShouldBindJSON(&params); err != nil {
		log.Printf("Failed to bind JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	duration, ok := expiryOptions[params.ExpiresAt]
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid expiry value"})
		return

	}

	log.Printf("the no of max downloads are %v", params.MaxDownloads)

	expiresAt := time.Now().Add(duration)

	file, err := h.DB.UpdatePendingFile(c.Request.Context(), database.UpdatePendingFileParams{
		StorageKey:   params.StorageKey,
		Filename:     sql.NullString{String: params.Filename, Valid: true},
		ExpiresAt:    sql.NullTime{Time: expiresAt, Valid: true},
		MaxDownloads: sql.NullInt32{Int32: int32(params.MaxDownloads), Valid: true},
		Status:       params.Status,
		ContentType:  sql.NullString{String: params.ContentType, Valid: true},
		SizeBytes:    sql.NullInt64{Int64: params.Size, Valid: true},
	})

	if err != nil {
		log.Printf("Failed to update entry in db with id %s: %v", params.StorageKey, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update file record"})
		return
	}

	log.Printf("File updated successfully: %+v", file)
	c.JSON(http.StatusOK, gin.H{
		"msg":         "File upload completed successfully",
		"file_id":     file.ID,
		"storage_key": file.StorageKey,
	})

}
