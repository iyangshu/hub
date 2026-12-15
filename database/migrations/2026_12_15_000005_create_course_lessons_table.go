package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCourseLessonsTable(ctx context.Context) error {
	return schema.Create(ctx, "course_lessons", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("course_id").Constrained().CascadeOnDelete()
		table.String("title")
		table.String("type")
		table.ForeignID("file_id").Nullable().References("files").NullOnDelete()
		table.ForeignID("html_package_id").Nullable().References("html_packages").NullOnDelete()
		table.Integer("duration_seconds").Nullable()
		table.Integer("sort").Default(0)
		table.Timestamps()

		table.Index("course_id", "sort")
	})
}
