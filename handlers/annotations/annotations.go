package annotations

import (
	"net/http"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

var annotationColors = []string{"yellow", "green", "blue", "pink"}

type StoreForm struct {
	CFIRange     string `json:"cfi_range"`
	SelectedText string `json:"selected_text"`
	Note         string `json:"note"`
	Color        string `json:"color"`
}

func (f *StoreForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CFIRange,
			rule.Required.Message("缺少划线位置"),
			rule.Max(500).Message("划线位置过长"),
		).Label("划线位置"),
		rule.Field(&f.SelectedText,
			rule.Required.Message("缺少划线的文字"),
			rule.Max(5000).Message("划线的文字不能超过 5000 个字符"),
		).Label("划线文字"),
		rule.Field(&f.Note,
			rule.Max(5000).Message("笔记不能超过 5000 个字符"),
		).Label("笔记"),
		rule.Field(&f.Color,
			rule.Required.Message("请选择划线颜色"),
			rule.In(annotationColors...).Message("划线颜色无效"),
		).Label("划线颜色"),
	)
}

type UpdateForm struct {
	Note  string `json:"note"`
	Color string `json:"color"`
}

func (f *UpdateForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Note,
			rule.Max(5000).Message("笔记不能超过 5000 个字符"),
		).Label("笔记"),
		rule.Field(&f.Color,
			rule.Required.Message("请选择划线颜色"),
			rule.In(annotationColors...).Message("划线颜色无效"),
		).Label("划线颜色"),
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

	annotation := models.Annotation{
		UserID:       user.ID,
		CourseID:     course.ID,
		CFIRange:     form.CFIRange,
		SelectedText: form.SelectedText,
		Note:         form.Note,
		Color:        form.Color,
	}
	if err := model.Create(r, &annotation); err != nil {
		return web.Fail(err)
	}

	return web.JSON(annotation).WithStatus(http.StatusCreated)
}

func Update(r *web.Request) *web.Response {
	annotation, err := model.FromRoute[models.Annotation](r, "annotation")
	if err != nil {
		return web.Fail(err)
	}
	if annotation.UserID != models.CurrentUser(r).ID {
		return web.Abort(http.StatusNotFound)
	}
	form, err := r.Validate[UpdateForm]()
	if err != nil {
		return web.Fail(err)
	}

	annotation.Note = form.Note
	annotation.Color = form.Color
	if err := model.Save(r, &annotation); err != nil {
		return web.Fail(err)
	}

	return web.JSON(annotation)
}

func Destroy(r *web.Request) *web.Response {
	annotation, err := model.FromRoute[models.Annotation](r, "annotation")
	if err != nil {
		return web.Fail(err)
	}
	if annotation.UserID != models.CurrentUser(r).ID {
		return web.Abort(http.StatusNotFound)
	}
	if err := model.Delete(r, &annotation); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]bool{"ok": true})
}
