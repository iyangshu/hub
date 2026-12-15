package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCoursesTable(ctx context.Context) error {
	return schema.Create(ctx, "courses", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Text("summary")
		table.ForeignID("cover_file_id").Nullable().References("files").NullOnDelete()
		table.ForeignID("category_id").Nullable().References("categories").NullOnDelete()
		table.String("status").Default("draft")
		table.Boolean("is_pinned").Default(false)
		table.Timestamp("published_at").Nullable()
		table.ForeignID("created_by").References("users")
		table.Timestamps()

		table.Index("status", "is_pinned", "published_at")
	})
}
