package sitehosts

import (
	"net"
	"net/http"
	"net/url"
	"strings"

	"go.laravel.com/config"
	"go.laravel.com/web"

	"app/services"
)

// RestrictAssetsHost keeps the cookieless assets host limited to HTML course
// files so it cannot be used to reach the rest of the application. When both
// origins are the same host (local development), every path stays available.
type RestrictAssetsHost struct{}

func (RestrictAssetsHost) Handle(r *web.Request, next web.Next) *web.Response {
	assets, err := url.Parse(services.From(r).AssetsURL)
	if err != nil || assets.Hostname() == "" {
		return next(r)
	}
	appURL, err := url.Parse(config.From(r).App.URL)
	if err != nil || assets.Hostname() == appURL.Hostname() {
		return next(r)
	}
	if !strings.EqualFold(hostname(r.Host), assets.Hostname()) {
		return next(r)
	}
	if r.URL.Path == "/html-assets" || strings.HasPrefix(r.URL.Path, "/html-assets/") {
		return next(r)
	}

	return web.Abort(http.StatusNotFound)
}

func hostname(host string) string {
	if h, _, err := net.SplitHostPort(host); err == nil {
		return h
	}

	return host
}
