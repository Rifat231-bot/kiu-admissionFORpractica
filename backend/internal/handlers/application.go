package handlers

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"kiu-admission/internal/models"
	"kiu-admission/internal/services"
)

type ApplicationHandler struct {
	db         *gorm.DB
	pdfService *services.PDFService
}

func NewApplicationHandler(db *gorm.DB) *ApplicationHandler {
	return &ApplicationHandler{db: db, pdfService: services.NewPDFService()}
}

type CreateApplicationRequest struct {
	Faculty       string `form:"faculty" binding:"required"`
	Program       string `form:"program" binding:"required"`
	EducationForm string `form:"education_form" binding:"required"`
	Description   string `form:"description"`

	PassportSeries     string `form:"passport_series"`
	PassportNumber     string `form:"passport_number"`
	PassportIssuedBy   string `form:"passport_issued_by"`
	PassportIssuedDate string `form:"passport_issued_date"`
	BirthDate          string `form:"birth_date"`
	Birthplace         string `form:"birthplace"`
	Citizenship        string `form:"citizenship"`
}

func (h *ApplicationHandler) Create(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var req CreateApplicationRequest
	if err := c.ShouldBind(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	app := models.Application{
		UserID:        userID.(uint),
		Faculty:       req.Faculty,
		Program:       req.Program,
		EducationForm: req.EducationForm,
		Description:   req.Description,
		Status:        models.StatusNew,

		PassportSeries:     req.PassportSeries,
		PassportNumber:     req.PassportNumber,
		PassportIssuedBy:   req.PassportIssuedBy,
		PassportIssuedDate: req.PassportIssuedDate,
		BirthDate:          req.BirthDate,
		Birthplace:         req.Birthplace,
		Citizenship:        req.Citizenship,
	}

	if err := h.db.Create(&app).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create application"})
		return
	}

	h.db.Create(&models.StatusHistory{
		ApplicationID: app.ID,
		ChangedByID:   userID.(uint),
		FromStatus:    "",
		ToStatus:      models.StatusNew,
		Comment:       "Заявление подано",
	})

	form, err := c.MultipartForm()
	if err == nil && form != nil && len(form.File["documents"]) > 0 {
		uploadDir := fmt.Sprintf("./uploads/%d", app.ID)
		if err := os.MkdirAll(uploadDir, 0755); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create upload directory"})
			return
		}

		for _, fileHeader := range form.File["documents"] {
			if fileHeader.Size > services.MaxFileSize {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Файл '%s' превышает лимит 5 МБ", fileHeader.Filename),
				})
				return
			}

			ext := strings.ToLower(filepath.Ext(fileHeader.Filename))
			if !services.AllowedExtensions[ext] {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Файл '%s': недопустимый формат. Разрешены: PDF, JPG, PNG", fileHeader.Filename),
				})
				return
			}

			file, err := fileHeader.Open()
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось открыть файл"})
				return
			}
			defer file.Close()

			mimeType, err := services.ValidateFileContent(file)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Файл '%s': %s", fileHeader.Filename, err.Error()),
				})
				return
			}

			storedName := uuid.New().String() + ext
			filePath := filepath.Join(uploadDir, storedName)

			if err := c.SaveUploadedFile(fileHeader, filePath); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось сохранить файл"})
				return
			}

			h.db.Create(&models.Document{
				ApplicationID: app.ID,
				OriginalName:  fileHeader.Filename,
				StoredName:    storedName,
				FilePath:      filePath,
				FileSize:      fileHeader.Size,
				MimeType:      mimeType,
			})
		}
	}

	h.db.Preload("Documents").Preload("StatusHistory").First(&app, app.ID)
	c.JSON(http.StatusCreated, app)
}

func (h *ApplicationHandler) GetMyApplications(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var applications []models.Application
	h.db.Where("user_id = ?", userID).
		Preload("Documents").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Order("created_at DESC")
		}).
		Order("created_at DESC").
		Find(&applications)

	c.JSON(http.StatusOK, gin.H{"applications": applications, "total": len(applications)})
}

func (h *ApplicationHandler) GetByID(c *gin.Context) {
	userID, _ := c.Get("user_id")
	id := c.Param("id")

	var app models.Application
	if h.db.Where("id = ? AND user_id = ?", id, userID).
		Preload("Documents").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Preload("ChangedBy").Order("created_at DESC")
		}).
		First(&app).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Заявление не найдено"})
		return
	}

	c.JSON(http.StatusOK, app)
}

func (h *ApplicationHandler) GetStatusHistory(c *gin.Context) {
	userID, _ := c.Get("user_id")
	id := c.Param("id")

	var app models.Application
	if h.db.Where("id = ? AND user_id = ?", id, userID).First(&app).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Заявление не найдено"})
		return
	}

	var history []models.StatusHistory
	h.db.Where("application_id = ?", id).
		Preload("ChangedBy").
		Order("created_at DESC").
		Find(&history)

	c.JSON(http.StatusOK, gin.H{"history": history})
}

func (h *ApplicationHandler) ExportPDF(c *gin.Context) {
	userID, _ := c.Get("user_id")
	id := c.Param("id")

	var app models.Application
	if h.db.Where("id = ? AND user_id = ?", id, userID).
		Preload("User").
		Preload("Documents").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Preload("ChangedBy").Order("created_at ASC")
		}).
		First(&app).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Заявление не найдено"})
		return
	}

	pdfBytes, err := h.pdfService.GenerateApplicationPDF(app)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось сгенерировать PDF"})
		return
	}

	filename := fmt.Sprintf("application_%d_%s.pdf", app.ID, time.Now().Format("20060102"))
	c.Header("Content-Disposition", "attachment; filename="+filename)
	c.Data(http.StatusOK, "application/pdf", pdfBytes)
}

// compile-time check to suppress unused import error
var _ = strconv.Itoa