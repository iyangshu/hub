package actions

import (
	"context"
	"fmt"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

// PublishStandardVersion makes version the effective document of its standard
// and archives whichever version was effective before it.
func PublishStandardVersion(ctx context.Context, version *models.StandardVersion) error {
	standard, err := model.Find[models.Standard](ctx, version.StandardID)
	if err != nil {
		return err
	}
	if !version.IsDraft() {
		return fmt.Errorf("standard version %d is not a draft", version.ID)
	}

	now := date.Now(ctx)

	return db.Transaction(ctx, func(ctx context.Context) error {
		if _, err := model.Query[models.StandardVersion]().
			WhereEq("standard_id", version.StandardID).
			WhereEq("status", models.StandardVersionStatusEffective).
			Update(ctx, db.Values{"status": models.StandardVersionStatusArchived}); err != nil {
			return err
		}

		if err := model.Update(ctx, version, db.Values{
			"status":       models.StandardVersionStatusEffective,
			"effective_at": now,
		}); err != nil {
			return err
		}

		return model.Update(ctx, &standard, db.Values{"current_version_id": version.ID})
	})
}
