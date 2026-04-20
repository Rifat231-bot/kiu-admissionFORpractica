package services

import (
	"errors"
	"mime/multipart"
	"net/http"
)

const MaxFileSize = 5 * 1024 * 1024 // 5 MB

var AllowedMimeTypes = map[string]bool{
	"application/pdf": true,
	"image/jpeg":      true,
	"image/png":       true,
}

var AllowedExtensions = map[string]bool{
	".pdf":  true,
	".jpg":  true,
	".jpeg": true,
	".png":  true,
}

func ValidateFileContent(file multipart.File) (string, error) {
	buffer := make([]byte, 512)
	n, err := file.Read(buffer)
	if err != nil {
		return "", errors.New("не удалось прочитать содержимое файла")
	}

	if seeker, ok := file.(interface{ Seek(int64, int) (int64, error) }); ok {
		seeker.Seek(0, 0)
	}

	contentType := http.DetectContentType(buffer[:n])

	switch contentType {
	case "application/pdf":
		return "application/pdf", nil
	case "image/jpeg":
		return "image/jpeg", nil
	case "image/png":
		return "image/png", nil
	default:
		return contentType, errors.New("недопустимый тип файла: " + contentType)
	}
}

func ValidateFileSize(size int64) error {
	if size > MaxFileSize {
		return errors.New("размер файла превышает 5 МБ")
	}
	return nil
}