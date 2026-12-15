package migrations

import (
	"context"

	"go.laravel.com/schema"
	"go.laravel.com/session"
)

func createUsersTable(ctx context.Context) error {
	err := schema.Create(ctx, "users", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("phone").Unique()
		table.String("password")
		table.String("role").Default("member")
		table.Boolean("must_change_password").Default(false)
		table.Timestamp("disabled_at").Nullable()
		table.RememberToken()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	return session.CreateTable(ctx)
}
