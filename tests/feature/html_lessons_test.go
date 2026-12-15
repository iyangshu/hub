package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"
	"time"

	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/models"
)

func TestHTMLLessonPackageIsServedThroughTokenizedIsolatedURL(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	course := createCourse(t, client, &admin, "互动 HTML 课程")
	lessonsURL := fmt.Sprintf("/admin/courses/%d/lessons", course.ID)
	archive := zipArchive(t, map[string]string{
		"index.html":      `<!doctype html><html><body><h1>HTML 课程首页</h1><script src="assets/app.js"></script></body></html>`,
		"assets/app.js":   `console.log("interactive course");`,
		"styles/main.css": `body { color: red; }`,
	})

	adminClient.From(lessonsURL+"/create").Upload(lessonsURL, url.Values{
		"title": {"交互课件"},
		"type":  {"html"},
		"sort":  {"1"},
	}, webtest.File{Field: "package", Name: "course.zip", Content: archive}).
		AssertRedirectContains(lessonsURL)

	lesson, err := firstModel[models.Lesson](client, "course_id", course.ID)
	if err != nil {
		t.Fatalf("find lesson: %v", err)
	}
	if lesson.Type != models.LessonTypeHTML || lesson.HtmlPackageID == nil {
		t.Fatalf("lesson not stored as html package: %+v", lesson)
	}
	pkg, err := model.Find[models.HtmlPackage](client.Context(), *lesson.HtmlPackageID)
	if err != nil {
		t.Fatalf("find package: %v", err)
	}
	if pkg.FileCount != 3 || pkg.EntryPath != "index.html" {
		t.Fatalf("unexpected package metadata: %+v", pkg)
	}
	client.Disk("local").AssertExists(pkg.StoragePrefix + "/index.html")
	client.Disk("local").AssertExists(pkg.StoragePrefix + "/assets/app.js")

	memberClient := login(t, client.NewBrowser(), member)
	learnURL := fmt.Sprintf("/courses/%d/lessons/%d", course.ID, lesson.ID)
	memberClient.Get(learnURL).AssertNotFound()

	adminClient.Get(learnURL).AssertOK().AssertInertia("Courses/Learn")
	adminClient.Get(fmt.Sprintf("/admin/lessons/%d/edit", lesson.ID)).
		AssertOK().AssertInertia("Admin/Lessons/Form")

	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil).
		AssertRedirectContains(fmt.Sprintf("/admin/courses/%d/edit", course.ID))

	contentURL := memberClient.Get(learnURL).
		AssertOK().
		AssertInertia("Courses/Learn").
		Prop[string]("contentUrl")
	if !strings.Contains(contentURL, fmt.Sprintf("/html-assets/%d/", pkg.ID)) {
		t.Fatalf("contentUrl = %q, want tokenized html-assets URL", contentURL)
	}

	guest := client.NewBrowser()
	indexPath := urlPath(t, contentURL)
	guest.Get(indexPath).
		AssertOK().
		AssertHeader("Content-Type", "text/html; charset=utf-8").
		AssertHeader("X-Content-Type-Options", "nosniff").
		AssertSee("HTML 课程首页")

	scriptPath := urlPath(t, replaceLastSegment(t, contentURL, "assets/app.js"))
	guest.Get(scriptPath).
		AssertOK().
		AssertHeader("Content-Type", "text/javascript; charset=utf-8").
		AssertSee(`console.log("interactive course");`)

	guest.Get(urlPath(t, replaceLastSegment(t, contentURL, "assets/missing.js"))).AssertNotFound()

	guest.Get(tamperToken(t, indexPath)).AssertForbidden()

	memberClient.Travel(3 * time.Hour)
	guest.Get(indexPath).AssertForbidden()
}

