package models

import "time"

const (
	LessonTypeVideo = "video"
	LessonTypePDF   = "pdf"
	LessonTypeHTML  = "html"
)

type Lesson struct {
	ID              int64     `json:"id"`
	CourseID        int64     `json:"course_id"`
	Title           string    `json:"title"`
	Type            string    `json:"type"`
	FileID          *int64    `json:"file_id,omitempty"`
	HtmlPackageID   *int64    `json:"html_package_id,omitempty"`
	DurationSeconds *int64    `json:"duration_seconds,omitempty"`
	Sort            int64     `json:"sort" db:",default"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Course      *Course      `json:"course,omitzero" model:"belongs_to"`
	File        *File        `json:"file,omitzero" model:"belongs_to"`
	HtmlPackage *HtmlPackage `json:"html_package,omitzero" model:"belongs_to"`
}

func (Lesson) TableName() string {
	return "course_lessons"
}

func (l Lesson) TypeLabel() string {
	switch l.Type {
	case LessonTypeVideo:
		return "视频"
	case LessonTypePDF:
		return "PDF"
	case LessonTypeHTML:
		return "HTML 课件"
	default:
		return l.Type
	}
}
