package routes

import (
	"net/http"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/accounts"
	"app/admin"
	"app/handlers/account"
	"app/handlers/admincategories"
	"app/handlers/admincourses"
	"app/handlers/adminlessons"
	"app/handlers/adminstandards"
	"app/handlers/adminusers"
	"app/handlers/adminversions"
	"app/handlers/archivedcourses"
	"app/handlers/courses"
	"app/handlers/dashboard"
	"app/handlers/htmlassets"
	"app/handlers/media"
	"app/handlers/publishedcourses"
	"app/handlers/publishedversions"
	"app/handlers/sessions"
	"app/handlers/singlecoursecontents"
	"app/handlers/singlecourses"
	"app/handlers/standards"
	"app/handlers/userpasswords"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/html-assets/{package}/{token}/{path...}", htmlassets.Show)

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store).Middleware(middleware.ThrottlePerMinute(30).WithBucket("login"))
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")

		route.Get("/account/password", account.EditPassword).Name("account.password.edit")
		route.Put("/account/password", account.UpdatePasswordHandler).Name("account.password.update")

		route.Middleware(accounts.RequirePasswordChanged{}).Group(func(route *routing.Router) {
			route.Get("/", dashboard.Show).Name("dashboard")

			route.Get("/courses", courses.Index).Name("courses.index")
			route.Get("/courses/{course}", courses.Show).Name("courses.show")
			route.Get("/courses/{course}/lessons/{lesson}", courses.Learn).Name("courses.lessons.show")

			route.Get("/standards", standards.Index).Name("standards.index")
			route.Get("/standards/{standard}", standards.Show).Name("standards.show")
			route.Get("/standards/{standard}/versions/{version}", standards.ShowVersion).Name("standards.versions.show")

			route.Get("/media/lessons/{lesson}", media.Lesson).Name("media.lessons.show")
			route.Get("/media/standard-versions/{version}", media.StandardVersion).Name("media.standardversions.show")
			route.Get("/media/courses/{course}/cover", media.CourseCover).Name("media.courses.cover")

			route.Prefix("/admin").Name("admin.").Middleware(admin.Require{}).Group(func(route *routing.Router) {
				route.Redirect("/", "/admin/courses")

				route.Get("/courses", admincourses.Index).Name("courses.index")
				route.Get("/courses/create", admincourses.Create).Name("courses.create")
				route.Post("/courses", admincourses.Store).Name("courses.store")
				route.Get("/courses/single/create", singlecourses.Create).Name("courses.single.create")
				route.Post("/courses/single", singlecourses.Store).Name("courses.single.store").
					Limits(web.Limits{Uploads: 256 << 20}).Timeout(5 * time.Minute)
				route.Get("/courses/{course}/edit", admincourses.Edit).Name("courses.edit")
				route.Put("/courses/{course}", admincourses.Update).Name("courses.update")
				route.Delete("/courses/{course}", admincourses.Destroy).Name("courses.destroy")
				route.Post("/courses/{course}/publish", publishedcourses.Store).Name("courses.publish")
				route.Post("/courses/{course}/archive", archivedcourses.Store).Name("courses.archive")
				route.Put("/courses/{course}/content", singlecoursecontents.Update).Name("courses.content.update").
					Limits(web.Limits{Uploads: 256 << 20}).Timeout(5 * time.Minute)

				route.Get("/courses/{course}/lessons", adminlessons.Index).Name("courses.lessons")
				route.Get("/courses/{course}/lessons/create", adminlessons.Create).Name("lessons.create")
				route.Post("/courses/{course}/lessons", adminlessons.Store).Name("lessons.store").
					Limits(web.Limits{Uploads: 1 << 30}).Timeout(10 * time.Minute)
				route.Get("/lessons/{lesson}/edit", adminlessons.Edit).Name("lessons.edit")
				route.Put("/lessons/{lesson}", adminlessons.Update).Name("lessons.update").
					Limits(web.Limits{Uploads: 1 << 30}).Timeout(10 * time.Minute)
				route.Delete("/lessons/{lesson}", adminlessons.Destroy).Name("lessons.destroy")

				route.Get("/standards", adminstandards.Index).Name("standards.index")
				route.Get("/standards/create", adminstandards.Create).Name("standards.create")
				route.Post("/standards", adminstandards.Store).Name("standards.store")
				route.Get("/standards/{standard}/edit", adminstandards.Edit).Name("standards.edit")
				route.Put("/standards/{standard}", adminstandards.Update).Name("standards.update")
				route.Delete("/standards/{standard}", adminstandards.Destroy).Name("standards.destroy")

				route.Post("/standards/{standard}/versions", adminversions.Store).Name("standardversions.store").
					Limits(web.Limits{Uploads: 256 << 20})
				route.Get("/standard-versions/{version}/edit", adminversions.Edit).Name("standardversions.edit")
				route.Put("/standard-versions/{version}", adminversions.Update).Name("standardversions.update").
					Limits(web.Limits{Uploads: 256 << 20})
				route.Delete("/standard-versions/{version}", adminversions.Destroy).Name("standardversions.destroy")
				route.Post("/standard-versions/{version}/publish", publishedversions.Store).Name("standardversions.publish")

				route.Get("/categories", admincategories.Index).Name("categories.index")
				route.Post("/categories", admincategories.Store).Name("categories.store")
				route.Put("/categories/{category}", admincategories.Update).Name("categories.update")
				route.Delete("/categories/{category}", admincategories.Destroy).Name("categories.destroy")

				route.Get("/users", adminusers.Index).Name("users.index")
				route.Get("/users/create", adminusers.Create).Name("users.create")
				route.Post("/users", adminusers.Store).Name("users.store")
				route.Get("/users/{user}/edit", adminusers.Edit).Name("users.edit")
				route.Put("/users/{user}", adminusers.Update).Name("users.update")
				route.Put("/users/{user}/password", userpasswords.Update).Name("users.password.update")
			})
		})
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
