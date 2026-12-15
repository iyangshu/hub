package models

import "time"

type Standard struct {
	ID               int64     `json:"id"`
	Title            string    `json:"title"`
	Summary          string    `json:"summary"`
	CategoryID       *int64    `json:"category_id,omitempty"`
	IsPinned         bool      `json:"is_pinned" db:",default"`
	CurrentVersionID *int64    `json:"current_version_id,omitempty"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`

	Category       *Category         `json:"category,omitzero" model:"belongs_to"`
	CurrentVersion *StandardVersion  `json:"current_version,omitzero" model:"belongs_to"`
	Versions       []StandardVersion `json:"versions,omitzero" model:"has_many"`
}

func (s Standard) HasEffectiveVersion() bool {
	return s.CurrentVersionID != nil && s.CurrentVersion != nil && s.CurrentVersion.Status == StandardVersionStatusEffective
}
