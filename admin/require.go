package admin

import (
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/policies"
)

type Require struct{}

func (Require) Handle(r *web.Request, next web.Next) *web.Response {
	if err := auth.Authorize(r, policies.AccessAdmin()); err != nil {
		return web.Fail(err)
	}

	return next(r)
}
