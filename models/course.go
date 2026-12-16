package models

import "time"

const (
	CourseStatusDraft     = "draft"
	CourseStatusPublished = "published"
	CourseStatusArchived  = "archived"
)

type Course struct {
	ID          int64      `json:"id"`
	Title       string     `json:"title"`
	Author      string     `json:"author" db:",default"`
	Summary     string     `json:"summary"`
	CoverFileID *int64     `json:"cover_file_id,omitempty"`
	EpubFileID  *int64     `json:"epub_file_id,omitempty"`
	CategoryID  *int64     `json:"category_id,omitempty"`
	Status      string     `json:"status" db:",default"`
	IsPinned    bool       `json:"is_pinned" db:",default"`
	PublishedAt *time.Time `json:"published_at,omitempty"`
	CreatedBy   int64      `json:"created_by"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Category *Category `json:"category,omitzero" model:"belongs_to"`
	Cover    *File     `json:"cover,omitzero" model:"belongs_to,foreign_key=cover_file_id"`
	Epub     *File     `json:"epub,omitzero" model:"belongs_to,foreign_key=epub_file_id"`
	Creator  *User     `json:"-" model:"belongs_to,foreign_key=created_by"`
}

func (c Course) IsPublished() bool {
	return c.Status == CourseStatusPublished
}

func (c Course) HasEpub() bool {
	return c.EpubFileID != nil
}

func (c Course) IsVisibleTo(user *User) bool {
	return c.IsPublished() || user != nil && user.IsAdmin()
}
