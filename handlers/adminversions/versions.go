package adminversions

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/flash"
	"app/models"
	"app/sanitize"
)

type VersionForm struct {
	VersionNo   string      `json:"version_no"`
	ContentType string      `json:"content_type"`
	BodyHTML    string      `json:"body_html"`
	ChangeNote  string      `json:"change_note"`
	File        *web.Upload `json:"file"`
}

func (f *VersionForm) Rules(r *web.Request) (validation.Rules, error) {
	standard, err := model.FromRoute[models.Standard](r, "standard")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.VersionNo,
			rule.Required.Message("请输入版本号"),
			rule.Max(50).Message("版本号不能超过 50 个字符"),
			model.Unique[models.StandardVersion]().
				Where("standard_id", standard.ID).
				Message("该标准下已存在相同版本号"),
		).Label("版本号"),
		rule.Field(&f.ContentType,
			rule.Required.Message("请选择正文形式"),
			rule.In(models.StandardContentRichText, models.StandardContentPDF).Message("正文形式无效"),
		).Label("正文形式"),
		rule.Field(&f.ChangeNote,
			rule.Max(1000).Message("变更说明不能超过 1000 个字符"),
		).Label("变更说明"),
		rule.Field(&f.BodyHTML,
			rule.When(f.ContentType == models.StandardContentRichText,
				rule.Required.Message("请输入标准正文"),
			),
		).Label("标准正文"),
		rule.Field(&f.File,
			rule.When(f.ContentType == models.StandardContentPDF,
				rule.Required.Message("请上传 PDF 文件"),
				rule.Mimes("pdf").Message("只能上传 PDF 文件"),
				rule.Max(204800).Message("PDF 文件不能超过 200 MB"),
			),
		).Label("PDF 文件"),
	), nil
}

func Store(r *web.Request) *web.Response {
	standard, err := model.FromRoute[models.Standard](r, "standard")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[VersionForm]()
	if err != nil {
		return web.Fail(err)
	}

	version := models.StandardVersion{
		StandardID:  standard.ID,
		VersionNo:   form.VersionNo,
		ContentType: form.ContentType,
		ChangeNote:  form.ChangeNote,
		Status:      models.StandardVersionStatusDraft,
		CreatedBy:   models.CurrentUser(r).ID,
	}
	if form.ContentType == models.StandardContentPDF {
		file, err := actions.StoreUpload(r, form.File, "standards/pdfs")
		if err != nil {
			return web.Fail(err)
		}
		version.FileID = &file.ID
	} else {
		body := sanitize.HTML(form.BodyHTML)
		version.BodyHTML = &body
	}
	if err := model.Create(r, &version); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "草稿版本已创建，可继续编辑或直接发布")

	return web.RedirectRoute("admin.standards.edit", "standard", &standard)
}

func Edit(r *web.Request) *web.Response {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return web.Fail(err)
	}
	standard, err := model.Find[models.Standard](r, version.StandardID)
	if err != nil {
		return web.Fail(err)
	}
	if !version.IsDraft() {
		flash.Error(r, "已发布或已归档的版本不能编辑，请新建版本")

		return web.RedirectRoute("admin.standards.edit", "standard", standard)
	}
	if version.FileID != nil {
		if file, err := model.Find[models.File](r, *version.FileID); err == nil {
			version.File = &file
		}
	}

	return inertia.Render("Admin/Standards/VersionForm", inertia.Props{
		"standard": standard,
		"version":  version,
	})
}

type UpdateVersionForm struct {
	VersionNo  string      `json:"version_no"`
	BodyHTML   string      `json:"body_html"`
	ChangeNote string      `json:"change_note"`
	File       *web.Upload `json:"file"`
}

func (f *UpdateVersionForm) Rules(r *web.Request) (validation.Rules, error) {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.VersionNo,
			rule.Required.Message("请输入版本号"),
			rule.Max(50).Message("版本号不能超过 50 个字符"),
			model.Unique[models.StandardVersion]().
				Where("standard_id", version.StandardID).
				Ignore(version).
				Message("该标准下已存在相同版本号"),
		).Label("版本号"),
		rule.Field(&f.ChangeNote,
			rule.Max(1000).Message("变更说明不能超过 1000 个字符"),
		).Label("变更说明"),
		rule.Field(&f.BodyHTML,
			rule.When(version.ContentType == models.StandardContentRichText,
				rule.Required.Message("请输入标准正文"),
			),
		).Label("标准正文"),
		rule.Field(&f.File,
			rule.When(version.ContentType == models.StandardContentPDF,
				rule.Mimes("pdf").Message("只能上传 PDF 文件"),
				rule.Max(204800).Message("PDF 文件不能超过 200 MB"),
			),
		).Label("PDF 文件"),
	), nil
}

func Update(r *web.Request) *web.Response {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return web.Fail(err)
	}
	standard, err := model.Find[models.Standard](r, version.StandardID)
	if err != nil {
		return web.Fail(err)
	}
	if !version.IsDraft() {
		flash.Error(r, "已发布或已归档的版本不能编辑，请新建版本")

		return web.RedirectRoute("admin.standards.edit", "standard", standard)
	}

	form, err := r.Validate[UpdateVersionForm]()
	if err != nil {
		return web.Fail(err)
	}

	version.VersionNo = form.VersionNo
	version.ChangeNote = form.ChangeNote
	if version.ContentType == models.StandardContentPDF {
		if form.File != nil {
			file, err := actions.StoreUpload(r, form.File, "standards/pdfs")
			if err != nil {
				return web.Fail(err)
			}
			version.FileID = &file.ID
		}
	} else {
		body := sanitize.HTML(form.BodyHTML)
		version.BodyHTML = &body
	}
	if err := model.Save(r, &version); err != nil {
		return web.Fail(err)
	}

	flash.Success(r, "草稿版本已保存")

	return web.RedirectRoute("admin.standardversions.edit", "version", &version)
}

func Destroy(r *web.Request) *web.Response {
	version, err := model.FromRoute[models.StandardVersion](r, "version")
	if err != nil {
		return web.Fail(err)
	}
	standard, err := model.Find[models.Standard](r, version.StandardID)
	if err != nil {
		return web.Fail(err)
	}
	if !version.IsDraft() {
		flash.Error(r, "只能删除草稿版本")

		return web.RedirectRoute("admin.standards.edit", "standard", standard)
	}
	if err := model.Delete(r, &version); err != nil {
		return web.Fail(fmt.Errorf("delete draft version: %w", err))
	}

	flash.Success(r, "草稿版本已删除")

	return web.RedirectRoute("admin.standards.edit", "standard", standard)
}
