package accounts

import (
	"go.laravel.com/web"

	"app/models"
)

// RequirePasswordChanged redirects accounts that still use an admin-issued
// password to the password form before they can reach any other page.
type RequirePasswordChanged struct{}

func (RequirePasswordChanged) Handle(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user != nil && user.MustChangePassword {
		return web.RedirectRoute("account.password.edit")
	}

	return next(r)
}
