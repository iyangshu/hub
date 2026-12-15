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

func TestAdminUploadsCompleteHTMLCourseAsDraft(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	archive := zipArchive(t, map[string]string{
		"index.html":   `<!doctype html><html><body><h1>整课首页</h1><script src="app.js"></script></body></html>`,
		"app.js":       `document.title = "整课";`,
		"static/a.css": `body { color: #333; }`,
	})
	adminClient.From("/admin/courses/single/create").Upload("/admin/courses/single", url.Values{
		"title":     {"整课模式示例"},
		"summary":   {"一份完整 HTML 课件组成的整课"},
		"is_pinned": {"1"},
	}, webtest.File{Field: "package", Name: "complete.zip", Content: archive}).
		AssertRedirectContains("/admin/courses/")

	course, err := firstModel[models.Course](client, "title", "整课模式示例")
	if err != nil {
		t.Fatalf("find single course: %v", err)
	}
	if course.Mode != models.CourseModeSingle || course.Status != models.CourseStatusDraft || !course.IsPinned {
		t.Fatalf("unexpected single course: %+v", course)
	}

	lessons, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).Get(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(lessons) != 1 || lessons[0].Type != models.LessonTypeHTML || lessons[0].HtmlPackageID == nil {
		t.Fatalf("expected one implicit html lesson, got %+v", lessons)
	}
	lesson := lessons[0]
	if lesson.Title != course.Title {
		t.Fatalf("implicit lesson title = %q, want %q", lesson.Title, course.Title)
	}
	pkg, err := model.Find[models.HtmlPackage](client.Context(), *lesson.HtmlPackageID)
	if err != nil {
		t.Fatal(err)
	}
	client.Disk("local").AssertExists(pkg.StoragePrefix + "/index.html")

	editURL := fmt.Sprintf("/admin/courses/%d/edit", course.ID)
	previewURL := adminClient.Get(editURL).
		AssertOK().
		AssertInertia("Admin/Courses/Form").
		AssertProp("course.mode", "single").
		AssertProp("lesson.type", "html").
		Prop[string]("previewUrl")
	if !strings.Contains(previewURL, fmt.Sprintf("/html-assets/%d/", pkg.ID)) {
		t.Fatalf("previewUrl = %q, want html-assets URL", previewURL)
	}

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 0)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).AssertNotFound()
	adminClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().AssertInertia("Courses/Show").
		AssertProp("course.mode", "single")

	// Single courses reject the lesson management endpoints.
	lessonsURL := fmt.Sprintf("/admin/courses/%d/lessons", course.ID)
	adminClient.Get(lessonsURL).AssertRedirectContains(editURL)
	adminClient.Get(lessonsURL + "/create").AssertRedirectContains(editURL)
	adminClient.From(editURL).Upload(lessonsURL, url.Values{
		"title": {"不应添加"},
		"type":  {"pdf"},
		"sort":  {"2"},
	}, webtest.File{Field: "pdf", Name: "x.pdf", Content: fakePDF()}).
		AssertRedirectContains(editURL)
	if count, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).Count(client.Context()); err != nil || count != 1 {
		t.Fatalf("lesson count after blocked store = %d, err=%v", count, err)
	}
	lessonEditURL := fmt.Sprintf("/admin/lessons/%d/edit", lesson.ID)
	adminClient.Get(lessonEditURL).AssertRedirectContains(editURL)
	adminClient.From(lessonEditURL).Upload(fmt.Sprintf("/admin/lessons/%d", lesson.ID), url.Values{
		"_method": {"PUT"},
		"title":   {"不应修改"},
		"type":    {"html"},
		"sort":    {"1"},
	}).AssertRedirectContains(editURL)
	adminClient.Delete(fmt.Sprintf("/admin/lessons/%d", lesson.ID)).AssertRedirectContains(editURL)

	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil).AssertRedirectContains(editURL)

	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 1)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().AssertInertia("Courses/Show").
		AssertProp("course.mode", "single").
		AssertProp("lessons.0.type", "html")

	learnURL := fmt.Sprintf("/courses/%d/lessons/%d", course.ID, lesson.ID)
	contentURL := memberClient.Get(learnURL).
		AssertOK().
		AssertInertia("Courses/Learn").
		AssertProp("course.mode", "single").
		Prop[string]("contentUrl")

	guest := client.NewBrowser()
	guest.Get(urlPath(t, contentURL)).
		AssertOK().
		AssertHeader("Content-Type", "text/html; charset=utf-8").
		AssertSee("整课首页")
	guest.Get(urlPath(t, replaceLastSegment(t, contentURL, "app.js"))).
		AssertOK().
		AssertSee(`document.title = "整课";`)
}

