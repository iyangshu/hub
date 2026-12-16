package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	standards, err := model.Query[models.Standard]().
		WhereNotNull("current_version_id").
		With("current_version", "category").
		OrderByDesc("is_pinned").
		Latest("updated_at").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	courses, err := model.Query[models.Course]().
		WhereEq("status", models.CourseStatusPublished).
		WhereNotNull("epub_file_id").
		With("category").
		OrderByDesc("is_pinned").
		OrderByDesc("published_at").
		OrderByDesc("id").
		Limit(6).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	courseCategories, err := model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindCourse).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	courseCount, err := model.Query[models.Course]().
		WhereEq("status", models.CourseStatusPublished).
		WhereNotNull("epub_file_id").
		Count(r)
	if err != nil {
		return web.Fail(err)
	}
	standardCount, err := model.Query[models.Standard]().WhereNotNull("current_version_id").Count(r)
	if err != nil {
		return web.Fail(err)
	}

	continueReading := []models.ReadingProgress{}
	if user := models.CurrentUser(r); user != nil {
		rows, err := model.Query[models.ReadingProgress]().
			WhereEq("user_id", user.ID).
			With("course", "course.category").
			OrderByDesc("updated_at").
			Limit(8).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		for _, row := range rows {
			if row.Course == nil || !row.Course.IsPublished() || !row.Course.HasEpub() {
				continue
			}
			continueReading = append(continueReading, row)
			if len(continueReading) == 3 {
				break
			}
		}
	}

	return inertia.Render("Dashboard", inertia.Props{
		"standards":        standards,
		"courses":          courses,
		"courseCategories": courseCategories,
		"continueReading":  continueReading,
		"stats": map[string]int{
			"courses":   courseCount,
			"standards": standardCount,
		},
	})
}
