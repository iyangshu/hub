package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCategoriesTable(ctx context.Context) error {
	return schema.Create(ctx, "categories", func(table *schema.Blueprint) {
		table.ID()
		table.String("kind")
		table.String("name")
		table.Integer("sort").Default(0)
		table.Timestamps()

		table.Unique("kind", "name")
	})
}
