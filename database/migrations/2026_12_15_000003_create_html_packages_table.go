package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createHTMLPackagesTable(ctx context.Context) error {
	return schema.Create(ctx, "html_packages", func(table *schema.Blueprint) {
		table.ID()
		table.String("storage_prefix")
		table.String("entry_path").Default("index.html")
		table.Integer("file_count")
		table.BigInteger("total_size")
		table.String("original_name")
		table.ForeignID("uploaded_by").Nullable().References("users").NullOnDelete()
		table.Timestamps()
	})
}
