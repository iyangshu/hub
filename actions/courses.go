package actions

import (
	"context"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

func PublishCourse(ctx context.Context, course *models.Course) error {
	now := date.Now(ctx)

	return model.Update(ctx, course, db.Values{
		"status":       models.CourseStatusPublished,
		"published_at": now,
	})
}

func ArchiveCourse(ctx context.Context, course *models.Course) error {
	return model.Update(ctx, course, db.Values{"status": models.CourseStatusArchived})
}
