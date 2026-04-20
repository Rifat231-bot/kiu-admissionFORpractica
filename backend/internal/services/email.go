package services

import (
	"bytes"
	"fmt"
	"html/template"
	"net/smtp"
	"os"

	"kiu-admission/internal/models"
)

type EmailService struct {
	host, port, username, password, from string
}

func NewEmailService() *EmailService {
	return &EmailService{
		host:     getEnvOrDefault("SMTP_HOST", "smtp.gmail.com"),
		port:     getEnvOrDefault("SMTP_PORT", "587"),
		username: getEnvOrDefault("SMTP_USERNAME", ""),
		password: getEnvOrDefault("SMTP_PASSWORD", ""),
		from:     getEnvOrDefault("SMTP_FROM", "noreply@kiu.kg"),
	}
}

const emailTemplate = `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  body{font-family:Arial,sans-serif;color:#333;max-width:600px;margin:0 auto}
  .header{background:#1a3a6b;color:white;padding:20px;border-radius:8px 8px 0 0}
  .content{background:#f9f9f9;padding:20px;border:1px solid #ddd}
  .info-row{margin:10px 0;padding:10px;background:white;border-radius:4px;border-left:3px solid #1a3a6b}
  .comment{background:#fff3cd;border-left:3px solid #ffc107;padding:10px;margin-top:15px;border-radius:4px}
  .footer{background:#eee;padding:15px;text-align:center;font-size:12px;color:#777;border-radius:0 0 8px 8px}
</style></head>
<body>
  <div class="header">
    <h2 style="margin:0">КИУ — Система подачи заявлений</h2>
    <p style="margin:5px 0 0">Уведомление об изменении статуса</p>
  </div>
  <div class="content">
    <p>Уважаемый(ая) <strong>{{.FullName}}</strong>,</p>
    <p>Статус вашего заявления был изменён.</p>
    <div class="info-row"><strong>Номер заявления:</strong> #{{.ApplicationID}}</div>
    <div class="info-row"><strong>Новый статус:</strong> {{.NewStatus}}</div>
    {{if .Comment}}
    <div class="comment"><strong>Комментарий администратора:</strong><br>{{.Comment}}</div>
    {{end}}
    <p style="margin-top:20px">Войдите в личный кабинет для подробностей.</p>
  </div>
  <div class="footer">© {{.Year}} Кыргызско-Индийский Университет | kiu.kg</div>
</body></html>`

type StatusChangeEmailData struct {
	FullName      string
	ApplicationID uint
	NewStatus     models.ApplicationStatus
	Comment       string
	Year          int
}

func (s *EmailService) SendStatusChangeEmail(to string, data StatusChangeEmailData) error {
	tmpl, err := template.New("email").Parse(emailTemplate)
	if err != nil {
		return err
	}

	var body bytes.Buffer
	if err := tmpl.Execute(&body, data); err != nil {
		return err
	}

	subject := fmt.Sprintf("Статус заявления #%d изменён — %s", data.ApplicationID, data.NewStatus)
	msg := []byte(fmt.Sprintf(
		"To: %s\r\nFrom: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s",
		to, s.from, subject, body.String(),
	))

	if s.username == "" {
		fmt.Printf("[EMAIL DEV] To: %s | Subject: %s\n", to, subject)
		return nil
	}

	auth := smtp.PlainAuth("", s.username, s.password, s.host)
	return smtp.SendMail(s.host+":"+s.port, auth, s.from, []string{to}, msg)
}

func getEnvOrDefault(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}