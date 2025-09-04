package handler

import (
	"context"
	"log"
	"net/http"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type params struct {
	FileID uuid.UUID `json:"fileId" binding:"required"`
	Status string    `json:"status" binding:"required"`
}

func (h *Handler) UpdateStatusHandler(c *gin.Context) {

	var req params

	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("Failed to bind JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	if err := h.updateStatus(c.Request.Context(), req.Status, req.FileID); err != nil {
		log.Printf("Failed to update status: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update file record"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"msg": "Updated Status"})

}
func (h *Handler) updateStatus(ctx context.Context, status string, fileId uuid.UUID) error {
	return h.DB.UpdateFileStatus(ctx, database.UpdateFileStatusParams{
		Status: status,
		ID:     fileId,
	})
}
