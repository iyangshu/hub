package feature_test

import (
	"archive/zip"
	"bytes"
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
)

func zipBytes(t *testing.T, files map[string]string) []byte {
	t.Helper()

	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)
	for name, content := range files {
		entry, err := writer.Create(name)
		if err != nil {
			t.Fatalf("create zip entry %q: %v", name, err)
		}
		if _, err := entry.Write([]byte(content)); err != nil {
			t.Fatalf("write zip entry %q: %v", name, err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close zip: %v", err)
	}

	return buffer.Bytes()
}

func TestAdminUploadsEPUBCourseAsDraftAndPublishes(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	epub := buildEPUB(t, epubOptions{
		Title:   "视频号运营实战",
		Author:  "张三、李四",
		Summary: "一本关于视频号运营的 EPUB 电子书。",
		Cover:   fakePNG(t),
	})
	adminClient.From("/admin/courses/create").Upload("/admin/courses", nil, webtest.File{
		Field:   "epub",
		Name:    "operation.epub",
		Content: epub,
	}).AssertRedirectContains("/admin/courses/")

	course, err := firstModel[models.Course](client, "title", "视频号运营实战")
	if err != nil {
		t.Fatalf("find uploaded course: %v", err)
	}
	if course.Author != "张三、李四" || course.Summary != "一本关于视频号运营的 EPUB 电子书。" {
		t.Fatalf("metadata not extracted: %+v", course)
	}
	if course.Status != models.CourseStatusDraft || course.EpubFileID == nil || course.CoverFileID == nil {
		t.Fatalf("unexpected uploaded course: %+v", course)
	}
	epubFile, err := model.Find[models.File](client.Context(), *course.EpubFileID)
	if err != nil {
		t.Fatal(err)
	}
	if epubFile.Mime != "application/epub+zip" || epubFile.OriginalName != "operation.epub" {
		t.Fatalf("unexpected epub file record: %+v", epubFile)
	}
	client.Disk("local").AssertExists(epubFile.Path)
	coverFile, err := model.Find[models.File](client.Context(), *course.CoverFileID)
	if err != nil {
		t.Fatal(err)
	}
	if coverFile.Mime != "image/png" {
		t.Fatalf("unexpected cover mime: %q", coverFile.Mime)
	}
	client.Disk("local").AssertExists(coverFile.Path)

	editURL := fmt.Sprintf("/admin/courses/%d/edit", course.ID)
	adminClient.Get(editURL).
		AssertOK().
		AssertInertia("Admin/Courses/Form").
		AssertProp("course.author", "张三、李四").
		AssertProp("course.epub.original_name", "operation.epub")

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 0)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).AssertNotFound()
	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).AssertNotFound()
	memberClient.Get(fmt.Sprintf("/media/courses/%d/epub", course.ID)).AssertNotFound()
	client.NewBrowser().Get(fmt.Sprintf("/media/courses/%d/epub", course.ID)).AssertRedirect("/login")

	adminClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().
		AssertInertia("Courses/Show").
		AssertProp("course.title", "视频号运营实战")
	adminClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("course.title", "视频号运营实战").
		AssertProp("progress", nil)

	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil).AssertRedirectContains(editURL)
	updated, err := model.Find[models.Course](client.Context(), course.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Status != models.CourseStatusPublished || updated.PublishedAt == nil {
		t.Fatalf("course not published: %+v", updated)
	}

	memberClient.Get("/courses").AssertOK().AssertInertia("Courses/Index").AssertProp("courses.total", 1)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().
		AssertInertia("Courses/Show").
		AssertProp("course.title", "视频号运营实战").
		AssertProp("course.author", "张三、李四")
	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("course.epub_file_id", course.EpubFileID)

	response := memberClient.WithoutRedirects().Get(fmt.Sprintf("/media/courses/%d/epub", course.ID))
	response.AssertStatus(302)
	if response.Header.Get("Location") == "" {
		t.Fatal("expected a signed URL for the epub file")
	}

	adminClient.Post(fmt.Sprintf("/admin/courses/%d/archive", course.ID), nil).AssertRedirectContains(editURL)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).AssertNotFound()
	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).AssertNotFound()
	memberClient.WithoutRedirects().Get(fmt.Sprintf("/media/courses/%d/epub", course.ID)).AssertNotFound()
}

