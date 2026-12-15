package courses

import (
	"fmt"
	"net/http"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/htmlpackages"
	"app/models"
	"app/services"
)

type Filters struct {
	Q        string `json:"q"`
	Category int64  `json:"category"`
}

func Index(r *web.Request) *web.Response {
	filters := Filters{}
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Course]().
		WhereEq("status", models.CourseStatusPublished).
		With("category")
	if filters.Category > 0 {
		query = query.WhereEq("category_id", filters.Category)
	}
	if filters.Q != "" {
		pattern := "%" + filters.Q + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Course]) *model.Builder[models.Course] {
			return q.WhereLike("title", pattern, false).OrWhereLike("summary", pattern, false)
		})
	}

	courses, err := query.
		OrderByDesc("is_pinned").
		OrderByDesc("published_at").
		OrderByDesc("id").
		Paginate(r, r.Page(12))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindCourse).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Courses/Index", inertia.Props{
		"courses":    courses.WithQueryString(),
		"categories": categories,
		"filters":    filters,
	})
}

func Show(r *web.Request) *web.Response {
	course, err := model.Query[models.Course]().With("category").FromRoute(r, "course")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !course.IsVisibleTo(user) {
		return web.Abort(http.StatusNotFound)
	}

	lessons, err := model.Query[models.Lesson]().
		WhereEq("course_id", course.ID).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Courses/Show", inertia.Props{
		"course":    course,
		"lessons":   lessons,
		"canManage": user != nil && user.IsAdmin(),
	})
}

func Learn(r *web.Request) *web.Response {
	course, err := model.Query[models.Course]().With("category").FromRoute(r, "course")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !course.IsVisibleTo(user) {
		return web.Abort(http.StatusNotFound)
	}

	lesson, err := model.Related[models.Lesson](&course, "lessons").
		With("html_package", "file").
		FromRoute(r, "lesson")
	if err != nil {
		return web.Fail(err)
	}

	contentURL, err := contentURL(r, &lesson)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	lessons, err := model.Query[models.Lesson]().
		WhereEq("course_id", course.ID).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Courses/Learn", inertia.Props{
		"course":     course,
		"lesson":     lesson,
		"lessons":    lessons,
		"contentUrl": contentURL,
		"canManage":  user != nil && user.IsAdmin(),
	})
}

func contentURL(r *web.Request, lesson *models.Lesson) (string, error) {
	switch lesson.Type {
	case models.LessonTypeVideo, models.LessonTypePDF:
		if lesson.FileID == nil {
			return "", fmt.Errorf("lesson %d has no file", lesson.ID)
		}

		return fmt.Sprintf("/media/lessons/%d", lesson.ID), nil
	case models.LessonTypeHTML:
		if lesson.HtmlPackageID == nil || lesson.HtmlPackage == nil {
			return "", fmt.Errorf("lesson %d has no html package", lesson.ID)
		}

		return htmlpackages.EntryURL(
			services.From(r).AssetsURL,
			config.From(r).App.Key,
			lesson.HtmlPackage,
			date.Now(r),
			htmlpackages.DefaultTTL,
		), nil
	default:
		return "", fmt.Errorf("unknown lesson type %q", lesson.Type)
	}
}
