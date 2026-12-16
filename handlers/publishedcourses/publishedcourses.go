package publishedcourses

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/flash"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if !course.HasEpub() {
		flash.Error(r, "请先上传 EPUB 文件再发布课程")

		return web.RedirectRoute("admin.courses.edit", "course", &course)
	}
	if err := actions.PublishCourse(r, &course); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "课程已发布")

	return web.RedirectRoute("admin.courses.edit", "course", &course)
}
