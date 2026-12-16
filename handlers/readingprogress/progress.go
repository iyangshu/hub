package readingprogress

import (
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type Form struct {
	CFI          string  `json:"cfi"`
	Percentage   float64 `json:"percentage"`
	ChapterTitle string  `json:"chapter_title"`
}

func (f *Form) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CFI,
			rule.Required.Message("缺少阅读位置"),
			rule.Max(500).Message("阅读位置过长"),
		).Label("阅读位置"),
		rule.Field(&f.Percentage,
			rule.Min(0).Message("阅读进度不能小于 0"),
			rule.Max(100).Message("阅读进度不能大于 100"),
		).Label("阅读进度"),
		rule.Field(&f.ChapterTitle,
			rule.Max(200).Message("章节名称不能超过 200 个字符"),
		).Label("章节名称"),
	)
}

func Update(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !course.IsVisibleTo(user) || !course.HasEpub() {
		return web.Abort(http.StatusNotFound)
	}
	form, err := r.Validate[Form]()
	if err != nil {
		return web.Fail(err)
	}

	progress, err := model.Query[models.ReadingProgress]().
		WhereEq("user_id", user.ID).
		WhereEq("course_id", course.ID).
		First(r)
	if err == nil {
		progress.CFI = form.CFI
		progress.Percentage = form.Percentage
		progress.ChapterTitle = form.ChapterTitle
		if err := model.Save(r, &progress); err != nil {
			return web.Fail(err)
		}

		return web.JSON(progress)
	}
	if !db.IsNotFound(err) {
		return web.Fail(err)
	}

	progress = models.ReadingProgress{
		UserID:       user.ID,
		CourseID:     course.ID,
		CFI:          form.CFI,
		Percentage:   form.Percentage,
		ChapterTitle: form.ChapterTitle,
	}
	if err := model.Create(r, &progress); err != nil {
		if !db.IsUniqueViolation(err) {
			return web.Fail(err)
		}
		existing, findErr := model.Query[models.ReadingProgress]().
			WhereEq("user_id", user.ID).
			WhereEq("course_id", course.ID).
			First(r)
		if findErr != nil {
			return web.Fail(findErr)
		}
		existing.CFI = form.CFI
		existing.Percentage = form.Percentage
		existing.ChapterTitle = form.ChapterTitle
		if saveErr := model.Save(r, &existing); saveErr != nil {
			return web.Fail(saveErr)
		}
		progress = existing
	}

	return web.JSON(progress)
}
