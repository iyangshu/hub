package admincategories

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/flash"
	"app/models"
)

type StoreCategory struct {
	Kind string `json:"kind"`
	Name string `json:"name"`
	Sort int64  `json:"sort"`
}

func (f *StoreCategory) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Kind,
			rule.Required.Message("请选择分类用途"),
			rule.In(models.CategoryKindCourse, models.CategoryKindStandard).Message("分类用途无效"),
		).Label("分类用途"),
		rule.Field(&f.Name,
			rule.Required.Message("请输入分类名称"),
			rule.Max(50).Message("分类名称不能超过 50 个字符"),
			model.Unique[models.Category]().Where("kind", f.Kind).Message("同类下已存在同名分类"),
		).Label("分类名称"),
		rule.Field(&f.Sort, rule.Min(0).Message("排序不能为负数")).Label("排序"),
	)
}

type UpdateCategory struct {
	Name string `json:"name"`
	Sort int64  `json:"sort"`
}

func (f *UpdateCategory) Rules(r *web.Request) (validation.Rules, error) {
	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.Name,
			rule.Required.Message("请输入分类名称"),
			rule.Max(50).Message("分类名称不能超过 50 个字符"),
			model.Unique[models.Category]().
				Where("kind", category.Kind).
				Ignore(category).
				Message("同类下已存在同名分类"),
		).Label("分类名称"),
		rule.Field(&f.Sort, rule.Min(0).Message("排序不能为负数")).Label("排序"),
	), nil
}

func Index(r *web.Request) *web.Response {
	categories, err := model.Query[models.Category]().
		OrderBy("kind").
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Categories/Index", inertia.Props{"categories": categories})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreCategory]()
	if err != nil {
		return web.Fail(err)
	}

	category := models.Category{Kind: form.Kind, Name: form.Name, Sort: form.Sort}
	if err := model.Create(r, &category); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "分类已添加")

	return web.RedirectRoute("admin.categories.index")
}

func Update(r *web.Request) *web.Response {
	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateCategory]()
	if err != nil {
		return web.Fail(err)
	}

	category.Name = form.Name
	category.Sort = form.Sort
	if err := model.Save(r, &category); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "分类已保存")

	return web.RedirectRoute("admin.categories.index")
}

func Destroy(r *web.Request) *web.Response {
	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}

	courses, err := model.Query[models.Course]().WhereEq("category_id", category.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	standards, err := model.Query[models.Standard]().WhereEq("category_id", category.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if courses || standards {
		flash.Error(r, "该分类下仍有课程或标准，请先调整后再删除")

		return web.RedirectRoute("admin.categories.index")
	}

	if err := model.Delete(r, &category); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "分类已删除")

	return web.RedirectRoute("admin.categories.index")
}
