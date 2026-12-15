package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addModeToCoursesTable(ctx context.Context) error {
	return schema.Alter(ctx, "courses", func(table *schema.Blueprint) {
		table.String("mode").Default("lessons")
	})
}
