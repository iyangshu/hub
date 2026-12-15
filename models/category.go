package models

import "time"

const (
	CategoryKindCourse   = "course"
	CategoryKindStandard = "standard"
)

type Category struct {
	ID        int64     `json:"id"`
	Kind      string    `json:"kind"`
	Name      string    `json:"name"`
	Sort      int64     `json:"sort" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
