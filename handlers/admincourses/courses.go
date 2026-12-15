package admincourses

import (
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/flash"
	"app/htmlpackages"
	"app/models"
	"app/services"
)

type Filters struct {
	Q      string `json:"q"`
	Status string `json:"status"`
}

type CourseForm struct {
	Title      string      `json:"title"`
	Summary    string      `json:"summary"`
	CategoryID int64       `json:"category_id"`
	IsPinned   bool        `json:"is_pinned"`
	Cover      *web.Upload `json:"cover"`
}

func (f *CourseForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title,
			rule.Required.Message("请输入课程名称"),
			rule.Max(200).Message("课程名称不能超过 200 个字符"),
		).Label("课程名称"),
		rule.Field(&f.Summary,
			rule.Max(2000).Message("课程简介不能超过 2000 个字符"),
		).Label("课程简介"),
		rule.Field(&f.CategoryID,
			rule.When(f.CategoryID != 0, model.Exists[models.Category]().Where("kind", models.CategoryKindCourse).Message("所选课程分类不存在")),
		),
		rule.Field(&f.Cover,
			rule.Image.Message("课程封面必须是 JPG、PNG、GIF、BMP 或 WebP 图片"),
			rule.Max(5120).Message("课程封面不能超过 5 MB"),
		).Label("课程封面"),
	)
}

func Index(r *web.Request) *web.Response {
	filters := Filters{}
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Course]().With("category")
	switch filters.Status {
	case models.CourseStatusDraft, models.CourseStatusPublished, models.CourseStatusArchived:
		query = query.WhereEq("status", filters.Status)
	}
	if filters.Q != "" {
		pattern := "%" + filters.Q + "%"
		query = query.WhereLike("title", pattern, false)
	}

	courses, err := query.OrderByDesc("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Courses/Index", inertia.Props{
		"courses": courses.WithQueryString(),
		"filters": filters,
	})
}

func Create(r *web.Request) *web.Response {
	categories, err := courseCategories(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Courses/Form", inertia.Props{
		"course":     nil,
		"categories": categories,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CourseForm]()
	if err != nil {
		return web.Fail(err)
	}

	course := models.Course{
		Title:      form.Title,
		Summary:    form.Summary,
		CategoryID: optionalID(form.CategoryID),
		IsPinned:   form.IsPinned,
		Status:     models.CourseStatusDraft,
		Mode:       models.CourseModeLessons,
		CreatedBy:  models.CurrentUser(r).ID,
	}
	if form.Cover != nil {
		file, err := actions.StoreUpload(r, form.Cover, "courses/covers")
		if err != nil {
			return web.Fail(err)
		}
		course.CoverFileID = &file.ID
	}
	if err := model.Create(r, &course); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "课程已创建")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}

func Edit(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	categories, err := courseCategories(r)
	if err != nil {
		return web.Fail(err)
	}

	props := inertia.Props{
		"course":     course,
		"categories": categories,
		"lesson":     nil,
		"previewUrl": "",
	}
	if course.IsSingle() {
		lesson, err := model.Query[models.Lesson]().
			WhereEq("course_id", course.ID).
			With("html_package").
			OrderBy("id").
			First(r)
		if err == nil {
			props["lesson"] = lesson
			if lesson.HtmlPackage != nil {
				props["previewUrl"] = htmlpackages.EntryURL(
					services.From(r).AssetsURL,
					config.From(r).App.Key,
					lesson.HtmlPackage,
					date.Now(r),
					htmlpackages.DefaultTTL,
				)
			}
		} else if !db.IsNotFound(err) {
			return web.Fail(err)
		}
	}

	return inertia.Render("Admin/Courses/Form", props)
}

func Update(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[CourseForm]()
	if err != nil {
		return web.Fail(err)
	}

	course.Title = form.Title
	course.Summary = form.Summary
	course.CategoryID = optionalID(form.CategoryID)
	course.IsPinned = form.IsPinned
	if form.Cover != nil {
		file, err := actions.StoreUpload(r, form.Cover, "courses/covers")
		if err != nil {
			return web.Fail(err)
		}
		course.CoverFileID = &file.ID
	}
	if err := model.Save(r, &course); err != nil {
		return web.Fail(err)
	}
	if course.IsSingle() {
		lesson, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).OrderBy("id").First(r)
		if err == nil && lesson.Title != course.Title {
			if err := model.Update(r, &lesson, db.Values{"title": course.Title}); err != nil {
				return web.Fail(err)
			}
		} else if err != nil && !db.IsNotFound(err) {
			return web.Fail(err)
		}
	}

	flash.Success(r, "课程信息已保存")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}

func Destroy(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if course.IsSingle() {
		lessons, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).Get(r)
		if err != nil {
			return web.Fail(err)
		}
		for _, lesson := range lessons {
			if lesson.HtmlPackageID == nil {
				continue
			}
			if pkg, err := model.Find[models.HtmlPackage](r, *lesson.HtmlPackageID); err == nil {
				_ = htmlpackages.Remove(r, &pkg)
			}
		}
	}
	if err := model.Delete(r, &course); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "课程已删除")

	return web.RedirectRoute("admin.courses.index")
}

func courseCategories(r *web.Request) ([]models.Category, error) {
	return model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindCourse).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
}

func optionalID(id int64) *int64 {
	if id <= 0 {
		return nil
	}

	return &id
}
