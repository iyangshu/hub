package models

import "time"

type File struct {
	ID           int64     `json:"id"`
	Disk         string    `json:"disk"`
	Path         string    `json:"-"`
	OriginalName string    `json:"original_name"`
	Mime         string    `json:"mime"`
	Size         int64     `json:"size"`
	Sha256       string    `json:"-"`
	UploadedBy   *int64    `json:"uploaded_by,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}
