package admincourses

import (
	"context"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/epubbooks"
	"app/flash"
	"app/models"
)

type Filters struct {
	Q      string `json:"q"`
	Status string `json:"status"`
}

type UploadForm struct {
	Epub *web.Upload `json:"epub"`
}

func (f *UploadForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Epub,
			rule.Required.Message("请选择 EPUB 文件"),
		).Label("EPUB 文件"),
	)
}

type CourseForm struct {
	Title      string      `json:"title"`
	Author     string      `json:"author"`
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
		rule.Field(&f.Author,
			rule.Max(100).Message("作者不能超过 100 个字符"),
		).Label("作者"),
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
		query = query.WhereGroup(func(q *model.Builder[models.Course]) *model.Builder[models.Course] {
			return q.WhereLike("title", pattern, false).OrWhereLike("author", pattern, false)
		})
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
	return inertia.Render("Admin/Courses/Upload")
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[UploadForm]()
	if err != nil {
		return web.Fail(err)
	}

	meta, err := epubbooks.Parse(form.Epub)
	if err != nil {
		if epubbooks.IsInvalid(err) {
			return web.Invalid("epub", err.Error())
		}

		return web.Fail(err)
	}

	epubFile, err := actions.StoreEPUB(r, form.Epub)
	if err != nil {
		return web.Fail(err)
	}

	var coverFile *models.File
	if meta.Cover != nil {
		coverFile, err = actions.StoreCover(r, meta.Cover.Data, meta.Cover.Ext, meta.Cover.Mime, "cover."+meta.Cover.Ext)
		if err != nil {
			_ = actions.DeleteFile(context.WithoutCancel(r), epubFile)

			return web.Fail(err)
		}
	}

	course := models.Course{
		Title:      meta.Title,
		Author:     meta.Author,
		Summary:    meta.Summary,
		EpubFileID: &epubFile.ID,
		Status:     models.CourseStatusDraft,
		CreatedBy:  models.CurrentUser(r).ID,
	}
	if coverFile != nil {
		course.CoverFileID = &coverFile.ID
	}
	if err := model.Create(r, &course); err != nil {
		_ = actions.DeleteFile(context.WithoutCancel(r), epubFile)
		_ = actions.DeleteFile(context.WithoutCancel(r), coverFile)

		return web.Fail(err)
	}

	flash.Success(r, "EPUB 课程已上传并保存为草稿，已自动提取书籍信息")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}

func Edit(r *web.Request) *web.Response {
	course, err := model.Query[models.Course]().With("category", "epub").FromRoute(r, "course")
	if err != nil {
		return web.Fail(err)
	}
	categories, err := courseCategories(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Courses/Form", inertia.Props{
		"course":     course,
		"categories": categories,
	})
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

	oldCoverID := course.CoverFileID
	var newCover *models.File
	if form.Cover != nil {
		newCover, err = actions.StoreUpload(r, form.Cover, "courses/covers")
		if err != nil {
			return web.Fail(err)
		}
	}

	course.Title = form.Title
	course.Author = form.Author
	course.Summary = form.Summary
	course.CategoryID = optionalID(form.CategoryID)
	course.IsPinned = form.IsPinned
	if newCover != nil {
		course.CoverFileID = &newCover.ID
	}
	if err := model.Save(r, &course); err != nil {
		if newCover != nil {
			_ = actions.DeleteFile(context.WithoutCancel(r), newCover)
		}

		return web.Fail(err)
	}
	if newCover != nil && oldCoverID != nil && *oldCoverID != newCover.ID {
		if oldCover, err := model.Find[models.File](r, *oldCoverID); err == nil {
			_ = actions.DeleteFile(r, &oldCover)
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
	coverID := course.CoverFileID
	epubID := course.EpubFileID
	if err := model.Delete(r, &course); err != nil {
		return web.Fail(err)
	}

	if coverID != nil {
		if file, err := model.Find[models.File](r, *coverID); err == nil {
			_ = actions.DeleteFile(r, &file)
		}
	}
	if epubID != nil {
		if file, err := model.Find[models.File](r, *epubID); err == nil {
			_ = actions.DeleteFile(r, &file)
		}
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
