package publishedversions

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/flash"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return web.Fail(err)
	}
	standardID := version.StandardID
	if !version.IsDraft() {
		flash.Error(r, "只有草稿版本可以发布")

		return web.RedirectRoute("admin.standards.edit", "standard", standardID)
	}
	if err := actions.PublishStandardVersion(r, &version); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "版本已发布为现行版本，旧版本已自动归档")

	return web.RedirectRoute("admin.standards.edit", "standard", standardID)
}
