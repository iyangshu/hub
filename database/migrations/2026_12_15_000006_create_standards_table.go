package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createStandardsTable(ctx context.Context) error {
	return schema.Create(ctx, "standards", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Text("summary")
		table.ForeignID("category_id").Nullable().References("categories").NullOnDelete()
		table.Boolean("is_pinned").Default(false)
		table.BigInteger("current_version_id").Nullable()
		table.Timestamps()

		table.Index("current_version_id")
	})
}
