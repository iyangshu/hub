package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createFilesTable(ctx context.Context) error {
	return schema.Create(ctx, "files", func(table *schema.Blueprint) {
		table.ID()
		table.String("disk")
		table.String("path")
		table.String("original_name")
		table.String("mime")
		table.BigInteger("size")
		table.String("sha256")
		table.ForeignID("uploaded_by").Nullable().References("users").NullOnDelete()
		table.Timestamps()
	})
}
