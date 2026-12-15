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

	courseCount, err := model.Query[models.Course]().WhereEq("status", models.CourseStatusPublished).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	standardCount, err := model.Query[models.Standard]().WhereNotNull("current_version_id").Count(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Dashboard", inertia.Props{
		"standards":        standards,
		"courses":          courses,
		"courseCategories": courseCategories,
		"stats": map[string]int{
			"courses":   courseCount,
			"standards": standardCount,
		},
	})
}
