package models

import (
	"context"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

// Users excludes disabled accounts from both session lookups and fresh logins.
type Users struct {
	auth.ModelUsers[User]
}

func (Users) Find(ctx context.Context, id string) (*User, error) {
	user, err := model.Query[User]().WhereNull("disabled_at").Find(ctx, id)

	return auth.Found(&user, err)
}

func (Users) FindForLogin(ctx context.Context, phone string) (*User, error) {
	user, err := model.Query[User]().WhereNull("disabled_at").WhereEq("phone", phone).First(ctx)

	return auth.Found(&user, err)
}