func TestHTMLLessonRejectsInvalidZipPackages(t *testing.T) {
	cases := []struct {
		name    string
		content []byte
	}{
		{
			name:    "missing entry",
			content: zipArchive(t, map[string]string{"readme.txt": "hello"}),
		},
		{
			name: "path traversal",
			content: zipArchive(t, map[string]string{
				"index.html":   "<p>ok</p>",
				"../evil.html": "<p>bad</p>",
			}),
		},
		{
			name: "disallowed extension",
			content: zipArchive(t, map[string]string{
				"index.html": "<p>ok</p>",
				"shell.php":  "<?php echo 1;",
			}),
		},
		{
			name:    "not a zip",
			content: []byte("this is not a zip archive"),
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			client := newClient(t)
			admin := adminUser(t, client)
			adminClient := login(t, client, admin)
			course := createCourse(t, client, &admin, "课件校验")
			createURL := fmt.Sprintf("/admin/courses/%d/lessons/create", course.ID)
			lessonsURL := fmt.Sprintf("/admin/courses/%d/lessons", course.ID)

			adminClient.From(createURL).Upload(lessonsURL, url.Values{
				"title": {"坏课件"},
				"type":  {"html"},
				"sort":  {"1"},
			}, webtest.File{Field: "package", Name: "course.zip", Content: tc.content}).
				AssertRedirectBackWithErrors("package")

			count, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).Count(client.Context())
			if err != nil {
				t.Fatal(err)
			}
			if count != 0 {
				t.Fatalf("lesson count = %d, want 0 for invalid package", count)
			}
		})
	}
}

func tamperToken(t *testing.T, path string) string {
	t.Helper()

	parts := strings.Split(path, "/")
	for i, part := range parts {
		if part == "html-assets" && i+2 < len(parts) {
			token := parts[i+2]
			last := token[len(token)-1]
			replacement := byte('0')
			if last == '0' {
				replacement = '1'
			}
			parts[i+2] = token[:len(token)-1] + string(replacement)

			return strings.Join(parts, "/")
		}
	}
	t.Fatalf("could not find token in path %q", path)

	return path
}

func TestReplacingHTMLLessonPackageCleansUpOldPackage(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, &admin, "课件更新")
	lessonsURL := fmt.Sprintf("/admin/courses/%d/lessons", course.ID)

	adminClient.From(lessonsURL+"/create").Upload(lessonsURL, url.Values{
		"title": {"可更新课件"},
		"type":  {"html"},
	}, webtest.File{
		Field:   "package",
		Name:    "old.zip",
		Content: zipArchive(t, map[string]string{"index.html": "<h1>old</h1>"}),
	}).AssertRedirectContains(lessonsURL)

	lesson, err := firstModel[models.Lesson](client, "course_id", course.ID)
	if err != nil {
		t.Fatal(err)
	}
	oldPackageID := *lesson.HtmlPackageID
	oldPackage, err := model.Find[models.HtmlPackage](client.Context(), oldPackageID)
	if err != nil {
		t.Fatal(err)
	}

	editURL := fmt.Sprintf("/admin/lessons/%d/edit", lesson.ID)
	adminClient.From(editURL).Upload(fmt.Sprintf("/admin/lessons/%d", lesson.ID), url.Values{
		"_method": {"PUT"},
		"title":   {"可更新课件"},
		"type":    {"html"},
	}, webtest.File{
		Field:   "package",
		Name:    "new.zip",
		Content: zipArchive(t, map[string]string{"index.html": "<h1>new</h1>", "app.js": "console.log(1)"}),
	}).AssertRedirectContains(editURL)

	updated, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.HtmlPackageID == nil || *updated.HtmlPackageID == oldPackageID {
		t.Fatalf("expected a new html package, got %v (old %d)", updated.HtmlPackageID, oldPackageID)
	}
	if _, err := model.Find[models.HtmlPackage](client.Context(), oldPackageID); err == nil {
		t.Fatal("old html package row should be removed")
	}
	client.Disk("local").AssertMissing(oldPackage.StoragePrefix + "/index.html")

	adminClient.From(editURL).Upload(fmt.Sprintf("/admin/lessons/%d", lesson.ID), url.Values{
		"_method": {"PUT"},
		"title":   {"可更新课件"},
		"type":    {"html"},
	}, webtest.File{
		Field:   "package",
		Name:    "bad.zip",
		Content: zipArchive(t, map[string]string{"readme.txt": "no entry"}),
	}).AssertRedirectBackWithErrors("package")

	afterFailed, err := model.Find[models.Lesson](client.Context(), lesson.ID)
	if err != nil {
		t.Fatal(err)
	}
	if afterFailed.HtmlPackageID == nil || *afterFailed.HtmlPackageID != *updated.HtmlPackageID {
		t.Fatal("failed replacement must keep the existing package")
	}
}
