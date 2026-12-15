package singlecourses

import (
	"context"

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
)

type SingleCourseForm struct {
	Title      string      `json:"title"`
	Summary    string      `json:"summary"`
	CategoryID int64       `json:"category_id"`
	IsPinned   bool        `json:"is_pinned"`
	Cover      *web.Upload `json:"cover"`
	Package    *web.Upload `json:"package"`
}

func (f *SingleCourseForm) Rules() validation.Rules {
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
		rule.Field(&f.Package,
			rule.Required.Message("请选择 HTML 课件 zip 文件"),
			rule.Mimes("zip").Message("HTML 课件必须是 zip 压缩包"),
			rule.Max(204800).Message("zip 文件不能超过 200 MB"),
		).Label("HTML 课件"),
	)
}

func Create(r *web.Request) *web.Response {
	categories, err := model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindCourse).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Courses/SingleForm", inertia.Props{
		"categories": categories,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[SingleCourseForm]()
	if err != nil {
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

	var coverID *int64
	if form.Cover != nil {
		file, err := actions.StoreUpload(r, form.Cover, "courses/covers")
		if err != nil {
			removePackage()

			return web.Fail(err)
		}
		coverID = &file.ID
	}

	categoryID := optionalID(form.CategoryID)
	course := models.Course{
		Title:       form.Title,
		Summary:     form.Summary,
		CategoryID:  categoryID,
		CoverFileID: coverID,
		IsPinned:    form.IsPinned,
		Status:      models.CourseStatusDraft,
		Mode:        models.CourseModeSingle,
		CreatedBy:   models.CurrentUser(r).ID,
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &course); err != nil {
			return err
		}
		lesson := models.Lesson{
			CourseID:      course.ID,
			Title:         course.Title,
			Type:          models.LessonTypeHTML,
			HtmlPackageID: &pkg.ID,
		}

		return model.Create(ctx, &lesson)
	})
	if err != nil {
		removePackage()

		return web.Fail(err)
	}

	flash.Success(r, "整课已上传并保存为草稿，可预览后发布")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}

func optionalID(id int64) *int64 {
	if id <= 0 {
		return nil
	}

	return &id
}
