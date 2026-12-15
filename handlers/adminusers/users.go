package adminusers

import (
	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/models"
)

const phonePattern = `^1[3-9]\d{9}$`

type Filters struct {
	Q string `json:"q"`
}

type CreateUser struct {
	Name     string `json:"name"`
	Phone    string `json:"phone"`
	Role     string `json:"role"`
	Password string `json:"password"`
}

func (f *CreateUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name,
			rule.Required.Message("请输入姓名"),
			rule.Max(50).Message("姓名不能超过 50 个字符"),
		).Label("姓名"),
		rule.Field(&f.Phone,
			rule.Required.Message("请输入手机号"),
			rule.Regex(phonePattern).Message("请输入正确的 11 位手机号"),
			model.Unique[models.User]().Message("该手机号已存在账号"),
		).Label("手机号"),
		rule.Field(&f.Role,
			rule.Required.Message("请选择角色"),
			rule.In(models.RoleAdmin, models.RoleMember).Message("角色无效"),
		).Label("角色"),
		rule.Field(&f.Password,
			rule.Required.Message("请设置初始密码"),
			rule.Min(8).Message("初始密码至少 8 位"),
			hash.Password.Message("初始密码过长"),
		).Label("初始密码"),
	)
}

type UpdateUser struct {
	Name     string `json:"name"`
	Phone    string `json:"phone"`
	Role     string `json:"role"`
	Disabled bool   `json:"disabled"`
}

func (f *UpdateUser) Rules(r *web.Request) (validation.Rules, error) {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.Name,
			rule.Required.Message("请输入姓名"),
			rule.Max(50).Message("姓名不能超过 50 个字符"),
		).Label("姓名"),
		rule.Field(&f.Phone,
			rule.Required.Message("请输入手机号"),
			rule.Regex(phonePattern).Message("请输入正确的 11 位手机号"),
			model.Unique[models.User]().Ignore(user).Message("该手机号已存在账号"),
		).Label("手机号"),
		rule.Field(&f.Role,
			rule.Required.Message("请选择角色"),
			rule.In(models.RoleAdmin, models.RoleMember).Message("角色无效"),
		).Label("角色"),
	), nil
}

func Index(r *web.Request) *web.Response {
	filters := Filters{}
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.User]()
	if filters.Q != "" {
		pattern := "%" + filters.Q + "%"
		query = query.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
			return q.WhereLike("name", pattern, false).OrWhereLike("phone", pattern, false)
		})
	}
	users, err := query.OrderBy("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Users/Index", inertia.Props{
		"users":   users.WithQueryString(),
		"filters": filters,
	})
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Admin/Users/Form", inertia.Props{"user": nil})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CreateUser]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	user := models.User{
		Name:               form.Name,
		Phone:              form.Phone,
		Role:               form.Role,
		Password:           hashed,
		MustChangePassword: true,
	}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "账号已创建，首次登录需修改密码")

	return web.RedirectRoute("admin.users.index")
}

func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Users/Form", inertia.Props{"user": user})
}

func Update(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateUser]()
	if err != nil {
		return web.Fail(err)
	}
	current := models.CurrentUser(r)

	if user.ID == current.ID && (form.Disabled || form.Role != models.RoleAdmin) {
		field := "role"
		if form.Role == models.RoleAdmin {
			field = "disabled"
		}

		return web.Invalid(field, "不能停用或降级当前登录的管理员账号")
	}
	if user.IsAdmin() && user.DisabledAt == nil && (form.Disabled || form.Role != models.RoleAdmin) {
		others, err := model.Query[models.User]().
			WhereEq("role", models.RoleAdmin).
			WhereNull("disabled_at").
			WhereNe("id", user.ID).
			Count(r)
		if err != nil {
			return web.Fail(err)
		}
		if others == 0 {
			return web.Invalid("role", "至少需要保留一个可用的管理员账号")
		}
	}

	user.Name = form.Name
	user.Phone = form.Phone
	user.Role = form.Role
	if form.Disabled {
		if user.DisabledAt == nil {
			now := date.Now(r)
			user.DisabledAt = &now
		}
	} else {
		user.DisabledAt = nil
	}
	if err := model.Save(r, &user); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "账号信息已保存")

	return web.RedirectRoute("admin.users.edit", "user", &user)
}
