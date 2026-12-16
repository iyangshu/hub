package bookmarks

import (
	"net/http"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreForm struct {
	CFI          string  `json:"cfi"`
	Percentage   float64 `json:"percentage"`
	ChapterTitle string  `json:"chapter_title"`
}

func (f *StoreForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CFI,
			rule.Required.Message("缺少书签位置"),
			rule.Max(500).Message("书签位置过长"),
		).Label("书签位置"),
		rule.Field(&f.Percentage,
			rule.Min(0).Message("阅读进度不能小于 0"),
			rule.Max(100).Message("阅读进度不能大于 100"),
		).Label("阅读进度"),
		rule.Field(&f.ChapterTitle,
			rule.Max(200).Message("章节名称不能超过 200 个字符"),
		).Label("章节名称"),
	)
}

func Store(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !course.IsVisibleTo(user) || !course.HasEpub() {
		return web.Abort(http.StatusNotFound)
	}
	form, err := r.Validate[StoreForm]()
	if err != nil {
		return web.Fail(err)
	}

	bookmark := models.Bookmark{
		UserID:       user.ID,
		CourseID:     course.ID,
		CFI:          form.CFI,
		Percentage:   form.Percentage,
		ChapterTitle: form.ChapterTitle,
	}
	if err := model.Create(r, &bookmark); err != nil {
		return web.Fail(err)
	}

	return web.JSON(bookmark).WithStatus(http.StatusCreated)
}

func Destroy(r *web.Request) *web.Response {
	bookmark, err := model.FromRoute[models.Bookmark](r, "bookmark")
	if err != nil {
		return web.Fail(err)
	}
	if bookmark.UserID != models.CurrentUser(r).ID {
		return web.Abort(http.StatusNotFound)
	}
	if err := model.Delete(r, &bookmark); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]bool{"ok": true})
}
