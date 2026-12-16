package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"app/models"
)

func TestDashboardShowsPublishedCoursesAndStandards(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	course := createCourse(t, client, adminClient, "视频号起号指南")
	draftCourse := createCourse(t, client, adminClient, "尚未发布的课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)

	standard := createStandard(t, client, &admin, "视频发布审核标准")
	adminClient.Post(fmt.Sprintf("/admin/standards/%d/versions", standard.ID), url.Values{
		"version_no":   {"V1.0"},
		"content_type": {"richtext"},
		"body_html":    {"<p>审核正文</p>"},
	}).AssertRedirectContains(fmt.Sprintf("/admin/standards/%d/edit", standard.ID))
	version, err := firstModel[models.StandardVersion](client, "standard_id", standard.ID)
	if err != nil {
		t.Fatal(err)
	}
	adminClient.Post(fmt.Sprintf("/admin/standard-versions/%d/publish", version.ID), nil)

	createdStandard := createStandard(t, client, &admin, "未发布标准")

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.Get("/").
		AssertOK().
		AssertInertia("Dashboard").
		AssertProp("stats.courses", 1).
		AssertProp("stats.standards", 1).
		AssertProp("courses.0.title", "视频号起号指南").
		AssertProp("standards.0.title", "视频发布审核标准").
		AssertProp("standards.0.current_version.version_no", "V1.0")

	_ = draftCourse
	_ = createdStandard
}
