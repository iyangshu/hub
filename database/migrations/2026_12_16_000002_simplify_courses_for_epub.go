package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func simplifyCoursesForEpub(ctx context.Context) error {
	if err := schema.Alter(ctx, "courses", func(table *schema.Blueprint) {
		table.String("author").Default("")
		table.ForeignID("epub_file_id").Nullable().References("files").NullOnDelete()
		table.DropColumn("mode")
	}); err != nil {
		return err
	}
	if err := schema.DropIfExists(ctx, "course_lessons"); err != nil {
		return err
	}
	if err := schema.DropIfExists(ctx, "html_packages"); err != nil {
		return err
	}

	if err := schema.Create(ctx, "reading_progress", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("course_id").Constrained().CascadeOnDelete()
		table.Text("cfi")
		table.Double("percentage").Default(0)
		table.String("chapter_title").Default("")
		table.Timestamps()

		table.Unique("user_id", "course_id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "bookmarks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("course_id").Constrained().CascadeOnDelete()
		table.Text("cfi")
		table.Double("percentage").Default(0)
		table.String("chapter_title").Default("")
		table.Timestamps()

		table.Index("user_id", "course_id")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "annotations", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("course_id").Constrained().CascadeOnDelete()
		table.Text("cfi_range")
		table.Text("selected_text")
		table.Text("note").Default("")
		table.String("color").Default("yellow")
		table.Timestamps()

		table.Index("user_id", "course_id")
	})
}
