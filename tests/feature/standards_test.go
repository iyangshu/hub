package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/models"
)

func TestAdminPublishesAndArchivesStandardVersions(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)
	memberClient := login(t, client.NewBrowser(), member)

	adminClient.Post("/admin/categories", url.Values{
		"kind": {"standard"},
		"name": {"视频发布审核标准"},
	}).AssertRedirectContains("/admin/categories")
	category, err := firstModel[models.Category](client, "name", "视频发布审核标准")
	if err != nil {
		t.Fatal(err)
	}

	adminClient.Post("/admin/standards", url.Values{
		"title":       {"视频发布审核标准"},
		"summary":     {"所有对外发布视频必须遵守的审核标准"},
		"category_id": {fmt.Sprint(category.ID)},
		"is_pinned":   {"1"},
	}).AssertRedirectContains("/admin/standards/")
	standard, err := firstModel[models.Standard](client, "title", "视频发布审核标准")
	if err != nil {
		t.Fatal(err)
	}
	if standard.CurrentVersionID != nil || !standard.IsPinned || standard.CategoryID == nil {
		t.Fatalf("unexpected new standard: %+v", standard)
	}

	versionsURL := fmt.Sprintf("/admin/standards/%d/versions", standard.ID)
	editURL := fmt.Sprintf("/admin/standards/%d/edit", standard.ID)
	dirtyBody := `<h2>审核要求</h2><p>正文内容</p><script>alert(1)</script><a href="javascript:alert(2)">bad</a>`
	adminClient.Post(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"richtext"},
		"body_html":    {dirtyBody},
		"change_note":  {"首次发布"},
	}).AssertRedirectContains(editURL)

	v1, err := firstModel[models.StandardVersion](client, "version_no", "V1.0")
	if err != nil {
		t.Fatal(err)
	}
	if v1.Status != models.StandardVersionStatusDraft || v1.BodyHTML == nil {
		t.Fatalf("unexpected draft version: %+v", v1)
	}
	if strings.Contains(*v1.BodyHTML, "<script") || strings.Contains(*v1.BodyHTML, "javascript:") {
		t.Fatalf("script content was not sanitized: %s", *v1.BodyHTML)
	}
	if !strings.Contains(*v1.BodyHTML, "<h2>审核要求</h2>") || !strings.Contains(*v1.BodyHTML, "正文内容") {
		t.Fatalf("safe html was stripped: %s", *v1.BodyHTML)
	}

	memberClient.Get("/standards").AssertOK().AssertInertia("Standards/Index").AssertProp("standards.total", 0)
	memberClient.Get(fmt.Sprintf("/standards/%d", standard.ID)).AssertNotFound()
	memberClient.Get(fmt.Sprintf("/standards/%d/versions/%d", standard.ID, v1.ID)).AssertNotFound()

	adminClient.Post(fmt.Sprintf("/admin/standard-versions/%d/publish", v1.ID), nil).AssertRedirectContains(editURL)

	v1, err = model.Find[models.StandardVersion](client.Context(), v1.ID)
	if err != nil {
		t.Fatal(err)
	}
	if v1.Status != models.StandardVersionStatusEffective || v1.EffectiveAt == nil {
		t.Fatalf("v1 not effective: %+v", v1)
	}
	standard, err = model.Find[models.Standard](client.Context(), standard.ID)
	if err != nil {
		t.Fatal(err)
	}
	if standard.CurrentVersionID == nil || *standard.CurrentVersionID != v1.ID {
		t.Fatalf("standard current_version_id = %v, want %d", standard.CurrentVersionID, v1.ID)
	}

	memberClient.Get("/standards").AssertOK().AssertInertia("Standards/Index").AssertProp("standards.total", 1)
	memberClient.Get(fmt.Sprintf("/standards/%d", standard.ID)).
		AssertOK().AssertInertia("Standards/Show").
		AssertProp("standard.current_version.version_no", "V1.0").
		AssertProp("versions.0.status", "effective")
	memberClient.Get(fmt.Sprintf("/standards/%d/versions/%d", standard.ID, v1.ID)).
		AssertOK().AssertInertia("Standards/Version").
		AssertProp("version.version_no", "V1.0")

	adminClient.Post(versionsURL, url.Values{
		"version_no":   {"V2.0"},
		"content_type": {"richtext"},
		"body_html":    {"<p>修订后的正文</p>"},
		"change_note":  {"补充审核细则"},
	}).AssertRedirectContains(editURL)
	v2, err := firstModel[models.StandardVersion](client, "version_no", "V2.0")
	if err != nil {
		t.Fatal(err)
	}
	adminClient.From(editURL).Post(fmt.Sprintf("/admin/standard-versions/%d/publish", v2.ID), nil).
		AssertRedirectContains(editURL)

	v1, _ = model.Find[models.StandardVersion](client.Context(), v1.ID)
	v2, _ = model.Find[models.StandardVersion](client.Context(), v2.ID)
	standard, _ = model.Find[models.Standard](client.Context(), standard.ID)
	if v1.Status != models.StandardVersionStatusArchived {
		t.Fatalf("v1 status = %q, want archived", v1.Status)
	}
	if v2.Status != models.StandardVersionStatusEffective || standard.CurrentVersionID == nil || *standard.CurrentVersionID != v2.ID {
		t.Fatalf("v2 was not made current: v2=%q current=%v", v2.Status, standard.CurrentVersionID)
	}

	memberClient.Get(fmt.Sprintf("/standards/%d", standard.ID)).
		AssertOK().AssertInertia("Standards/Show").
		AssertProp("standard.current_version.version_no", "V2.0")
	memberClient.Get(fmt.Sprintf("/standards/%d/versions/%d", standard.ID, v1.ID)).
		AssertOK().AssertInertia("Standards/Version").
		AssertProp("version.status", "archived")

	adminClient.Put(fmt.Sprintf("/admin/standard-versions/%d", v1.ID), url.Values{
		"version_no": {"V1.1"},
		"body_html":  {"<p>不应被保存</p>"},
	}).AssertRedirectContains(editURL)
	v1, _ = model.Find[models.StandardVersion](client.Context(), v1.ID)
	if v1.VersionNo != "V1.0" {
		t.Fatalf("published version was modified: %q", v1.VersionNo)
	}

	adminClient.Delete(fmt.Sprintf("/admin/standard-versions/%d", v2.ID)).AssertRedirectContains(editURL)
	if _, err := model.Find[models.StandardVersion](client.Context(), v2.ID); err != nil {
		t.Fatalf("effective version must not be deleted: %v", err)
	}

	adminClient.Post(versionsURL, url.Values{
		"version_no":   {"V3.0"},
		"content_type": {"richtext"},
		"body_html":    {"<p>待删除草稿</p>"},
	}).AssertRedirectContains(editURL)
	v3, err := firstModel[models.StandardVersion](client, "version_no", "V3.0")
	if err != nil {
		t.Fatal(err)
	}
	adminClient.Delete(fmt.Sprintf("/admin/standard-versions/%d", v3.ID)).AssertRedirectContains(editURL)
	if _, err := model.Find[models.StandardVersion](client.Context(), v3.ID); err == nil {
		t.Fatal("draft version should have been deleted")
	}
}

