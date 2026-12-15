package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/models"
)

func TestMembersCannotAccessAdminPages(t *testing.T) {
	client := newClient(t)
	member := memberUser(t, client)
	admin := adminUser(t, client)

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.Get("/admin/courses").AssertForbidden()
	memberClient.Get("/admin/users").AssertForbidden()
	memberClient.Get("/admin/standards").AssertForbidden()

	adminClient := login(t, client.NewBrowser(), admin)
	adminClient.Get("/admin/courses").AssertOK().AssertInertia("Admin/Courses/Index")
	adminClient.Get("/admin/standards").AssertOK().AssertInertia("Admin/Standards/Index")
	adminClient.Get("/admin/users").AssertOK().AssertInertia("Admin/Users/Index")
}

func TestAdminManagesCourseLessonsAndPublishing(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.Post("/admin/categories", url.Values{
		"kind": {"course"},
		"name": {"视频号运营"},
		"sort": {"1"},
	}).AssertRedirectContains("/admin/categories")
	adminClient.Get("/admin/categories").AssertOK().AssertInertia("Admin/Categories/Index")

	category, err := firstModel[models.Category](client, "name", "视频号运营")
	if err != nil {
		t.Fatalf("find category: %v", err)
	}

	adminClient.From("/admin/courses/create").Upload("/admin/courses", url.Values{
		"title":       {"视频号运营入门"},
		"summary":     {"从零开始学习视频号运营。"},
		"category_id": {fmt.Sprint(category.ID)},
		"is_pinned":   {"1"},
	}, webtest.File{
		Field:   "cover",
		Name:    "cover.png",
		Content: fakePNG(t),
	}).AssertRedirectContains("/admin/courses/")

	course, err := firstModel[models.Course](client, "title", "视频号运营入门")
	if err != nil {
		t.Fatalf("find course: %v", err)
	}
	if course.Status != models.CourseStatusDraft {
		t.Fatalf("new course status = %q, want draft", course.Status)
	}
	if course.CategoryID == nil || *course.CategoryID != category.ID {
		t.Fatalf("course category not saved: %v", course.CategoryID)
	}
	if !course.IsPinned || course.CoverFileID == nil {
		t.Fatalf("course pin/cover not saved: pinned=%v cover=%v", course.IsPinned, course.CoverFileID)
	}

	adminClient.Get(fmt.Sprintf("/admin/courses/%d/edit", course.ID)).
		AssertOK().AssertInertia("Admin/Courses/Form").AssertProp("course.title", "视频号运营入门")

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).AssertNotFound()
	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 0)

	lessonsURL := fmt.Sprintf("/admin/courses/%d/lessons", course.ID)
	client.From(lessonsURL+"/create").Upload(lessonsURL, url.Values{
		"title": {"阅读手册"},
		"type":  {"pdf"},
		"sort":  {"2"},
	}, webtest.File{
		Field:   "pdf",
		Name:    "manual.pdf",
		Content: fakePDF(),
	}).AssertRedirectContains(lessonsURL)

	client.From(lessonsURL+"/create").Upload(lessonsURL, url.Values{
		"title":            {"开篇视频"},
		"type":             {"video"},
		"sort":             {"1"},
		"duration_seconds": {"125"},
	}, webtest.File{
		Field:   "video",
		Name:    "intro.mp4",
		Content: fakeMP4(),
	}).AssertRedirectContains(lessonsURL)

	lessons, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).OrderBy("sort").Get(client.Context())
	if err != nil {
		t.Fatalf("list lessons: %v", err)
	}
	if len(lessons) != 2 {
		t.Fatalf("lesson count = %d, want 2", len(lessons))
	}
	videoLesson, pdfLesson := lessons[0], lessons[1]
	if videoLesson.Type != models.LessonTypeVideo || videoLesson.DurationSeconds == nil || *videoLesson.DurationSeconds != 125 {
		t.Fatalf("unexpected video lesson: %+v", videoLesson)
	}
	if pdfLesson.Type != models.LessonTypePDF {
		t.Fatalf("unexpected pdf lesson: %+v", pdfLesson)
	}

	client.Get(fmt.Sprintf("/admin/lessons/%d/edit", videoLesson.ID)).
		AssertOK().AssertInertia("Admin/Lessons/Form").AssertProp("lesson.title", "开篇视频")

	client.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil).AssertRedirectContains("/admin/courses/")
	updatedCourse, err := model.Find[models.Course](client.Context(), course.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updatedCourse.Status != models.CourseStatusPublished || updatedCourse.PublishedAt == nil {
		t.Fatalf("course not published: %+v", updatedCourse)
	}

	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 1)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().AssertInertia("Courses/Show").
		AssertProp("course.title", "视频号运营入门").
		AssertProp("lessons.0.title", "开篇视频").
		AssertProp("lessons.1.title", "阅读手册")

	memberClient.Get(fmt.Sprintf("/courses/%d/lessons/%d", course.ID, videoLesson.ID)).
		AssertOK().AssertInertia("Courses/Learn").
		AssertProp("contentUrl", fmt.Sprintf("/media/lessons/%d", videoLesson.ID))

	mediaPath := fmt.Sprintf("/media/lessons/%d", pdfLesson.ID)
	mediaResponse := memberClient.WithoutRedirects().Get(mediaPath)
	mediaResponse.AssertStatus(302)
	if location := mediaResponse.Header.Get("Location"); location == "" {
		t.Fatal("expected media route to redirect to a signed URL")
	}

	guest := client.NewBrowser()
	guest.Get(mediaPath).AssertRedirect("/login")

	if err := model.Update(client.Context(), &updatedCourse, db.Values{"status": models.CourseStatusArchived}); err != nil {
		t.Fatal(err)
	}
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).AssertNotFound()
	memberClient.WithoutRedirects().Get(mediaPath).AssertNotFound()
}

