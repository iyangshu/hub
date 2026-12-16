package courseepubs

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/epubbooks"
	"app/flash"
	"app/models"
)

type Form struct {
	Epub *web.Upload `json:"epub"`
}

func (f *Form) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Epub,
			rule.Required.Message("请选择 EPUB 文件"),
		).Label("EPUB 文件"),
	)
}

func Update(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[Form]()
	if err != nil {
		return web.Fail(err)
	}

	if _, err := epubbooks.Parse(form.Epub); err != nil {
		if epubbooks.IsInvalid(err) {
			return web.Invalid("epub", err.Error())
		}

		return web.Fail(err)
	}

	newFile, err := actions.StoreEPUB(r, form.Epub)
	if err != nil {
		return web.Fail(err)
	}

	oldEpubID := course.EpubFileID
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &course, db.Values{"epub_file_id": newFile.ID}); err != nil {
			return err
		}
		if _, err := model.Query[models.ReadingProgress]().WhereEq("course_id", course.ID).Delete(ctx); err != nil {
			return err
		}
		if _, err := model.Query[models.Bookmark]().WhereEq("course_id", course.ID).Delete(ctx); err != nil {
			return err
		}
		_, err := model.Query[models.Annotation]().WhereEq("course_id", course.ID).Delete(ctx)

		return err
	})
	if err != nil {
		_ = actions.DeleteFile(context.WithoutCancel(r), newFile)

		return web.Fail(err)
	}

	if oldEpubID != nil && *oldEpubID != newFile.ID {
		if oldFile, err := model.Find[models.File](r, *oldEpubID); err == nil {
			_ = actions.DeleteFile(r, &oldFile)
		}
	}

	flash.Success(r, "EPUB 文件已替换，相关阅读进度、书签和划线笔记已清空")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}