func TestStandardPDFVersionAndAccessControl(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)
	memberClient := login(t, client.NewBrowser(), member)

	standard := createStandard(t, client, &admin, "视频封面规范")
	versionsURL := fmt.Sprintf("/admin/standards/%d/versions", standard.ID)
	adminClient.Upload(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"pdf"},
		"change_note":  {"PDF 版本"},
	}, webtest.File{Field: "file", Name: "standard.pdf", Content: fakePDF()}).
		AssertRedirectContains(fmt.Sprintf("/admin/standards/%d/edit", standard.ID))

	version, err := firstModel[models.StandardVersion](client, "standard_id", standard.ID)
	if err != nil {
		t.Fatal(err)
	}
	if version.ContentType != models.StandardContentPDF || version.FileID == nil {
		t.Fatalf("unexpected pdf version: %+v", version)
	}

	mediaPath := fmt.Sprintf("/media/standard-versions/%d", version.ID)
	memberClient.WithoutRedirects().Get(mediaPath).AssertNotFound()
	adminClient.WithoutRedirects().Get(mediaPath).AssertStatus(302)

	adminClient.Post(fmt.Sprintf("/admin/standard-versions/%d/publish", version.ID), nil).
		AssertRedirectContains(fmt.Sprintf("/admin/standards/%d/edit", standard.ID))

	response := memberClient.WithoutRedirects().Get(mediaPath)
	response.AssertStatus(302)
	if response.Header.Get("Location") == "" {
		t.Fatal("expected a signed URL for the PDF version")
	}
	memberClient.Get(fmt.Sprintf("/standards/%d", standard.ID)).
		AssertOK().AssertInertia("Standards/Show").
		AssertProp("standard.current_version.content_type", "pdf")
}

func TestStandardVersionValidation(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)
	standard := createStandard(t, client, &admin, "脚本审核规范")
	versionsURL := fmt.Sprintf("/admin/standards/%d/versions", standard.ID)
	editURL := fmt.Sprintf("/admin/standards/%d/edit", standard.ID)

	adminClient.From(editURL).Post(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"richtext"},
		"body_html":    {""},
	}).AssertRedirectBackWithErrors("body_html")

	adminClient.From(editURL).Post(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"pdf"},
	}).AssertRedirectBackWithErrors("file")

	adminClient.From(editURL).Post(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"richtext"},
		"body_html":    {"<p>正文</p>"},
	}).AssertRedirectContains(editURL)

	adminClient.From(editURL).Post(versionsURL, url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"richtext"},
		"body_html":    {"<p>重复版本号</p>"},
	}).AssertRedirectBackWithErrors("version_no")
}
