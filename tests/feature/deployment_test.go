package feature_test

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"

	"app/database/factories"
	"app/services"
)

func TestAssetsHostOnlyServesHTMLAssets(t *testing.T) {
	client := newClient(t)
	services.From(client.Context()).AssetsURL = "https://assets.hub.example.com"
	pkg := client.Create(factories.HtmlPackage)

	blocked := httptest.NewRequest(http.MethodGet, "http://assets.hub.example.com/", nil)
	client.Do(blocked).AssertNotFound()

	blockedLogin := httptest.NewRequest(http.MethodGet, "http://assets.hub.example.com/login", nil)
	client.Do(blockedLogin).AssertNotFound()

	blockedAdmin := httptest.NewRequest(http.MethodGet, "http://assets.hub.example.com/admin/courses", nil)
	client.Do(blockedAdmin).AssertNotFound()

	// A bad token still reaches the asset handler (403 rather than the host 404).
	asset := httptest.NewRequest(http.MethodGet, fmt.Sprintf("http://assets.hub.example.com/html-assets/%d/bad-token/index.html", pkg.ID), nil)
	client.Do(asset).AssertForbidden()

	main := httptest.NewRequest(http.MethodGet, "http://hub.example.com/login", nil)
	client.Do(main).AssertOK()
}

func TestTrustedProxyClientIPIsUsedForLoginThrottling(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	attacker := client.WithHeader("X-Forwarded-For", "203.0.113.10")
	for range 5 {
		attacker.From("/login").Post("/login", url.Values{
			"phone":    {user.Phone},
			"password": {"wrong-password"},
		}).AssertRedirectBackWithErrors("phone")
	}

	legit := client.NewBrowser().WithHeader("X-Forwarded-For", "203.0.113.20")
	legit.Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertRedirect("/").AssertAuthenticatedAs(&user)
}
