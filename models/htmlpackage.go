package models

import "time"

type HtmlPackage struct {
	ID            int64     `json:"id"`
	StoragePrefix string    `json:"-"`
	EntryPath     string    `json:"entry_path" db:",default"`
	FileCount     int64     `json:"file_count"`
	TotalSize     int64     `json:"total_size"`
	OriginalName  string    `json:"original_name"`
	UploadedBy    *int64    `json:"uploaded_by,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

func (HtmlPackage) TableName() string {
	return "html_packages"
}
