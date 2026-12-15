package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createStandardVersionsTable(ctx context.Context) error {
	return schema.Create(ctx, "standard_versions", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("standard_id").Constrained().CascadeOnDelete()
		table.String("version_no")
		table.String("content_type")
		table.ForeignID("file_id").Nullable().References("files").NullOnDelete()
		table.Text("body_html").Nullable()
		table.Text("change_note")
		table.String("status").Default("draft")
		table.Timestamp("effective_at").Nullable()
		table.ForeignID("created_by").References("users")
		table.Timestamps()

		table.Index("standard_id", "status")
	})
}