func TestAdminUpdatesCourseMetadataAndCover(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, adminClient, "可编辑课程")
	oldCover, err := model.Find[models.File](client.Context(), *course.CoverFileID)
	if err != nil {
		t.Fatal(err)
	}
	editURL := fmt.Sprintf("/admin/courses/%d/edit", course.ID)

	adminClient.From(editURL).Upload(fmt.Sprintf("/admin/courses/%d", course.ID), url.Values{
		"_method":     {"PUT"},
		"title":       {"更新后的课程名"},
		"author":      {"王五"},
		"summary":     {"更新后的简介"},
		"category_id": {"0"},
		"is_pinned":   {"1"},
	}, webtest.File{Field: "cover", Name: "new-cover.png", Content: fakePNG(t)}).
		AssertRedirectContains(editURL)

	updated, err := model.Find[models.Course](client.Context(), course.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Title != "更新后的课程名" || updated.Author != "王五" || updated.Summary != "更新后的简介" || !updated.IsPinned {
		t.Fatalf("course metadata not updated: %+v", updated)
	}
	if updated.CoverFileID == nil || *updated.CoverFileID == oldCover.ID {
		t.Fatalf("cover should have been replaced: %v", updated.CoverFileID)
	}
	if _, err := model.Find[models.File](client.Context(), oldCover.ID); err == nil {
		t.Fatal("old cover file row should be deleted")
	}
	client.Disk("local").AssertMissing(oldCover.Path)

	adminClient.From(editURL).Put(fmt.Sprintf("/admin/courses/%d", course.ID), url.Values{
		"title": {""},
	}).AssertRedirectBackWithErrors("title")
}

func TestPublishRequiresEpubAndAdminReplacesEpub(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)

	// A course without an EPUB file cannot be published.
	emptyCourse := client.Create(factories.Course, func(c *models.Course) {
		c.CoverFileID = nil
		c.EpubFileID = nil
	})
	emptyEditURL := fmt.Sprintf("/admin/courses/%d/edit", emptyCourse.ID)
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", emptyCourse.ID), nil).AssertRedirectContains(emptyEditURL)
	storedEmpty, err := model.Find[models.Course](client.Context(), emptyCourse.ID)
	if err != nil {
		t.Fatal(err)
	}
	if storedEmpty.Status != models.CourseStatusDraft {
		t.Fatalf("course without epub must stay draft, got %q", storedEmpty.Status)
	}

	course := createCourse(t, client, adminClient, "可替换 EPUB 的课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)
	oldFile, err := model.Find[models.File](client.Context(), *course.EpubFileID)
	if err != nil {
		t.Fatal(err)
	}

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.PutJSON(fmt.Sprintf("/reader/courses/%d/progress", course.ID), map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 12.5, "chapter_title": "第一章 开始",
	}).AssertOK()
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/bookmarks", course.ID), map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 12.5, "chapter_title": "第一章 开始",
	}).AssertCreated()
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/annotations", course.ID), map[string]any{
		"cfi_range": "epubcfi(/6/2!/4/2,/1:0,/1:4)", "selected_text": "第一章", "note": "笔记", "color": "yellow",
	}).AssertCreated()

	editURL := fmt.Sprintf("/admin/courses/%d/edit", course.ID)
	badEpub := zipBytes(t, map[string]string{"index.html": "not an epub"})
	adminClient.From(editURL).Upload(fmt.Sprintf("/admin/courses/%d/epub", course.ID), url.Values{"_method": {"PUT"}}, webtest.File{
		Field: "epub", Name: "bad.epub", Content: badEpub,
	}).AssertRedirectBackWithErrors("epub")
	unchanged, _ := model.Find[models.Course](client.Context(), course.ID)
	if unchanged.EpubFileID == nil || *unchanged.EpubFileID != oldFile.ID {
		t.Fatal("invalid replacement must keep the existing epub")
	}

	newEpub := buildEPUB(t, epubOptions{Title: "新版课程", Author: "新作者", Summary: "新版简介"})
	adminClient.Upload(fmt.Sprintf("/admin/courses/%d/epub", course.ID), url.Values{"_method": {"PUT"}}, webtest.File{
		Field: "epub", Name: "new.epub", Content: newEpub,
	}).AssertRedirectContains(editURL)

	replaced, err := model.Find[models.Course](client.Context(), course.ID)
	if err != nil {
		t.Fatal(err)
	}
	if replaced.EpubFileID == nil || *replaced.EpubFileID == oldFile.ID {
		t.Fatal("epub file was not replaced")
	}
	// Metadata stays as edited by the admin.
	if replaced.Title != "可替换 EPUB 的课程" || replaced.Author != "测试作者" {
		t.Fatalf("metadata should not be overwritten by replacement: %+v", replaced)
	}
	if _, err := model.Find[models.File](client.Context(), oldFile.ID); err == nil {
		t.Fatal("old epub file row should be deleted")
	}
	client.Disk("local").AssertMissing(oldFile.Path)
	newFile, err := model.Find[models.File](client.Context(), *replaced.EpubFileID)
	if err != nil {
		t.Fatal(err)
	}
	client.Disk("local").AssertExists(newFile.Path)

	for _, modelName := range []string{"reading_progress", "bookmarks", "annotations"} {
		var count int
		switch modelName {
		case "reading_progress":
			count, err = model.Query[models.ReadingProgress]().WhereEq("course_id", course.ID).Count(client.Context())
		case "bookmarks":
			count, err = model.Query[models.Bookmark]().WhereEq("course_id", course.ID).Count(client.Context())
		default:
			count, err = model.Query[models.Annotation]().WhereEq("course_id", course.ID).Count(client.Context())
		}
		if err != nil {
			t.Fatal(err)
		}
		if count != 0 {
			t.Fatalf("%s should be cleared after epub replacement, got %d rows", modelName, count)
		}
	}

	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("progress", nil).
		AssertProp("bookmarks", []any{}).
		AssertProp("annotations", []any{})
}

