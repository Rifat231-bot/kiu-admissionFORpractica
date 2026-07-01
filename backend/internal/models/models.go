package models

import (
	"time"

	"gorm.io/gorm"
)

type Role string

const (
	RoleUser  Role = "user"
	RoleAdmin Role = "admin"
)

type ApplicationStatus string

const (
	StatusNew       ApplicationStatus = "Новое"
	StatusReview    ApplicationStatus = "На рассмотрении"
	StatusApproved  ApplicationStatus = "Одобрено"
	StatusRejected  ApplicationStatus = "Отклонено"
	StatusDocuments ApplicationStatus = "Нужны документы"
)

type User struct {
	ID        uint           `gorm:"primarykey" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`

	Email        string `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string `gorm:"not null" json:"-"`
	FirstName    string `gorm:"not null" json:"first_name"`
	LastName     string `gorm:"not null" json:"last_name"`
	MiddleName   string `json:"middle_name"`
	Phone        string `json:"phone"`
	Role         Role   `gorm:"default:'user'" json:"role"`

	Applications []Application `json:"applications,omitempty"`
}

func (u *User) FullName() string {
	if u.MiddleName != "" {
		return u.LastName + " " + u.FirstName + " " + u.MiddleName
	}
	return u.LastName + " " + u.FirstName
}

type Application struct {
	ID        uint           `gorm:"primarykey" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`

	UserID        uint              `gorm:"not null" json:"user_id"`
	User          User              `json:"user,omitempty"`
	Faculty       string            `gorm:"not null" json:"faculty"`
	Program       string            `gorm:"not null" json:"program"`
	EducationForm string            `gorm:"not null" json:"education_form"`
	Description   string            `json:"description"`
	Status        ApplicationStatus `gorm:"default:'Новое'" json:"status"`

	PassportSeries     string    `json:"passport_series"`
	PassportNumber     string    `json:"passport_number"`
	PassportIssuedBy   string    `json:"passport_issued_by"`
	PassportIssuedDate string    `json:"passport_issued_date"`
	BirthDate          string    `json:"birth_date"`
	Birthplace         string    `json:"birthplace"`
	Citizenship        string    `json:"citizenship"`

	Documents     []Document      `json:"documents,omitempty"`
	StatusHistory []StatusHistory `json:"status_history,omitempty"`
}

type Document struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	CreatedAt time.Time `json:"created_at"`

	ApplicationID uint   `gorm:"not null" json:"application_id"`
	OriginalName  string `gorm:"not null" json:"original_name"`
	StoredName    string `gorm:"not null" json:"-"`
	FilePath      string `gorm:"not null" json:"file_path"`
	FileSize      int64  `json:"file_size"`
	MimeType      string `json:"mime_type"`
}

type StatusHistory struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	CreatedAt time.Time `json:"created_at"`

	ApplicationID uint              `gorm:"not null" json:"application_id"`
	ChangedByID   uint              `gorm:"not null" json:"changed_by_id"`
	ChangedBy     User              `json:"changed_by,omitempty"`
	FromStatus    ApplicationStatus `json:"from_status"`
	ToStatus      ApplicationStatus `gorm:"not null" json:"to_status"`
	Comment       string            `json:"comment"`
}