func TestAdminCanUpdateAndDeleteLessons(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	course := createCourse(t, client, &admin, "剪辑基础")
	adminClient.From(fmt.Sprintf("/admin/courses/%d/lessons/create", course.ID)).Upload(
		fmt.Sprintf("/admin/courses/%d/lessons", course.ID),
		url.Values{"title": {"第一版 PDF"}, "type": {"pdf"}, "sort": {"1"}},
		webtest.File{Field: "pdf", Name: "one.pdf", Content: fakePDF()},
	)
	lesson, err := firstModel[models.Lesson](client, "course_id", course.ID)
	if err != nil {
		t.Fatalf("find lesson: %v", err)
	}
	oldFileID := *lesson.FileID

	adminClient.Upload(fmt.Sprintf("/admin/lessons/%d", lesson.ID), url.Values{
		"_method": {"PUT"},
		"title":   {"更新后的 PDF"},
		"type":    {"pdf"},
		"sort":    {"3"},
	}, webtest.File{Field: "pdf", Name: "two.pdf", Content: fakePDF()}).
		AssertRedirectContains(fmt.Sprintf("/admin/lessons/%d/edit", lesson.ID))

	updated, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Title != "更新后的 PDF" || updated.Sort != 3 {
		t.Fatalf("lesson not updated: %+v", updated)
	}
	if updated.FileID == nil || *updated.FileID == oldFileID {
		t.Fatalf("expected a new file to replace the old one, file_id=%v", updated.FileID)
	}

	adminClient.Delete(fmt.Sprintf("/admin/lessons/%d", lesson.ID)).
		AssertRedirectContains(fmt.Sprintf("/admin/courses/%d/lessons", course.ID))
	if _, err := model.Find[models.Lesson](client.Context(), lesson.ID); err == nil {
		t.Fatal("expected lesson to be deleted")
	}
}

func TestCourseValidation(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.From("/admin/courses/create").Post("/admin/courses", url.Values{
		"title": {""},
	}).AssertRedirectBackWithErrors("title")
}
