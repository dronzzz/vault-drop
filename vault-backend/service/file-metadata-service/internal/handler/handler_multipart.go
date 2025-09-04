package handler

import (
	"context"
	"database/sql"
	"log"
	"math"
	"net/http"
	"strconv"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/aws-sdk-go-v2/service/s3/types"
	"github.com/dronzzz/vault-drop/service/file-metadata-service/internal/database"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type initMultipartReq struct {
	Filename     string `json:"filename" binding:"required"`
	MaxDownloads int    `json:"maxDownloads"`
	ExpiresAt    int    `json:"expiresAt" binding:"required"`
	Status       string `json:"status" binding:"required"`
	ContentType  string `json:"contentType" binding:"required"`
	Size         int64  `json:"size" binding:"required"`
}

type UploadCacheType struct {
	uploadId  string
	partSize  int64
	partCount int64
}

var expiryoptions = map[int]time.Duration{
	1:  1 * time.Hour,
	3:  3 * time.Hour,
	6:  6 * time.Hour,
	12: 12 * time.Hour,
	24: 24 * time.Hour,
	48: 48 * time.Hour,
}

func (h *Handler) calculatePartSize(fileSize int64) (int64, int64) {

	var PartSize int64
	switch {
	case fileSize <= 100*1024*1024: // <= 100MB
		PartSize = 5 * 1024 * 1024 // 5MB
	case fileSize <= 500*1024*1024: // <=500MB
		PartSize = 10 * 1024 * 1024 // 10MB
	case fileSize <= 10*1024*1024*1024: // <= 1GB
		PartSize = 20 * 1024 * 1024 // 15MB
	case fileSize <= 5*1024*1024*1024: // <= 5GB
		PartSize = 20 * 1024 * 1024 // 20MB
	case fileSize <= 10*1024*1024*1024: //  <= 10GB
		PartSize = 64 * 1024 * 1024 // 64MB
	default: //  >  10GB
		PartSize = h.UploadConfig.MaxPartSize
	}

	estimatedParts := int64(math.Ceil(float64(fileSize) / float64(PartSize)))
	if h.UploadConfig.MaxParts < estimatedParts {

		PartSize = int64(float64(fileSize) / float64(h.UploadConfig.MaxParts))

	}

	finalPartCount := int64(math.Ceil(float64(fileSize) / float64(PartSize)))

	return PartSize, finalPartCount

}
func (h *Handler) GetChunkSizeMultipartUploadHandler(c *gin.Context) {
	sizeStr := c.Query("size")
	log.Printf("the size to be chunked is %v", sizeStr)
	if sizeStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing 'size' query parameter"})
		return
	}

	size, err := strconv.ParseInt(sizeStr, 10, 64)
	if err != nil || size <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid 'size' query parameter"})
		return
	}
	partSize, _ := h.calculatePartSize(size)
	c.JSON(http.StatusOK, gin.H{"partSize": partSize})
}

