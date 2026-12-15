package adminstandards

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/models"
)

type Filters struct {
	Q string `json:"q"`
}

type StandardForm struct {
	Title      string `json:"title"`
	Summary    string `json:"summary"`
	CategoryID int64  `json:"category_id"`
	IsPinned   bool   `json:"is_pinned"`
}

func (f *StandardForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title,
			rule.Required.Message("请输入标准名称"),
			rule.Max(200).Message("标准名称不能超过 200 个字符"),
		).Label("标准名称"),
		rule.Field(&f.Summary,
			rule.Max(2000).Message("标准简介不能超过 2000 个字符"),
		).Label("标准简介"),
		rule.Field(&f.CategoryID,
			rule.When(f.CategoryID != 0, model.Exists[models.Category]().Where("kind", models.CategoryKindStandard).Message("所选标准分类不存在")),
		),
	)
}

func Index(r *web.Request) *web.Response {
	filters := Filters{}
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Standard]().With("category", "current_version")
	if filters.Q != "" {
		query = query.WhereLike("title", "%"+filters.Q+"%", false)
	}
	standards, err := query.OrderByDesc("is_pinned").OrderByDesc("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Standards/Index", inertia.Props{
		"standards": standards.WithQueryString(),
		"filters":   filters,
	})
}

func Create(r *web.Request) *web.Response {
	categories, err := standardCategories(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Standards/Form", inertia.Props{
		"standard":   nil,
		"categories": categories,
		"versions":   []models.StandardVersion{},
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StandardForm]()
	if err != nil {
		return web.Fail(err)
	}

	standard := models.Standard{
		Title:      form.Title,
		Summary:    form.Summary,
		CategoryID: optionalID(form.CategoryID),
		IsPinned:   form.IsPinned,
	}
	if err := model.Create(r, &standard); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "标准已创建，请添加首个版本并发布")

	return web.RedirectRoute("admin.standards.edit", "standard", &standard)
}

func Edit(r *web.Request) *web.Response {
	standard, err := model.Query[models.Standard]().With("category", "current_version").FromRoute(r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	categories, err := standardCategories(r)
	if err != nil {
		return web.Fail(err)
	}
	versions, err := model.Query[models.StandardVersion]().
		WhereEq("standard_id", standard.ID).
		With("file").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Standards/Form", inertia.Props{
		"standard":   standard,
		"categories": categories,
		"versions":   versions,
	})
}

func Update(r *web.Request) *web.Response {
	standard, err := model.FromRoute[models.Standard](r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[StandardForm]()
	if err != nil {
		return web.Fail(err)
	}

	standard.Title = form.Title
	standard.Summary = form.Summary
	standard.CategoryID = optionalID(form.CategoryID)
	standard.IsPinned = form.IsPinned
	if err := model.Save(r, &standard); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "标准信息已保存")

	return web.RedirectRoute("admin.standards.edit", "standard", &standard)
}

func Destroy(r *web.Request) *web.Response {
	standard, err := model.FromRoute[models.Standard](r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &standard); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "标准已删除")

	return web.RedirectRoute("admin.standards.index")
}

func standardCategories(r *web.Request) ([]models.Category, error) {
	return model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindStandard).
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
