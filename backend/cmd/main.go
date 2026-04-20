package main

import (
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"kiu-admission/internal/database"
	"kiu-admission/internal/handlers"
	"kiu-admission/internal/middleware"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	db, err := database.Connect()
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	if err := database.Migrate(db); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	if err := database.SeedAdmin(db); err != nil {
		log.Fatalf("Failed to seed admin: %v", err)
	}

	r := gin.Default()

	// Настройка CORS с фильтрацией пустых значений
	allowedOrigins := []string{"http://localhost:5173"}
	
	// Добавляем FRONTEND_URL из переменных окружения, если он не пустой
	if frontendURL := os.Getenv("FRONTEND_URL"); frontendURL != "" {
		allowedOrigins = append(allowedOrigins, frontendURL)
	}
	
	// Для разработки также можно добавить localhost с другими портами
	if os.Getenv("GIN_MODE") != "release" {
		allowedOrigins = append(allowedOrigins, 
			"http://localhost:3000",
			"http://localhost:3001",
			"http://localhost:8080",
		)
	}

	r.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	r.Static("/uploads", "./uploads")

	authHandler := handlers.NewAuthHandler(db)
	applicationHandler := handlers.NewApplicationHandler(db)
	adminHandler := handlers.NewAdminHandler(db)

	api := r.Group("/api/v1")
	{
		api.POST("/auth/register", authHandler.Register)
		api.POST("/auth/login", authHandler.Login)
	}

	auth := api.Group("/")
	auth.Use(middleware.AuthMiddleware())
	{
		auth.POST("/applications", applicationHandler.Create)
		auth.GET("/applications", applicationHandler.GetMyApplications)
		auth.GET("/applications/:id", applicationHandler.GetByID)
		auth.GET("/applications/:id/pdf", applicationHandler.ExportPDF)
		auth.GET("/applications/:id/status-history", applicationHandler.GetStatusHistory)
	}

	admin := api.Group("/admin")
	admin.Use(middleware.AuthMiddleware(), middleware.AdminMiddleware())
	{
		admin.GET("/applications", adminHandler.GetAll)
		admin.GET("/applications/:id", adminHandler.GetByID)
		admin.PATCH("/applications/:id/status", adminHandler.UpdateStatus)
		admin.GET("/stats", adminHandler.GetStats)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	log.Printf("CORS allowed origins: %v", allowedOrigins)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}