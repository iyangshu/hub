package adminlessons

import (
	"net/http"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/flash"
	"app/htmlpackages"
	"app/models"
	"app/services"
)

type LessonForm struct {
	Title           string      `json:"title"`
	Type            string      `json:"type"`
	Sort            int64       `json:"sort"`
	DurationSeconds int64       `json:"duration_seconds"`
	Video           *web.Upload `json:"video"`
	PDF             *web.Upload `json:"pdf"`
	Package         *web.Upload `json:"package"`
}

func (f *LessonForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title,
			rule.Required.Message("请输入课时标题"),
			rule.Max(200).Message("课时标题不能超过 200 个字符"),
		).Label("课时标题"),
		rule.Field(&f.Type,
			rule.Required.Message("请选择课时类型"),
			rule.In("video", "pdf", "html").Message("课时类型无效"),
		).Label("课时类型"),
		rule.Field(&f.Sort, rule.Min(0).Message("排序不能为负数")).Label("排序"),
		rule.Field(&f.DurationSeconds, rule.Min(0).Message("时长不能为负数")).Label("视频时长"),
		rule.Field(&f.Video,
			rule.When(f.Type == models.LessonTypeVideo,
				rule.Mimes("mp4", "webm", "quicktime").Message("视频仅支持 MP4、WebM、MOV 格式"),
				rule.Max(1048576).Message("视频文件不能超过 1 GB"),
			),
		).Label("视频"),
		rule.Field(&f.PDF,
			rule.When(f.Type == models.LessonTypePDF,
				rule.Mimes("pdf").Message("PDF 课时只能上传 PDF 文件"),
				rule.Max(204800).Message("PDF 文件不能超过 200 MB"),
			),
		).Label("PDF 文件"),
		rule.Field(&f.Package,
			rule.When(f.Type == models.LessonTypeHTML,
				rule.Mimes("zip").Message("HTML 课件必须是 zip 压缩包"),
				rule.Max(204800).Message("zip 文件不能超过 200 MB"),
			),
		).Label("HTML 课件"),
	)
}

func Index(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if response := singleCourseRedirect(r, &course); response != nil {
		return response
	}
	lessons, err := model.Query[models.Lesson]().
		WhereEq("course_id", course.ID).
		With("file", "html_package").
		OrderBy("sort").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Lessons/Index", inertia.Props{
		"course":  course,
		"lessons": lessons,
	})
}

func Create(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if response := singleCourseRedirect(r, &course); response != nil {
		return response
	}

	return inertia.Render("Admin/Lessons/Form", inertia.Props{
		"course":     course,
		"lesson":     nil,
		"previewUrl": "",
	})
}

func Store(r *web.Request) *web.Response {
	course, err := model.FromRoute[models.Course](r, "course")
	if err != nil {
		return web.Fail(err)
	}
	if response := singleCourseRedirect(r, &course); response != nil {
		return response
	}
	form, err := r.Validate[LessonForm]()
	if err != nil {
		return web.Fail(err)
	}

	lesson := models.Lesson{
		CourseID: course.ID,
		Title:    form.Title,
		Type:     form.Type,
		Sort:     form.Sort,
	}
	if form.Type == models.LessonTypeVideo && form.DurationSeconds > 0 {
		duration := form.DurationSeconds
		lesson.DurationSeconds = &duration
	}

	switch form.Type {
	case models.LessonTypeVideo:
		if form.Video == nil {
			return web.Invalid("video", "请上传视频文件")
		}
		file, err := actions.StoreUpload(r, form.Video, "courses/videos")
		if err != nil {
			return web.Fail(err)
		}
		lesson.FileID = &file.ID
	case models.LessonTypePDF:
		if form.PDF == nil {
			return web.Invalid("pdf", "请上传 PDF 文件")
		}
		file, err := actions.StoreUpload(r, form.PDF, "courses/pdfs")
		if err != nil {
			return web.Fail(err)
		}
		lesson.FileID = &file.ID
	case models.LessonTypeHTML:
		if form.Package == nil {
			return web.Invalid("package", "请上传 HTML 课件 zip 文件")
		}
		pkg, err := htmlpackages.Import(r, form.Package, models.CurrentUser(r).ID)
		if err != nil {
			return packageError(err)
		}
		lesson.HtmlPackageID = &pkg.ID
	}

	if err := model.Create(r, &lesson); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "课时已添加")

	return web.RedirectRoute("admin.courses.lessons", "course", &course)
}

