package services

import (
	"context"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	// AssetsURL is the origin that serves HTML course packages. In production
	// it points at a cookieless subdomain so course scripts cannot reach the
	// main site's session.
	AssetsURL string
}

func New(env *config.Env, app *laravel.App) Services {
	assets := strings.TrimRight(env.String("ASSETS_URL", ""), "/")
	if assets == "" {
		assets = strings.TrimRight(app.Config().App.URL, "/")
	}
	if assets == "" {
		assets = "http://localhost:8000"
	}

	return Services{AssetsURL: assets}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
