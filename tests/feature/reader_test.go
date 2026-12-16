package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/model"

	"app/models"
)

func TestReadingProgressIsSavedResumedAndIsolatedPerUser(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	other := memberUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, adminClient, "进度测试课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)

	memberClient := login(t, client.NewBrowser(), member)
	progressURL := fmt.Sprintf("/reader/courses/%d/progress", course.ID)
	memberClient.PutJSON(progressURL, map[string]any{
		"cfi": "epubcfi(/6/4!/4/2/2)", "percentage": 12.5, "chapter_title": "第一章 开始",
	}).AssertOK().AssertJSONPath("cfi", "epubcfi(/6/4!/4/2/2)")

	memberClient.PutJSON(progressURL, map[string]any{
		"cfi": "epubcfi(/6/6!/4/2/4)", "percentage": 58.25, "chapter_title": "第二章 进阶",
	}).AssertOK()

	stored, err := model.Query[models.ReadingProgress]().
		WhereEq("user_id", member.ID).
		WhereEq("course_id", course.ID).
		First(client.Context())
	if err != nil {
		t.Fatalf("find saved progress: %v", err)
	}
	if stored.CFI != "epubcfi(/6/6!/4/2/4)" || stored.Percentage != 58.25 || stored.ChapterTitle != "第二章 进阶" {
		t.Fatalf("unexpected progress row: %+v", stored)
	}
	if count, _ := model.Query[models.ReadingProgress]().WhereEq("user_id", member.ID).Count(client.Context()); count != 1 {
		t.Fatalf("progress should be upserted, got %d rows", count)
	}

	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("progress.cfi", "epubcfi(/6/6!/4/2/4)").
		AssertProp("progress.percentage", 58.25)
	memberClient.Get(fmt.Sprintf("/courses/%d", course.ID)).
		AssertOK().
		AssertInertia("Courses/Show").
		AssertProp("progress.percentage", 58.25).
		AssertProp("progress.chapter_title", "第二章 进阶")
	memberClient.Get("/").
		AssertOK().
		AssertInertia("Dashboard").
		AssertProp("continueReading.0.course.title", "进度测试课程").
		AssertProp("continueReading.0.percentage", 58.25)
	memberClient.Get("/courses").
		AssertOK().
		AssertInertia("Courses/Index").
		AssertProp(fmt.Sprintf("progress.%d", course.ID), 58.25)

	memberClient.PutJSON(progressURL, map[string]any{
		"cfi": "", "percentage": 10, "chapter_title": "x",
	}).AssertStatus(422)
	memberClient.PutJSON(progressURL, map[string]any{
		"cfi": "valid", "percentage": 101, "chapter_title": "x",
	}).AssertStatus(422)

	otherClient := login(t, client.NewBrowser(), other)
	otherClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("progress", nil)
	otherClient.PutJSON(progressURL, map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 5, "chapter_title": "第一章 开始",
	}).AssertOK()
	if count, _ := model.Query[models.ReadingProgress]().WhereEq("course_id", course.ID).Count(client.Context()); count != 2 {
		t.Fatalf("each user should have their own progress row, got %d", count)
	}
	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("progress.cfi", "epubcfi(/6/6!/4/2/4)")

	draftClient := login(t, client.NewBrowser(), memberUser(t, client))
	draft := createCourse(t, client, adminClient, "未发布进度课程")
	draftClient.PutJSON(fmt.Sprintf("/reader/courses/%d/progress", draft.ID), map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 1, "chapter_title": "x",
	}).AssertNotFound()
	client.NewBrowser().PutJSON(progressURL, map[string]any{
		"cfi": "epubcfi(/6/2!/4/2/2)", "percentage": 1, "chapter_title": "x",
	}).AssertUnauthorized()
}

