package handler

import (
	"log"
	"net/http"

	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type params struct {
	FileID uuid.UUID `json:"file_id" binding:"required"`
	Status string    `json:"status" binding:"required"`
}

func (h *Handler) UpdateStatusHandler(c *gin.Context) {

	var req params

	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("Failed to bind JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	err := h.DB.UpdateFileStatus(c.Request.Context(), database.UpdateFileStatusParams{
		Status: req.Status,
		ID:     req.FileID,
	})
	if err != nil {

		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update file record"})
		return

	}

	c.JSON(http.StatusOK, gin.H{"msg": "Updated Status"})

}
