package models

import "time"

type ReadingProgress struct {
	ID           int64     `json:"id"`
	UserID       int64     `json:"user_id"`
	CourseID     int64     `json:"course_id"`
	CFI          string    `json:"cfi"`
	Percentage   float64   `json:"percentage" db:",default"`
	ChapterTitle string    `json:"chapter_title" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Course *Course `json:"course,omitzero" model:"belongs_to"`
}

func (ReadingProgress) TableName() string {
	return "reading_progress"
}

type Bookmark struct {
	ID           int64     `json:"id"`
	UserID       int64     `json:"user_id"`
	CourseID     int64     `json:"course_id"`
	CFI          string    `json:"cfi"`
	Percentage   float64   `json:"percentage" db:",default"`
	ChapterTitle string    `json:"chapter_title" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Annotation struct {
	ID           int64     `json:"id"`
	UserID       int64     `json:"user_id"`
	CourseID     int64     `json:"course_id"`
	CFIRange     string    `json:"cfi_range"`
	SelectedText string    `json:"selected_text"`
	Note         string    `json:"note" db:",default"`
	Color        string    `json:"color" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}
