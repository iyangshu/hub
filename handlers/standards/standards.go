package standards

import (
	"net/http"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type Filters struct {
	Q        string `json:"q"`
	Category int64  `json:"category"`
}

func Index(r *web.Request) *web.Response {
	filters := Filters{}
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Standard]().
		WhereNotNull("current_version_id").
		With("current_version", "category")
	if filters.Category > 0 {
		query = query.WhereEq("category_id", filters.Category)
	}
	if filters.Q != "" {
		pattern := "%" + filters.Q + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Standard]) *model.Builder[models.Standard] {
			return q.WhereLike("title", pattern, false).OrWhereLike("summary", pattern, false)
		})
	}

	standards, err := query.
		OrderByDesc("is_pinned").
		Latest("updated_at").
		OrderByDesc("id").
		Paginate(r, r.Page(12))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().
		WhereEq("kind", models.CategoryKindStandard).
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Standards/Index", inertia.Props{
		"standards":  standards.WithQueryString(),
		"categories": categories,
		"filters":    filters,
	})
}

func Show(r *web.Request) *web.Response {
	standard, err := model.Query[models.Standard]().With("current_version", "category").FromRoute(r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	isAdmin := user != nil && user.IsAdmin()
	if standard.CurrentVersionID == nil || (!standard.HasEffectiveVersion() && !isAdmin) {
		return web.Abort(http.StatusNotFound)
	}

	versionsQuery := model.Query[models.StandardVersion]().WhereEq("standard_id", standard.ID)
	if !isAdmin {
		versionsQuery = versionsQuery.WhereIn("status", []string{
			models.StandardVersionStatusEffective,
			models.StandardVersionStatusArchived,
		})
	}
	versions, err := versionsQuery.
		OrderByDesc("effective_at").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Standards/Show", inertia.Props{
		"standard":  standard,
		"versions":  versions,
		"canManage": isAdmin,
	})
}

func ShowVersion(r *web.Request) *web.Response {
	standard, err := model.Query[models.Standard]().With("current_version", "category").FromRoute(r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	isAdmin := user != nil && user.IsAdmin()
	if !isAdmin && !standard.HasEffectiveVersion() {
		return web.Abort(http.StatusNotFound)
	}

	version, err := model.Related[models.StandardVersion](&standard, "versions").
		With("file").
		FromRoute(r, "version")
	if err != nil {
		return web.Fail(err)
	}
	if version.IsDraft() && !isAdmin {
		return web.Abort(http.StatusNotFound)
	}

	return inertia.Render("Standards/Version", inertia.Props{
		"standard":  standard,
		"version":   version,
		"canManage": isAdmin,
	})
}
