package sessions

import (
	"errors"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type Login struct {
	Phone    string `json:"phone"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *Login) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Phone,
			rule.Required.Message("请输入手机号"),
			rule.Regex(`^1[3-9]\d{9}$`).Message("请输入正确的 11 位手机号"),
		).Label("手机号"),
		rule.Field(&f.Password,
			rule.Required.Message("请输入密码"),
		).Label("密码"),
	)
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Auth/Login")
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[Login]()
	if err != nil {
		return web.Fail(err)
	}
	form.Phone = strings.TrimSpace(form.Phone)

	limit := rate.PerMinute(5)
	key := "login:" + form.Phone + "|" + r.IP()

	if _, err := rate.Check(r, key, limit); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On("phone", "登录尝试过于频繁，请在 :seconds 秒后重试"))
		}

		return web.Fail(err)
	}

	user, err := auth.Validate[models.User](r, form.Phone, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		if hitErr := rate.Hit(r, key, limit); hitErr != nil {
			return web.Fail(hitErr)
		}

		return web.Invalid("phone", "手机号或密码不正确")
	}

	if err := auth.Login(r, user, form.Remember); err != nil {
		return web.Fail(err)
	}
	if err := rate.Clear(r, key); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntended("/")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}
	inertia.ClearHistory(r)

	return web.RedirectRoute("login")
}