func TestReaderBookmarksCRUDAndOwnership(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	other := memberUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, adminClient, "书签测试课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)

	memberClient := login(t, client.NewBrowser(), member)
	bookmarksURL := fmt.Sprintf("/reader/courses/%d/bookmarks", course.ID)
	memberClient.PostJSON(bookmarksURL, map[string]any{
		"cfi": "epubcfi(/6/4!/4/2/2)", "percentage": 20, "chapter_title": "第一章 开始",
	}).AssertCreated().AssertJSONPath("cfi", "epubcfi(/6/4!/4/2/2)")

	stored, err := firstModel[models.Bookmark](client, "course_id", course.ID)
	if err != nil {
		t.Fatalf("bookmark not stored: %v", err)
	}
	bookmarkID := stored.ID
	if stored.UserID != member.ID || stored.CourseID != course.ID || stored.CFI != "epubcfi(/6/4!/4/2/2)" {
		t.Fatalf("unexpected bookmark: %+v", stored)
	}

	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("bookmarks.0.id", bookmarkID).
		AssertProp("bookmarks.0.chapter_title", "第一章 开始")

	memberClient.PostJSON(bookmarksURL, map[string]any{
		"cfi": "", "percentage": 20, "chapter_title": "x",
	}).AssertStatus(422)

	otherClient := login(t, client.NewBrowser(), other)
	otherClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("bookmarks", []any{})
	otherClient.Delete(fmt.Sprintf("/reader/bookmarks/%d", bookmarkID)).AssertNotFound()
	if _, err := model.Find[models.Bookmark](client.Context(), bookmarkID); err != nil {
		t.Fatalf("other user must not delete bookmark: %v", err)
	}

	memberClient.Delete(fmt.Sprintf("/reader/bookmarks/%d", bookmarkID)).AssertOK()
	if _, err := model.Find[models.Bookmark](client.Context(), bookmarkID); err == nil {
		t.Fatal("bookmark should be deleted")
	}

	draft := createCourse(t, client, adminClient, "未发布书签课程")
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/bookmarks", draft.ID), map[string]any{
		"cfi": "epubcfi(/6/4!/4/2/2)", "percentage": 20, "chapter_title": "x",
	}).AssertNotFound()
}

func TestReaderAnnotationsCRUDAndOwnership(t *testing.T) {
	client := newClient(t)
	admin := adminUser(t, client)
	member := memberUser(t, client)
	other := memberUser(t, client)
	adminClient := login(t, client, admin)
	course := createCourse(t, client, adminClient, "笔记测试课程")
	adminClient.Post(fmt.Sprintf("/admin/courses/%d/publish", course.ID), nil)

	memberClient := login(t, client.NewBrowser(), member)
	annotationsURL := fmt.Sprintf("/reader/courses/%d/annotations", course.ID)
	memberClient.PostJSON(annotationsURL, map[string]any{
		"cfi_range":     "epubcfi(/6/4!/4/2,/1:0,/1:4)",
		"selected_text": "第一章",
		"note":          "第一条笔记",
		"color":         "yellow",
	}).AssertCreated().AssertJSONPath("note", "第一条笔记")

	stored, err := firstModel[models.Annotation](client, "course_id", course.ID)
	if err != nil {
		t.Fatalf("annotation not stored: %v", err)
	}
	annotationID := stored.ID
	if stored.UserID != member.ID || stored.Note != "第一条笔记" || stored.Color != "yellow" {
		t.Fatalf("unexpected annotation: %+v", stored)
	}

	memberClient.PostJSON(annotationsURL, map[string]any{
		"cfi_range": "epubcfi(/6/4!/4/2,/1:0,/1:4)", "selected_text": "x", "note": "", "color": "purple",
	}).AssertStatus(422)
	memberClient.PostJSON(annotationsURL, map[string]any{
		"cfi_range": "", "selected_text": "x", "note": "", "color": "yellow",
	}).AssertStatus(422)

	memberClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("annotations.0.id", annotationID).
		AssertProp("annotations.0.note", "第一条笔记")

	otherClient := login(t, client.NewBrowser(), other)
	otherClient.Get(fmt.Sprintf("/courses/%d/read", course.ID)).
		AssertOK().
		AssertInertia("Courses/Read").
		AssertProp("annotations", []any{})
	otherClient.PutJSON(fmt.Sprintf("/reader/annotations/%d", annotationID), map[string]any{
		"note": "篡改", "color": "blue",
	}).AssertNotFound()
	otherClient.Delete(fmt.Sprintf("/reader/annotations/%d", annotationID)).AssertNotFound()

	memberClient.PutJSON(fmt.Sprintf("/reader/annotations/%d", annotationID), map[string]any{
		"note": "更新后的笔记", "color": "green",
	}).AssertOK().AssertJSONPath("note", "更新后的笔记").AssertJSONPath("color", "green")
	updated, err := model.Find[models.Annotation](client.Context(), annotationID)
	if err != nil || updated.Note != "更新后的笔记" || updated.Color != "green" {
		t.Fatalf("annotation not updated: %+v err=%v", updated, err)
	}
	memberClient.PutJSON(fmt.Sprintf("/reader/annotations/%d", annotationID), map[string]any{
		"note": "x", "color": "unknown",
	}).AssertStatus(422)

	memberClient.Delete(fmt.Sprintf("/reader/annotations/%d", annotationID)).AssertOK()
	if _, err := model.Find[models.Annotation](client.Context(), annotationID); err == nil {
		t.Fatal("annotation should be deleted")
	}

	draft := createCourse(t, client, adminClient, "未发布笔记课程")
	memberClient.PostJSON(fmt.Sprintf("/reader/courses/%d/annotations", draft.ID), map[string]any{
		"cfi_range": "epubcfi(/6/4!/4/2,/1:0,/1:4)", "selected_text": "x", "note": "", "color": "yellow",
	}).AssertNotFound()
}
