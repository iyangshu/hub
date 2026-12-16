package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/model"

	"app/models"
)

func TestAdminCreatesAndManagesUserAccounts(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.Post("/admin/users", url.Values{
		"name":     {"张三"},
		"phone":    {"13912345678"},
		"role":     {"member"},
		"password": {"initial-pass-1"},
	}).AssertRedirectContains("/admin/users")
	user, err := firstModel[models.User](client, "phone", "13912345678")
	if err != nil {
		t.Fatal(err)
	}
	if !user.MustChangePassword || user.Role != models.RoleMember {
		t.Fatalf("unexpected new user: %+v", user)
	}
	if user.Password == "initial-pass-1" {
		t.Fatal("password must be stored hashed")
	}

	adminClient.From("/admin/users/create").Post("/admin/users", url.Values{
		"name":     {"李四"},
		"phone":    {"13912345678"},
		"role":     {"member"},
		"password": {"initial-pass-1"},
	}).AssertRedirectBackWithErrors("phone")

	userClient := loginWithPassword(t, client.NewBrowser(), user.Phone, "initial-pass-1")
	userClient.Get("/").AssertInertia("Account/Password").AssertProp("mustChangePassword", true)

	editURL := fmt.Sprintf("/admin/users/%d/edit", user.ID)
	adminClient.Put(fmt.Sprintf("/admin/users/%d", user.ID), url.Values{
		"name":     {"张三"},
		"phone":    {user.Phone},
		"role":     {"member"},
		"disabled": {"1"},
	}).AssertRedirectContains(editURL)

	user, _ = model.Find[models.User](client.Context(), user.ID)
	if user.DisabledAt == nil {
		t.Fatal("expected user to be disabled")
	}
	userClient.Get("/").AssertRedirect("/login")

	adminClient.Put(fmt.Sprintf("/admin/users/%d", user.ID), url.Values{
		"name":     {"张三"},
		"phone":    {user.Phone},
		"role":     {"member"},
		"disabled": {"0"},
	}).AssertRedirectContains(editURL)
	user, _ = model.Find[models.User](client.Context(), user.ID)
	if user.DisabledAt != nil {
		t.Fatal("expected user to be re-enabled")
	}

	selfURL := fmt.Sprintf("/admin/users/%d", admin.ID)
	adminClient.From(fmt.Sprintf("/admin/users/%d/edit", admin.ID)).Put(selfURL, url.Values{
		"name":     {admin.Name},
		"phone":    {admin.Phone},
		"role":     {"admin"},
		"disabled": {"1"},
	}).AssertRedirectBackWithErrors("disabled")
	adminAgain, _ := model.Find[models.User](client.Context(), admin.ID)
	if adminAgain.DisabledAt != nil {
		t.Fatal("admin must not disable their own account")
	}

	adminClient.From(fmt.Sprintf("/admin/users/%d/edit", admin.ID)).Put(selfURL, url.Values{
		"name":  {admin.Name},
		"phone": {admin.Phone},
		"role":  {"member"},
	}).AssertRedirectBackWithErrors("role")
	adminAgain, _ = model.Find[models.User](client.Context(), admin.ID)
	if adminAgain.Role != models.RoleAdmin {
		t.Fatal("admin must not demote their own account")
	}

	adminClient.Put(fmt.Sprintf("/admin/users/%d/password", user.ID), url.Values{
		"password":              {"reset-pass-1"},
		"password_confirmation": {"reset-pass-1"},
	}).AssertRedirectContains(editURL)

	client.NewBrowser().From("/login").Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"initial-pass-1"},
	}).AssertRedirectBackWithErrors("phone")

	resetClient := loginWithPassword(t, client.NewBrowser(), user.Phone, "reset-pass-1")
	resetClient.Get("/").AssertInertia("Account/Password").AssertProp("mustChangePassword", true)
}

func TestAdminManagesCategories(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.Post("/admin/categories", url.Values{
		"kind": {"course"},
		"name": {"拍摄剪辑"},
		"sort": {"2"},
	}).AssertRedirectContains("/admin/categories")
	courseCategory, err := firstModel[models.Category](client, "name", "拍摄剪辑")
	if err != nil {
		t.Fatal(err)
	}

	adminClient.From("/admin/categories").Post("/admin/categories", url.Values{
		"kind": {"course"},
		"name": {"拍摄剪辑"},
	}).AssertRedirectBackWithErrors("name")

	adminClient.Post("/admin/categories", url.Values{
		"kind": {"standard"},
		"name": {"拍摄剪辑"},
	}).AssertRedirectContains("/admin/categories")
	standardCategory, err := firstModel[models.Category](client, "kind", models.CategoryKindStandard)
	if err != nil {
		t.Fatal(err)
	}

	adminClient.Put(fmt.Sprintf("/admin/categories/%d", courseCategory.ID), url.Values{
		"name": {"拍摄与剪辑"},
		"sort": {"5"},
	}).AssertRedirectContains("/admin/categories")
	courseCategory, _ = model.Find[models.Category](client.Context(), courseCategory.ID)
	if courseCategory.Name != "拍摄与剪辑" || courseCategory.Sort != 5 {
		t.Fatalf("category not updated: %+v", courseCategory)
	}

	adminClient.Delete(fmt.Sprintf("/admin/categories/%d", standardCategory.ID)).AssertRedirectContains("/admin/categories")
	if _, err := model.Find[models.Category](client.Context(), standardCategory.ID); err == nil {
		t.Fatal("unused category should be deleted")
	}

	course := createCourse(t, client, adminClient, "使用分类的课程")
	adminClient.Put(fmt.Sprintf("/admin/courses/%d", course.ID), url.Values{
		"title":       {course.Title},
		"category_id": {fmt.Sprint(courseCategory.ID)},
	}).AssertRedirectContains(fmt.Sprintf("/admin/courses/%d/edit", course.ID))

	adminClient.Delete(fmt.Sprintf("/admin/categories/%d", courseCategory.ID)).AssertRedirectContains("/admin/categories")
	if _, err := model.Find[models.Category](client.Context(), courseCategory.ID); err != nil {
		t.Fatalf("category in use must not be deleted: %v", err)
	}
}

func TestAdminCanUpdateStandardMetadata(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)
	standard := createStandard(t, client, &admin, "旧标准名称")

	adminClient.Put(fmt.Sprintf("/admin/standards/%d", standard.ID), url.Values{
		"title":     {"新标准名称"},
		"summary":   {"更新后的简介"},
		"is_pinned": {"1"},
	}).AssertRedirectContains(fmt.Sprintf("/admin/standards/%d/edit", standard.ID))

	updated, err := model.Find[models.Standard](client.Context(), standard.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Title != "新标准名称" || updated.Summary != "更新后的简介" || !updated.IsPinned {
		t.Fatalf("standard not updated: %+v", updated)
	}

	adminClient.From(fmt.Sprintf("/admin/standards/%d/edit", standard.ID)).Put(
		fmt.Sprintf("/admin/standards/%d", standard.ID),
		url.Values{"title": {""}},
	).AssertRedirectBackWithErrors("title")

	adminClient.Delete(fmt.Sprintf("/admin/standards/%d", standard.ID)).AssertRedirectContains("/admin/standards")
	if _, err := model.Find[models.Standard](client.Context(), standard.ID); err == nil {
		t.Fatal("standard should be deleted")
	}
}