func (h *Handler) InitiateMultipartUploadHandler(c *gin.Context) {

	var req initMultipartReq

	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("Failed to bind JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}
	log.Printf("data %v", req)

	duration, ok := expiryOptions[req.ExpiresAt]
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid expiry value"})
		return

	}
	key := uuid.New().String()

	log.Printf("the no of max downloads are %v", req.MaxDownloads)

	expiresAt := time.Now().Add(duration)

	partSize, partCount := h.calculatePartSize(req.Size)

	output, err := h.S3Client.CreateMultipartUpload(context.TODO(), &s3.CreateMultipartUploadInput{
		Bucket:      aws.String(h.Bucket),
		Key:         aws.String(key),
		ContentType: aws.String(req.ContentType),
	})
	if err != nil {
		log.Printf("failed to create mulipart uploadId : %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create multipart upload: "})
		return
	}

	log.Print("partsize", partSize)
	log.Print("partcount", partCount)
	log.Printf("output %+v", *output.UploadId)

	file, err := h.DB.CreateFile(c.Request.Context(), database.CreateFileParams{
		ID:           uuid.New(),
		CreatedAt:    time.Now().UTC(),
		StorageKey:   key,
		Filename:     sql.NullString{String: req.Filename, Valid: true},
		ExpiresAt:    sql.NullTime{Time: expiresAt, Valid: true},
		MaxDownloads: sql.NullInt32{Int32: int32(req.MaxDownloads), Valid: true},
		Status:       req.Status,
		ContentType:  sql.NullString{String: req.ContentType, Valid: true},
		SizeBytes:    sql.NullInt64{Int64: req.Size, Valid: true},
		PartSize:     sql.NullInt64{Int64: partSize, Valid: true},
		PartCount:    sql.NullInt64{Int64: partCount, Valid: true},
		UploadID:     sql.NullString{String: *output.UploadId, Valid: true},
	})

	if err != nil {
		log.Printf("Failed to create entry in db with id %s: %v", key, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create file record"})
		return
	}

	log.Printf("File updated successfully: %+v", file)

	h.UploadCache.Store(key, UploadCacheType{
		uploadId:  *output.UploadId,
		partSize:  partSize,
		partCount: partCount,
	})

	c.JSON(http.StatusOK, gin.H{"uploadId": *output.UploadId, "partSize": partSize, "key": key, "fileId": file.ID})

}

type GetPartReq struct {
	UploadId   string `json:"uploadId" binding:"required"`
	PartNumber int32  `json:"partNumber" binding:"required"`
	Key        string `json:"key" binding:"required"`
}
type PartUploadURL struct {
	PartNumber int32  `json:"partNumber"`
	URL        string `json:"url"`
}

func (h *Handler) GetPartPresingedUploadHandler(c *gin.Context) {

	var req GetPartReq

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	cacheValue, ok := h.UploadCache.Load(req.Key)
	if !ok {
		partInfo, err := h.DB.GetPartMetadata(c.Request.Context(), req.Key)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "DB down"})
			return
		}
		h.UploadCache.Store(req.Key, UploadCacheType{
			uploadId:  req.UploadId,
			partSize:  partInfo.PartSize.Int64,
			partCount: partInfo.PartCount.Int64,
		})

		cacheValue, _ = h.UploadCache.Load(req.Key)
	}

	cache := cacheValue.(UploadCacheType)
	log.Printf("req partno %v and cachepartnumber %v", req.PartNumber, cache.partCount)

	if req.PartNumber > int32(cache.partCount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid part no"})
		return
	}
	urls := make([]PartUploadURL, 0, 10)
	end := int32(math.Min(float64(req.PartNumber)+10, float64(cache.partCount)))
	presignClient := s3.NewPresignClient(h.S3Client)

	for partNo := req.PartNumber; partNo <= end; partNo++ {
		res, err := presignClient.PresignUploadPart(context.TODO(), &s3.UploadPartInput{
			Bucket:     aws.String(h.Bucket),
			Key:        aws.String(req.Key),
			PartNumber: aws.Int32(int32(partNo)),
			UploadId:   aws.String(req.UploadId),
		}, s3.WithPresignExpires(15*time.Minute))

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate presigned URL"})
			return
		}

		urls = append(urls, PartUploadURL{
			PartNumber: partNo,
			URL:        res.URL,
		})

	}
	log.Printf("Upload ursl are %v", urls)

	c.JSON(http.StatusOK, gin.H{"Upload_urls": urls})

}

type CompleteMultipartReq struct {
	UploadId string `json:"uploadId" binding:"required"`
	Key      string `json:"key" binding:"required"`
	Parts    []struct {
		ETag       string `json:"etag"`
		PartNumber int32  `json:"partNumber"`
	} `json:"parts" binding:"required"`
	FileID uuid.UUID `json:"fileId" binding:"required"`
}

