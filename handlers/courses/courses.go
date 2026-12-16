package courses

import (
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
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
		WhereNotNull("epub_file_id").
		With("category")
	if filters.Category > 0 {
		query = query.WhereEq("category_id", filters.Category)
	}
	if filters.Q != "" {
		pattern := "%" + filters.Q + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Course]) *model.Builder[models.Course] {
			return q.WhereLike("title", pattern, false).OrWhereLike("author", pattern, false).OrWhereLike("summary", pattern, false)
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

	progress := map[int64]float64{}
	items := courses.Items()
	if user := models.CurrentUser(r); user != nil && len(items) > 0 {
		ids := make([]int64, 0, len(items))
		for _, course := range items {
			ids = append(ids, course.ID)
		}
		rows, err := model.Query[models.ReadingProgress]().
			WhereEq("user_id", user.ID).
			WhereIn("course_id", ids).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		for _, row := range rows {
			progress[row.CourseID] = row.Percentage
		}
	}

	return inertia.Render("Courses/Index", inertia.Props{
		"courses":    courses.WithQueryString(),
		"categories": categories,
		"filters":    filters,
		"progress":   progress,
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

	var progress *models.ReadingProgress
	if user != nil {
		row, err := model.Query[models.ReadingProgress]().
			WhereEq("user_id", user.ID).
			WhereEq("course_id", course.ID).
			First(r)
		if err == nil {
			progress = &row
		} else if !db.IsNotFound(err) {
			return web.Fail(err)
		}
	}

	return inertia.Render("Courses/Show", inertia.Props{
		"course":    course,
		"progress":  progress,
		"canManage": user != nil && user.IsAdmin(),
	})
}

func Read(r *web.Request) *web.Response {
	course, err := model.Query[models.Course]().With("category").FromRoute(r, "course")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !course.IsVisibleTo(user) || !course.HasEpub() {
		return web.Abort(http.StatusNotFound)
	}

	props := inertia.Props{
		"course":      course,
		"progress":    nil,
		"bookmarks":   []models.Bookmark{},
		"annotations": []models.Annotation{},
		"canManage":   user != nil && user.IsAdmin(),
	}
	if user != nil {
		progress, err := model.Query[models.ReadingProgress]().
			WhereEq("user_id", user.ID).
			WhereEq("course_id", course.ID).
			First(r)
		if err == nil {
			props["progress"] = progress
		} else if !db.IsNotFound(err) {
			return web.Fail(err)
		}

		bookmarks, err := model.Query[models.Bookmark]().
			WhereEq("user_id", user.ID).
			WhereEq("course_id", course.ID).
			OrderByDesc("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		props["bookmarks"] = bookmarks

		annotations, err := model.Query[models.Annotation]().
			WhereEq("user_id", user.ID).
			WhereEq("course_id", course.ID).
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		props["annotations"] = annotations
	}

	return inertia.Render("Courses/Read", props)
}
