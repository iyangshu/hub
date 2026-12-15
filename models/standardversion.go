package models

import "time"

const (
	StandardContentRichText = "richtext"
	StandardContentPDF      = "pdf"

	StandardVersionStatusDraft     = "draft"
	StandardVersionStatusEffective = "effective"
	StandardVersionStatusArchived  = "archived"
)

type StandardVersion struct {
	ID          int64      `json:"id"`
	StandardID  int64      `json:"standard_id"`
	VersionNo   string     `json:"version_no"`
	ContentType string     `json:"content_type"`
	FileID      *int64     `json:"file_id,omitempty"`
	BodyHTML    *string    `json:"body_html,omitempty"`
	ChangeNote  string     `json:"change_note"`
	Status      string     `json:"status" db:",default"`
	EffectiveAt *time.Time `json:"effective_at,omitempty"`
	CreatedBy   int64      `json:"created_by"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Standard *Standard `json:"-" model:"belongs_to"`
	File     *File     `json:"file,omitzero" model:"belongs_to"`
	Creator  *User     `json:"-" model:"belongs_to,foreign_key=created_by"`
}

func (v StandardVersion) IsDraft() bool {
	return v.Status == StandardVersionStatusDraft
}

func (v StandardVersion) IsEffective() bool {
	return v.Status == StandardVersionStatusEffective
}

func (v StandardVersion) StatusLabel() string {
	switch v.Status {
	case StandardVersionStatusDraft:
		return "草稿"
	case StandardVersionStatusEffective:
		return "现行"
	case StandardVersionStatusArchived:
		return "已归档"
	default:
		return v.Status
	}
}