func (h *Handler) CompleteMultipartUploadHandler(c *gin.Context) {
	var req CompleteMultipartReq

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return

	}
	cacheValue, ok := h.UploadCache.Load(req.Key)

	if !ok {
		partInfo, err := h.DB.GetPartMetadata(c.Request.Context(), req.Key)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "DB down"})
			return
		}
		h.UploadCache.Store(req.Key, UploadCacheType{
			uploadId:  req.UploadId,
			partSize:  partInfo.PartSize.Int64,
			partCount: partInfo.PartCount.Int64,
		})

		cacheValue, _ = h.UploadCache.Load(req.Key)

	}

	cache := cacheValue.(UploadCacheType)

	log.Printf("req partno %v and cachepartnumber %v", req.Parts, cache.partCount)
	if len(req.Parts) > int(cache.partCount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Too many parts"})
		//abort
		return
	} else if len(req.Parts) < int(cache.partCount) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing parts"})
		return
	}

	completedParts := make([]types.CompletedPart, 0, int(cache.partCount))

	for _, part := range req.Parts {
		log.Printf("Part number is %v  and etag is %v ", part.PartNumber, part.ETag)
		completedParts = append(completedParts, types.CompletedPart{
			ETag:       aws.String(part.ETag),
			PartNumber: aws.Int32(part.PartNumber),
		})
	}

	_, err := h.S3Client.CompleteMultipartUpload(context.TODO(), &s3.CompleteMultipartUploadInput{
		Bucket:   aws.String(h.Bucket),
		Key:      aws.String(req.Key),
		UploadId: aws.String(req.UploadId),
		MultipartUpload: &types.CompletedMultipartUpload{
			Parts: completedParts,
		},
	})

	if err != nil {
		log.Printf("failed to compelte mulitpart %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete multipart upload"})

		return
	}

	if err := h.updateStatus(c.Request.Context(), "active", req.FileID); err != nil {
		log.Printf("Failed to update status: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update file record"})
		return
	}
	h.UploadCache.Delete(req.Key)

	c.JSON(http.StatusOK, gin.H{"msg": "successfully completed mulitpart uplaod"})

}

type AbortMultipartReq struct {
	UploadId string    `json:"uploadId" binding:"required"`
	Key      string    `json:"key" binding:"required"`
	FileID   uuid.UUID `json:"fileId" binding:"required"`
}

func (h *Handler) AbortMultipartUploadHandler(c *gin.Context) {
	var req AbortMultipartReq

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	_, err := h.S3Client.AbortMultipartUpload(c.Request.Context(), &s3.AbortMultipartUploadInput{
		Bucket:   aws.String(h.Bucket),
		Key:      aws.String(req.Key),
		UploadId: aws.String(req.UploadId),
	})
	if err != nil {
		log.Printf("Failed to abort multipart upload: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to abort upload"})
		return
	}

	if err := h.updateStatus(c.Request.Context(), "delete", req.FileID); err != nil {
		log.Printf("Failed to update status: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update file record"})
		return
	}

	h.UploadCache.Delete(req.Key)

	log.Printf("Multipart upload aborted for key: %s", req.Key)
	c.JSON(http.StatusOK, gin.H{"msg": "Upload aborted"})

}

type ListMultipartReq struct {
	UploadId string `json:"uploadId" binding:"required"`
	Key      string `json:"key" binding:"required"`
}
type ListResponseType struct {
	PartNumber int32  `json:"PartNumber"`
	Size       int64  `json:"Size"`
	ETag       string `json:"ETag"`
}

func (h *Handler) ListMultipartUploadHandler(c *gin.Context) {

	var req ListMultipartReq

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	output, err := h.S3Client.ListParts(c.Request.Context(), &s3.ListPartsInput{
		Bucket:   aws.String(h.Bucket),
		Key:      aws.String(req.Key),
		UploadId: aws.String(req.UploadId),
	})

	if err != nil {
		log.Printf("Failed to get list : %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get list"})
		return
	}

	responseParts := make([]ListResponseType, 0, len(output.Parts))

	for _, p := range output.Parts {

		partNumber := int32(0)
		if p.PartNumber != nil {
			partNumber = *p.PartNumber
		}
		size := int64(0)
		if p.Size != nil {
			size = *p.Size
		}
		responseParts = append(responseParts, ListResponseType{
			PartNumber: partNumber,
			Size:       size,
			ETag:       aws.ToString(p.ETag),
		})

	}

	c.JSON(http.StatusOK, gin.H{"parts": responseParts})

}
