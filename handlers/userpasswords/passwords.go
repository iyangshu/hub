package userpasswords

import (
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/models"
)

type ResetPassword struct {
	Password string `json:"password"`
}

func (f *ResetPassword) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password,
			rule.Required.Message("请输入新密码"),
			rule.Min(8).Message("新密码至少 8 位"),
			hash.Password.Message("新密码过长"),
			rule.Confirmed.Message("两次输入的密码不一致"),
		).Label("新密码"),
	)
}

func Update(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[ResetPassword]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, &user, db.Values{
		"password":             hashed,
		"must_change_password": true,
	}); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "密码已重置，该账号下次登录时需修改密码")

	return web.RedirectRoute("admin.users.edit", "user", &user)
}
