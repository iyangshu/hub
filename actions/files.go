package actions

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"

	"go.laravel.com/config"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

// StoreUpload writes an uploaded file to the default storage disk and records
// it in the files table.
func StoreUpload(ctx context.Context, upload *web.Upload, directory string) (*models.File, error) {
	if upload == nil {
		return nil, errors.New("missing upload")
	}

	storedPath, err := upload.Store(ctx, storage.From(ctx), directory)
	if err != nil {
		return nil, fmt.Errorf("store upload: %w", err)
	}

	opened, err := upload.Open()
	if err != nil {
		return nil, fmt.Errorf("open upload for hashing: %w", err)
	}
	defer opened.Close()

	digest := sha256.New()
	if _, err := io.Copy(digest, opened); err != nil {
		return nil, fmt.Errorf("hash upload: %w", err)
	}

	var uploadedBy *int64
	if user := models.CurrentUser(ctx); user != nil {
		id := user.ID
		uploadedBy = &id
	}

	file := models.File{
		Disk:         config.From(ctx).Filesystems.Default,
		Path:         storedPath,
		OriginalName: upload.Name,
		Mime:         upload.ContentType(),
		Size:         upload.Size,
		Sha256:       hex.EncodeToString(digest.Sum(nil)),
		UploadedBy:   uploadedBy,
	}
	if err := model.Create(ctx, &file); err != nil {
		return nil, fmt.Errorf("create file record: %w", err)
	}

	return &file, nil
}
