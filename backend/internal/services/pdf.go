package services

import (
	"bytes"
	"fmt"
	"time"

	"github.com/jung-kurt/gofpdf"

	"kiu-admission/internal/models"
)

type PDFService struct{}

func NewPDFService() *PDFService { return &PDFService{} }

func (s *PDFService) GenerateApplicationPDF(app models.Application) ([]byte, error) {
	pdf := gofpdf.New("P", "mm", "A4", "")
	// Если используете кириллицу — подключите UTF8 шрифт:
	// pdf.AddUTF8Font("DejaVu", "", "fonts/DejaVuSans.ttf")
	// pdf.AddUTF8Font("DejaVu", "B", "fonts/DejaVuSans-Bold.ttf")
	// pdf.SetFont("DejaVu", "", 11)
	// Для простоты используем встроенный:
	pdf.SetFont("Helvetica", "", 11)
	pdf.AddPage()
	pdf.SetMargins(20, 20, 20)

	// Header
	pdf.SetFillColor(26, 58, 107)
	pdf.SetTextColor(255, 255, 255)
	pdf.SetFont("Helvetica", "B", 14)
	pdf.CellFormat(0, 12, "Kyrgyz-Indian University (KIU)", "", 1, "C", true, 0, "")
	pdf.SetFont("Helvetica", "", 10)
	pdf.CellFormat(0, 8, "Admission Application System", "", 1, "C", true, 0, "")
	pdf.Ln(4)

	pdf.SetTextColor(0, 0, 0)
	pdf.SetFillColor(240, 244, 255)
	pdf.SetFont("Helvetica", "B", 13)
	pdf.CellFormat(0, 10, fmt.Sprintf("Application #%d", app.ID), "", 1, "C", true, 0, "")
	pdf.Ln(4)

	section := func(title string) {
		pdf.SetFillColor(230, 235, 245)
		pdf.SetFont("Helvetica", "B", 10)
		pdf.CellFormat(0, 8, title, "", 1, "L", true, 0, "")
		pdf.Ln(2)
	}

	row := func(label, value string) {
		pdf.SetFont("Helvetica", "B", 9)
		pdf.CellFormat(55, 7, label+":", "", 0, "L", false, 0, "")
		pdf.SetFont("Helvetica", "", 9)
		pdf.CellFormat(0, 7, value, "", 1, "L", false, 0, "")
	}

	section("Applicant Information")
	row("Full Name", app.User.FullName())
	row("Email", app.User.Email)
	row("Phone", app.User.Phone)
	pdf.Ln(4)

	section("Passport Data")
	if app.PassportSeries != "" || app.PassportNumber != "" {
		row("Passport", app.PassportSeries+" "+app.PassportNumber)
	}
	if app.PassportIssuedBy != "" {
		row("Issued By", app.PassportIssuedBy)
	}
	if app.PassportIssuedDate != "" {
		row("Issued Date", app.PassportIssuedDate)
	}
	if app.BirthDate != "" {
		row("Birth Date", app.BirthDate)
	}
	if app.Birthplace != "" {
		row("Birthplace", app.Birthplace)
	}
	if app.Citizenship != "" {
		row("Citizenship", app.Citizenship)
	}
	pdf.Ln(4)

	section("Application Details")
	row("Submitted", app.CreatedAt.Format("02.01.2006 15:04"))
	row("Faculty", app.Faculty)
	row("Program", app.Program)
	row("Education Form", app.EducationForm)
	pdf.Ln(4)

	if app.Description != "" {
		section("Statement")
		pdf.SetFont("Helvetica", "", 9)
		pdf.MultiCell(0, 5, app.Description, "", "L", false)
		pdf.Ln(4)
	}

	section("Current Status")
	pdf.SetFont("Helvetica", "B", 12)
	pdf.SetTextColor(26, 58, 107)
	pdf.CellFormat(0, 10, string(app.Status), "", 1, "C", false, 0, "")
	pdf.SetTextColor(0, 0, 0)
	pdf.Ln(4)

	if len(app.Documents) > 0 {
		section("Attached Documents")
		pdf.SetFont("Helvetica", "", 9)
		for i, doc := range app.Documents {
			pdf.CellFormat(0, 6,
				fmt.Sprintf("%d. %s (%d KB)", i+1, doc.OriginalName, doc.FileSize/1024),
				"", 1, "L", false, 0, "")
		}
		pdf.Ln(4)
	}

	if len(app.StatusHistory) > 0 {
		section("Status History")
		pdf.SetFont("Helvetica", "", 8)
		for _, h := range app.StatusHistory {
			line := fmt.Sprintf("%s: %s -> %s",
				h.CreatedAt.Format("02.01.2006 15:04"),
				string(h.FromStatus), string(h.ToStatus))
			if h.Comment != "" {
				line += " (" + h.Comment + ")"
			}
			pdf.CellFormat(0, 5, line, "", 1, "L", false, 0, "")
		}
	}

	pdf.SetY(-15)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(150, 150, 150)
	pdf.CellFormat(0, 5,
		fmt.Sprintf("Generated %s | kiu.kg", time.Now().Format("02.01.2006 15:04")),
		"", 1, "C", false, 0, "")

	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}