func TestEPUBUploadRejectsInvalidFiles(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	adminClient := login(t, client, admin)

	cases := []struct {
		name    string
		content []byte
	}{
		{name: "not a zip", content: []byte("plain text, not an epub")},
		{name: "missing mimetype", content: zipBytes(t, map[string]string{
			"META-INF/container.xml": "<container/>",
		})},
		{name: "wrong mimetype", content: zipBytes(t, map[string]string{
			"mimetype":               "application/zip",
			"META-INF/container.xml": `<container><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>`,
			"content.opf":            `<package><metadata><title>x</title></metadata></package>`,
		})},
		{name: "missing container", content: zipBytes(t, map[string]string{
			"mimetype": "application/epub+zip",
		})},
		{name: "missing opf", content: zipBytes(t, map[string]string{
			"mimetype":               "application/epub+zip",
			"META-INF/container.xml": `<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>`,
		})},
		{name: "malformed opf", content: zipBytes(t, map[string]string{
			"mimetype":               "application/epub+zip",
			"META-INF/container.xml": `<container><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>`,
			"content.opf":            `<package><metadata>`,
		})},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			adminClient.From("/admin/courses/create").Upload("/admin/courses", nil, webtest.File{
				Field: "epub", Name: "bad.epub", Content: tc.content,
			}).AssertRedirectBackWithErrors("epub")
		})
	}

	if count, err := model.Query[models.Course]().Count(client.Context()); err != nil || count != 0 {
		t.Fatalf("invalid uploads must not create courses, count=%d err=%v", count, err)
	}
	if count, err := model.Query[models.File]().Count(client.Context()); err != nil || count != 0 {
		t.Fatalf("invalid uploads must not store files, count=%d err=%v", count, err)
	}
}

func TestDeletingCourseCleansFilesAndReaderData(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, adminClient, "待删除课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)

	memberClient := login(t, client.NewBrowser(), member)
	memberClient.PutJSON(fmt.Sprintf("/reader/courses/%d/progress", course.ID), map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 30, "chapter_title": "第一章 开始",
	}).AssertOK()
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/bookmarks", course.ID), map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 30, "chapter_title": "第一章 开始",
	}).AssertCreated()
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/annotations", course.ID), map[string]any{
		"cfi_range": "epubcfi(/6/2!/4/2,/1:0,/1:4)", "selected_text": "第一章", "note": "", "color": "green",
	}).AssertCreated()

	epubFile, _ := model.Find[models.File](client.Context(), *course.EpubFileID)
	coverFile, _ := model.Find[models.File](client.Context(), *course.CoverFileID)

	adminClient.Delete(fmt.Sprintf("/admin/courses/%d", course.ID)).AssertRedirectContains("/admin/courses")

	if _, err := model.Find[models.Course](client.Context(), course.ID); err == nil {
		t.Fatal("course should be deleted")
	}
	for _, fileID := range []int64{epubFile.ID, coverFile.ID} {
		if _, err := model.Find[models.File](client.Context(), fileID); err == nil {
			t.Fatalf("file %d should be deleted", fileID)
		}
	}
	client.Disk("local").AssertMissing(epubFile.Path)
	client.Disk("local").AssertMissing(coverFile.Path)

	if count, _ := model.Query[models.ReadingProgress]().WhereEq("course_id", course.ID).Count(client.Context()); count != 0 {
		t.Fatalf("progress should cascade delete, got %d", count)
	}
	if count, _ := model.Query[models.Bookmark]().WhereEq("course_id", course.ID).Count(client.Context()); count != 0 {
		t.Fatalf("bookmarks should cascade delete, got %d", count)
	}
	if count, _ := model.Query[models.Annotation]().WhereEq("course_id", course.ID).Count(client.Context()); count != 0 {
		t.Fatalf("annotations should cascade delete, got %d", count)
	}
}
