package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"kiu-admission/internal/models"
	"kiu-admission/internal/services"
)

type AdminHandler struct {
	db           *gorm.DB
	emailService *services.EmailService
}

func NewAdminHandler(db *gorm.DB) *AdminHandler {
	return &AdminHandler{db: db, emailService: services.NewEmailService()}
}

type UpdateStatusRequest struct {
	Status  models.ApplicationStatus `json:"status" binding:"required"`
	Comment string                   `json:"comment"`
}

func (h *AdminHandler) GetAll(c *gin.Context) {
	status := c.Query("status")
	search := c.Query("search")

	query := h.db.Model(&models.Application{}).
		Preload("User").
		Preload("Documents")

	if status != "" {
		query = query.Where("status = ?", status)
	}
	if search != "" {
		query = query.Joins("JOIN users ON users.id = applications.user_id").
			Where("users.first_name ILIKE ? OR users.last_name ILIKE ? OR users.email ILIKE ?",
				"%"+search+"%", "%"+search+"%", "%"+search+"%")
	}

	var total int64
	query.Count(&total)

	var applications []models.Application
	query.Order("applications.created_at DESC").Find(&applications)

	c.JSON(http.StatusOK, gin.H{"applications": applications, "total": total})
}

func (h *AdminHandler) GetByID(c *gin.Context) {
	id := c.Param("id")

	var app models.Application
	if h.db.Preload("User").
		Preload("Documents").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Preload("ChangedBy").Order("created_at DESC")
		}).
		First(&app, id).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Заявление не найдено"})
		return
	}

	c.JSON(http.StatusOK, app)
}

func (h *AdminHandler) UpdateStatus(c *gin.Context) {
	adminID, _ := c.Get("user_id")
	id := c.Param("id")

	var req UpdateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var app models.Application
	if h.db.Preload("User").First(&app, id).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Заявление не найдено"})
		return
	}

	oldStatus := app.Status
	app.Status = req.Status

	if err := h.db.Save(&app).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось обновить статус"})
		return
	}

	history := models.StatusHistory{
		ApplicationID: app.ID,
		ChangedByID:   adminID.(uint),
		FromStatus:    oldStatus,
		ToStatus:      req.Status,
		Comment:       req.Comment,
	}
	h.db.Create(&history)

	go func() {
		h.emailService.SendStatusChangeEmail(app.User.Email, services.StatusChangeEmailData{
			FullName:      app.User.FullName(),
			ApplicationID: app.ID,
			NewStatus:     req.Status,
			Comment:       req.Comment,
			Year:          time.Now().Year(),
		})
	}()

	c.JSON(http.StatusOK, gin.H{
		"message":     "Статус успешно обновлён",
		"application": app,
		"history":     history,
	})
}

func (h *AdminHandler) GetStats(c *gin.Context) {
	var total int64
	h.db.Model(&models.Application{}).Count(&total)

	statuses := []models.ApplicationStatus{
		models.StatusNew, models.StatusReview, models.StatusApproved,
		models.StatusRejected, models.StatusDocuments,
	}

	byStatus := map[string]int64{}
	for _, s := range statuses {
		var count int64
		h.db.Model(&models.Application{}).Where("status = ?", s).Count(&count)
		byStatus[string(s)] = count
	}

	c.JSON(http.StatusOK, gin.H{"total": total, "by_status": byStatus})
}