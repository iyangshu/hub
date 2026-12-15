package seeders

import (
	"context"
	"os"

	laravel "go.laravel.com"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	if err := seedAdmin(ctx); err != nil {
		return err
	}

	return seedCategories(ctx)
}

func seedAdmin(ctx context.Context) error {
	phone := os.Getenv("ADMIN_PHONE")
	password := os.Getenv("ADMIN_PASSWORD")
	if phone == "" || password == "" {
		return nil
	}

	exists, err := model.Query[models.User]().WhereEq("phone", phone).Exists(ctx)
	if err != nil || exists {
		return err
	}

	hashed, err := hash.Make(ctx, password)
	if err != nil {
		return err
	}
	name := os.Getenv("ADMIN_NAME")
	if name == "" {
		name = "管理员"
	}

	user := models.User{
		Name:     name,
		Phone:    phone,
		Password: hashed,
		Role:     models.RoleAdmin,
	}

	return model.Create(ctx, &user)
}

func seedCategories(ctx context.Context) error {
	defaults := []models.Category{
		{Kind: models.CategoryKindCourse, Name: "新手指南", Sort: 1},
		{Kind: models.CategoryKindCourse, Name: "拍摄剪辑", Sort: 2},
		{Kind: models.CategoryKindCourse, Name: "视频号运营", Sort: 3},
		{Kind: models.CategoryKindCourse, Name: "脚本策划", Sort: 4},
		{Kind: models.CategoryKindStandard, Name: "视频发布审核标准", Sort: 1},
		{Kind: models.CategoryKindStandard, Name: "运营规范", Sort: 2},
		{Kind: models.CategoryKindStandard, Name: "其他", Sort: 3},
	}

	for _, category := range defaults {
		exists, err := model.Query[models.Category]().
			WhereEq("kind", category.Kind).
			WhereEq("name", category.Name).
			Exists(ctx)
		if err != nil {
			return err
		}
		if exists {
			continue
		}
		if err := model.Create(ctx, &category); err != nil {
			return err
		}
	}

	return nil
}
