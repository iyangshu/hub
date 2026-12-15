package account

import (
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/models"
)

type UpdatePassword struct {
	CurrentPassword string `json:"current_password"`
	Password        string `json:"password"`
}

func (f *UpdatePassword) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword,
			rule.Required.Message("请输入当前密码"),
			rule.Message(auth.CurrentPassword, "当前密码不正确"),
		).Label("当前密码"),
		rule.Field(&f.Password,
			rule.Required.Message("请输入新密码"),
			rule.Min(8).Message("新密码至少 8 位"),
			hash.Password.Message("新密码过长"),
			rule.Confirmed.Message("两次输入的新密码不一致"),
		).Label("新密码"),
	)
}

func EditPassword(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	return inertia.Render("Account/Password", inertia.Props{
		"mustChangePassword": user.MustChangePassword,
	})
}

func UpdatePasswordHandler(r *web.Request) *web.Response {
	form, err := r.Validate[UpdatePassword]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}
	if user.MustChangePassword {
		if err := model.Update(r, user, db.Values{"must_change_password": false}); err != nil {
			return web.Fail(err)
		}
	}

	flash.Success(r, "密码已更新")

	return web.Redirect("/")
}
