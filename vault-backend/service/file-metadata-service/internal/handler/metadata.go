package handler

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type FileMetadataResponse struct {
	ID           string    `json:"id"`
	StorageKey   string    `json:"storage_key"`
	Filename     string    `json:"filename"`
	ContentType  string    `json:"content_type"`
	SizeBytes    int64     `json:"size_bytes"`
	MaxDownloads int32     `json:"max_downloads"`
	Status       string    `json:"status"`
	ExpiresAt    time.Time `json:"expires_at"`
	CreatedAt    time.Time `json:"created_at"`
}

func (h *Handler) MetadataHandler(c *gin.Context) {
	file_id := c.Param("id")

	if file_id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}

	fileUUID, err := uuid.Parse(file_id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid file ID format"})
		return
	}

	file, err := h.getMetadata(c.Request.Context(), fileUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "File not Found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"metadata": h.toFileMetadataResponse(file)})

}

func (h *Handler) getMetadata(ctx context.Context, id uuid.UUID) (database.File, error) {

	file, err := h.DB.GetFileMetadata(ctx, id)

	if err != nil {
		log.Printf("failed to get entry from db or entry doesn't exist: %v", err)
		return database.File{}, fmt.Errorf("file not found%w", err)
	}

	return file, nil

}

func (h *Handler) toFileMetadataResponse(file database.File) FileMetadataResponse {
	return FileMetadataResponse{
		ID:           file.ID.String(),
		StorageKey:   file.StorageKey,
		Filename:     file.Filename.String,
		ContentType:  file.ContentType.String,
		SizeBytes:    file.SizeBytes.Int64,
		MaxDownloads: file.MaxDownloads.Int32,
		Status:       file.Status,
		ExpiresAt:    file.ExpiresAt.Time,
		CreatedAt:    file.CreatedAt,
	}
}