func TestSingleCourseContentReplacementAndTitleSync(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.From("/admin/courses/single/create").Upload("/admin/courses/single", url.Values{
		"title":   {"可替换整课"},
		"summary": {"旧简介"},
	}, webtest.File{
		Field:   "package",
		Name:    "old.zip",
		Content: zipArchive(t, map[string]string{"index.html": "<h1>old</h1>"}),
	}).AssertRedirectContains("/admin/courses/")

	course, err := firstModel[models.Course](client, "title", "可替换整课")
	if err != nil {
		t.Fatal(err)
	}
	lesson, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	oldPackageID := *lesson.HtmlPackageID
	oldPackage, err := model.Find[models.HtmlPackage](client.Context(), oldPackageID)
	if err != nil {
		t.Fatal(err)
	}
	editURL := fmt.Sprintf("/admin/courses/%d/edit", course.ID)
	contentURL := fmt.Sprintf("/admin/courses/%d/content", course.ID)

	adminClient.From(editURL).Put(fmt.Sprintf("/admin/courses/%d", course.ID), url.Values{
		"title":   {"改名后的整课"},
		"summary": {"新简介"},
	}).AssertRedirectContains(editURL)
	synced, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if synced.Title != "改名后的整课" {
		t.Fatalf("implicit lesson title = %q after course rename", synced.Title)
	}

	adminClient.From(editURL).Upload(contentURL, url.Values{"_method": {"PUT"}}, webtest.File{
		Field:   "package",
		Name:    "new.zip",
		Content: zipArchive(t, map[string]string{"index.html": "<h1>new</h1>", "app.js": "console.log(1)"}),
	}).AssertRedirectContains(editURL)

	updated, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.HtmlPackageID == nil || *updated.HtmlPackageID == oldPackageID {
		t.Fatalf("package was not replaced: %v", updated.HtmlPackageID)
	}
	if _, err := model.Find[models.HtmlPackage](client.Context(), oldPackageID); err == nil {
		t.Fatal("old html package row should be removed after replacement")
	}
	client.Disk("local").AssertMissing(oldPackage.StoragePrefix + "/index.html")

	adminClient.From(editURL).Upload(contentURL, url.Values{"_method": {"PUT"}}, webtest.File{
		Field:   "package",
		Name:    "bad.zip",
		Content: zipArchive(t, map[string]string{"readme.txt": "no entry"}),
	}).AssertRedirectBackWithErrors("package")
	afterFailed, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if afterFailed.HtmlPackageID == nil || *afterFailed.HtmlPackageID != *updated.HtmlPackageID {
		t.Fatal("failed replacement must keep the current package")
	}

	adminClient.Delete(fmt.Sprintf("/admin/courses/%d", course.ID)).AssertRedirectContains("/admin/courses")
	if _, err := model.Find[models.Course](client.Context(), course.ID); err == nil {
		t.Fatal("single course should be deleted")
	}
	if _, err := model.Find[models.HtmlPackage](client.Context(), *updated.HtmlPackageID); err == nil {
		t.Fatal("package of deleted single course should be removed")
	}
}

func TestSingleCourseUploadValidationAndEndpointScope(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	adminClient.From("/admin/courses/single/create").Upload("/admin/courses/single", url.Values{
		"title": {"坏整课"},
	}, webtest.File{
		Field:   "package",
		Name:    "bad.zip",
		Content: zipArchive(t, map[string]string{"readme.txt": "missing index"}),
	}).AssertRedirectBackWithErrors("package")
	if count, err := model.Query[models.Course]().Count(client.Context()); err != nil || count != 0 {
		t.Fatalf("course count after invalid upload = %d, err=%v", count, err)
	}

	// Content replacement endpoint only applies to single-mode courses.
	normal := createCourse(t, client, &admin, "分课时课程")
	adminClient.Upload(fmt.Sprintf("/admin/courses/%d/content", normal.ID), url.Values{"_method": {"PUT"}}, webtest.File{
		Field:   "package",
		Name:    "course.zip",
		Content: zipArchive(t, map[string]string{"index.html": "<p>x</p>"}),
	}).AssertNotFound()
}
