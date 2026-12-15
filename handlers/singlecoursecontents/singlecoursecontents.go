package singlecoursecontents

import (
	"context"
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/htmlpackages"
	"app/models"
)

type ContentForm struct {
	Package *web.Upload `json:"package"`
}

func (f *ContentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Package,
			rule.Required.Message("请选择 HTML 课件 zip 文件"),
			rule.Mimes("zip").Message("HTML 课件必须是 zip 压缩包"),
			rule.Max(204800).Message("zip 文件不能超过 200 MB"),
		).Label("HTML 课件"),
	)
}

func Update(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if !course.IsSingle() {
		return web.Abort(http.StatusNotFound)
	}
	form, err := r.Validate[ContentForm]()
	if err != nil {
		return web.Fail(err)
	}

	lesson, err := model.Query[models.Lesson]().WhereEq("course_id", course.ID).OrderBy("id").First(r)
	hasLesson := err == nil
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}

	pkg, err := htmlpackages.Import(r, form.Package, models.CurrentUser(r).ID)
	if err != nil {
		if htmlpackages.IsInvalid(err) {
			return web.Invalid("package", err.Error())
		}

		return web.Fail(err)
	}
	removePackage := func() {
		_ = htmlpackages.Remove(context.WithoutCancel(r), pkg)
	}

	var oldPackageID *int64
	if hasLesson {
		oldPackageID = lesson.HtmlPackageID
		lesson.Title = course.Title
		lesson.Type = models.LessonTypeHTML
		lesson.FileID = nil
		lesson.DurationSeconds = nil
		lesson.HtmlPackageID = &pkg.ID
		if err := model.Save(r, &lesson); err != nil {
			removePackage()

			return web.Fail(err)
		}
	} else {
		lesson = models.Lesson{
			CourseID:      course.ID,
			Title:         course.Title,
			Type:          models.LessonTypeHTML,
			HtmlPackageID: &pkg.ID,
		}
		if err := model.Create(r, &lesson); err != nil {
			removePackage()

			return web.Fail(err)
		}
	}

	if oldPackageID != nil && *oldPackageID != pkg.ID {
		if oldPackage, err := model.Find[models.HtmlPackage](r, *oldPackageID); err == nil {
			_ = htmlpackages.Remove(r, &oldPackage)
		}
	}

	flash.Success(r, "整课课件已替换")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}