func Edit(r *web.Request) *web.Response {
	lesson, err := model.Query[models.Lesson]().With("course", "file", "html_package").FromRoute(r, "lesson")
	if err != nil {
		return web.Fail(err)
	}
	if lesson.Course == nil {
		return web.Abort(http.StatusNotFound)
	}
	if response := singleCourseRedirect(r, lesson.Course); response != nil {
		return response
	}

	previewURL := ""
	if lesson.Type == models.LessonTypeHTML && lesson.HtmlPackage != nil {
		previewURL = htmlpackages.EntryURL(
			services.From(r).AssetsURL,
			config.From(r).App.Key,
			lesson.HtmlPackage,
			date.Now(r),
			htmlpackages.DefaultTTL,
		)
	}

	return inertia.Render("Admin/Lessons/Form", inertia.Props{
		"course":     lesson.Course,
		"lesson":     lesson,
		"previewUrl": previewURL,
	})
}

func Update(r *web.Request) *web.Response {
	lesson, err := model.FromRoute[models.Lesson](r, "lesson")
	if err != nil {
		return web.Fail(err)
	}
	course, err := model.Find[models.Course](r, lesson.CourseID)
	if err != nil {
		return web.Fail(err)
	}
	if response := singleCourseRedirect(r, &course); response != nil {
		return response
	}
	form, err := r.Validate[LessonForm]()
	if err != nil {
		return web.Fail(err)
	}

	oldPackageID := lesson.HtmlPackageID
	oldType := lesson.Type

	var fileID *int64
	var packageID *int64
	switch form.Type {
	case models.LessonTypeVideo:
		if form.Video != nil {
			file, err := actions.StoreUpload(r, form.Video, "courses/videos")
			if err != nil {
				return web.Fail(err)
			}
			fileID = &file.ID
		} else if oldType == models.LessonTypeVideo && lesson.FileID != nil {
			fileID = lesson.FileID
		} else {
			return web.Invalid("video", "请上传视频文件")
		}
	case models.LessonTypePDF:
		if form.PDF != nil {
			file, err := actions.StoreUpload(r, form.PDF, "courses/pdfs")
			if err != nil {
				return web.Fail(err)
			}
			fileID = &file.ID
		} else if oldType == models.LessonTypePDF && lesson.FileID != nil {
			fileID = lesson.FileID
		} else {
			return web.Invalid("pdf", "请上传 PDF 文件")
		}
	case models.LessonTypeHTML:
		if form.Package != nil {
			pkg, err := htmlpackages.Import(r, form.Package, models.CurrentUser(r).ID)
			if err != nil {
				return packageError(err)
			}
			packageID = &pkg.ID
		} else if oldType == models.LessonTypeHTML && lesson.HtmlPackageID != nil {
			packageID = lesson.HtmlPackageID
		} else {
			return web.Invalid("package", "请上传 HTML 课件 zip 文件")
		}
	}

	lesson.Title = form.Title
	lesson.Type = form.Type
	lesson.Sort = form.Sort
	lesson.FileID = fileID
	lesson.HtmlPackageID = packageID
	lesson.DurationSeconds = nil
	if form.Type == models.LessonTypeVideo && form.DurationSeconds > 0 {
		duration := form.DurationSeconds
		lesson.DurationSeconds = &duration
	}
	if err := model.Save(r, &lesson); err != nil {
		return web.Fail(err)
	}

	if oldPackageID != nil && (packageID == nil || *packageID != *oldPackageID) {
		if oldPackage, err := model.Find[models.HtmlPackage](r, *oldPackageID); err == nil {
			_ = htmlpackages.Remove(r, &oldPackage)
		}
	}

	flash.Success(r, "课时已保存")

	return web.RedirectRoute("admin.lessons.edit", "lesson", &lesson)
}

func Destroy(r *web.Request) *web.Response {
	lesson, err := model.FromRoute[models.Lesson](r, "lesson")
	if err != nil {
		return web.Fail(err)
	}
	course, err := model.Find[models.Course](r, lesson.CourseID)
	if err != nil {
		return web.Fail(err)
	}
	if response := singleCourseRedirect(r, &course); response != nil {
		return response
	}
	courseID := lesson.CourseID
	if lesson.HtmlPackageID != nil {
		if pkg, err := model.Find[models.HtmlPackage](r, *lesson.HtmlPackageID); err == nil {
			_ = htmlpackages.Remove(r, &pkg)
		}
	}
	if err := model.Delete(r, &lesson); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "课时已删除")

	return web.RedirectRoute("admin.courses.lessons", "course", courseID)
}

func singleCourseRedirect(r *web.Request, course *models.Course) *web.Response {
	if !course.IsSingle() {
		return nil
	}

	flash.Error(r, "整课课程不使用课时管理，请在课程编辑页替换整课内容")

	return web.RedirectRoute("admin.courses.edit", "course", course)
}

func packageError(err error) *web.Response {
	if htmlpackages.IsInvalid(err) {
		return web.Invalid("package", err.Error())
	}

	return web.Fail(err)
}
