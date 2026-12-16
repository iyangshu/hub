package feature_test

import (
	"net/url"
	"testing"
)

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
