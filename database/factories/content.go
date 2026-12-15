package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Category = factory.New(func(fake *factory.Faker) models.Category {
	return models.Category{
		Kind: models.CategoryKindCourse,
		Name: fake.Unique().Word(),
	}
})

var File = factory.New(func(fake *factory.Faker) models.File {
	return models.File{
		Disk:         "local",
		Path:         "tests/" + fake.Unique().Alphanumeric(16),
		OriginalName: "sample.pdf",
		Mime:         "application/pdf",
		Size:         1024,
		Sha256:       "test",
	}
})

var HtmlPackage = factory.New(func(fake *factory.Faker) models.HtmlPackage {
	return models.HtmlPackage{
		StoragePrefix: "html/" + fake.Unique().Alphanumeric(16),
		EntryPath:     "index.html",
		FileCount:     1,
		TotalSize:     128,
		OriginalName:  "course.zip",
	}
})

var Course = factory.New(func(fake *factory.Faker) models.Course {
	return models.Course{
		Title:   fake.Sentence(),
		Summary: fake.Sentence(),
		Status:  models.CourseStatusDraft,
	}
}).For("creator", User)

var Lesson = factory.New(func(fake *factory.Faker) models.Lesson {
	return models.Lesson{
		Title: fake.Sentence(),
		Type:  models.LessonTypeVideo,
	}
}).For("course", Course)

var Standard = factory.New(func(fake *factory.Faker) models.Standard {
	return models.Standard{
		Title:   fake.Sentence(),
		Summary: fake.Sentence(),
	}
})

var StandardVersion = factory.New(func(fake *factory.Faker) models.StandardVersion {
	body := "<p>" + fake.Sentence() + "</p>"

	return models.StandardVersion{
		VersionNo:   "V1.0",
		ContentType: models.StandardContentRichText,
		BodyHTML:    &body,
		Status:      models.StandardVersionStatusDraft,
	}
}).For("standard", Standard).For("creator", User)
