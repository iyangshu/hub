package media

import (
	"fmt"
	"net/http"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

const mediaURLTTL = 10 * time.Minute

func Lesson(r *web.Request) *web.Response {
	lesson, err := model.FromRoute[models.Lesson](r, "lesson")
	if err != nil {
		return web.Fail(err)
	}
	course, err := model.Find[models.Course](r, lesson.CourseID)
	if err != nil {
		return web.Fail(err)
	}
	if !course.IsVisibleTo(models.CurrentUser(r)) {
		return web.Abort(http.StatusNotFound)
	}
	if lesson.Type == models.LessonTypeHTML || lesson.FileID == nil {
		return web.Abort(http.StatusNotFound)
	}

	return redirectToFile(r, *lesson.FileID)
}

func StandardVersion(r *web.Request) *web.Response {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	isAdmin := user != nil && user.IsAdmin()
	if version.ContentType != models.StandardContentPDF || version.FileID == nil {
		return web.Abort(http.StatusNotFound)
	}
	if version.IsDraft() && !isAdmin {
		return web.Abort(http.StatusNotFound)
	}

	return redirectToFile(r, *version.FileID)
}

func CourseCover(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if !course.IsVisibleTo(models.CurrentUser(r)) {
		return web.Abort(http.StatusNotFound)
	}
	if course.CoverFileID == nil {
		return web.Abort(http.StatusNotFound)
	}

	return redirectToFile(r, *course.CoverFileID)
}

func redirectToFile(r *web.Request, fileID int64) *web.Response {
	file, err := model.Find[models.File](r, fileID)
	if err != nil {
		return web.Fail(err)
	}
	if _, ok := config.From(r).Filesystems.Disks[file.Disk]; !ok {
		return web.Fail(fmt.Errorf("storage disk %q is not configured", file.Disk))
	}

	link, err := storage.Use(file.Disk).TemporaryURL(r, file.Path, mediaURLTTL)
	if err != nil {
		return web.Fail(err)
	}

	return web.Redirect(link)
}
