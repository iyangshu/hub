package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
)

func TestGuestsAreRedirectedToLogin(t *testing.T) {
	client := newClient(t)

	client.Get("/").AssertRedirect("/login").AssertOK().AssertInertia("Auth/Login")
	client.Get("/courses").AssertRedirect("/login")
	client.Get("/admin/courses").AssertRedirect("/login")
}

func TestUsersLogInWithPhoneAndPassword(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	client.Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertRedirect("/").AssertAuthenticatedAs(&user)

	client.Get("/").AssertOK().AssertInertia("Dashboard").AssertProp("auth.user.id", user.ID)
}

func TestLoginRejectsWrongPassword(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	client.NewBrowser().From("/login").Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"wrong-password"},
	}).AssertRedirectBackWithErrors("phone").AssertGuest()
}

func TestDisabledUsersCannotLogIn(t *testing.T) {
	client := newClient(t)
	user := client.Create(factories.User.State(factories.Disabled))

	client.NewBrowser().From("/login").Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertRedirectBackWithErrors("phone").AssertGuest()
}

func TestDisablingAUserEndsTheirSession(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	client.Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertRedirect("/").AssertAuthenticatedAs(&user)

	now := date.Now(client.Context())
	if err := model.Update(client.Context(), &user, db.Values{"disabled_at": now}); err != nil {
		t.Fatal(err)
	}

	client.Get("/").AssertRedirect("/login")
}

func TestLoginIsRateLimitedAfterRepeatedFailures(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)
	browser := client.NewBrowser()

	for range 5 {
		browser.From("/login").Post("/login", url.Values{
			"phone":    {user.Phone},
			"password": {"wrong-password"},
		}).AssertRedirectBackWithErrors("phone")
	}

	browser.From("/login").Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertInvalidMessage("phone", "登录尝试过于频繁")

	remaining, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if remaining.DisabledAt != nil {
		t.Fatal("rate limited login must not disable the account")
	}
}

func TestUsersMustChangeAdminIssuedPasswordFirst(t *testing.T) {
	client := newClient(t)
	user := client.Create(factories.User.State(factories.MustChangePassword))

	client.Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertInertia("Account/Password").AssertProp("mustChangePassword", true)

	client.From("/account/password").Put("/account/password", url.Values{
		"current_password":      {"password"},
		"password":              {"new-password-123"},
		"password_confirmation": {"new-password-123"},
	}).AssertRedirect("/").AssertOK().AssertInertia("Dashboard")

	updated, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.MustChangePassword {
		t.Error("expected must_change_password to be cleared")
	}

	client.NewBrowser().Post("/logout", nil).AssertRedirect("/login")
	fresh := client.NewBrowser()
	fresh.Post("/login", url.Values{
		"phone":    {updated.Phone},
		"password": {"new-password-123"},
	}).AssertRedirect("/").AssertAuthenticatedAs(&updated)
}

func TestPasswordChangeValidatesCurrentPassword(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	client.ActingAs(&user).From("/account/password").Put("/account/password", url.Values{
		"current_password":      {"not-my-password"},
		"password":              {"new-password-123"},
		"password_confirmation": {"new-password-123"},
	}).AssertRedirectBackWithErrors("current_password")

	stored, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if stored.Password != user.Password {
		t.Error("password must not change when the current password is wrong")
	}
}

func TestUsersCanLogOut(t *testing.T) {
	client := newClient(t)
	user := memberUser(t, client)

	client.ActingAs(&user).Post("/logout", nil).AssertRedirect("/login").AssertGuest()
}
