package actions

import (
	"bytes"
	"context"
	"crypto/rand"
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

const (
	coverDirectory = "courses/covers"
	epubDirectory  = "courses/epub"
)

// StoreUpload writes an uploaded image or other file to the default storage
// disk and records it in the files table.
func StoreUpload(ctx context.Context, upload *web.Upload, directory string) (*models.File, error) {
	if upload == nil {
		return nil, errors.New("missing upload")
	}

	ext := upload.Extension()
	name := randomHex(20)
	if ext != "" {
		name += "." + ext
	}

	return storeFile(ctx, upload, directory, name, upload.Name, upload.ContentType())
}

// StoreCover writes raw cover bytes extracted from an EPUB.
func StoreCover(ctx context.Context, data []byte, ext, mime, originalName string) (*models.File, error) {
	name := randomHex(20) + "." + ext
	path := coverDirectory + "/" + name

	digest := sha256.Sum256(data)
	if err := storage.From(ctx).WriteStream(ctx, path, bytes.NewReader(data)); err != nil {
		return nil, fmt.Errorf("store cover: %w", err)
	}

	return createFileRecord(ctx, path, originalName, mime, int64(len(data)), digest[:])
}

// StoreEPUB streams an upload to the storage disk under an .epub file name.
func StoreEPUB(ctx context.Context, upload *web.Upload) (*models.File, error) {
	if upload == nil {
		return nil, errors.New("missing upload")
	}

	return storeFile(ctx, upload, epubDirectory, randomHex(20)+".epub", upload.Name, "application/epub+zip")
}

func storeFile(ctx context.Context, upload *web.Upload, directory, name, originalName, mime string) (*models.File, error) {
	opened, err := upload.Open()
	if err != nil {
		return nil, fmt.Errorf("open upload: %w", err)
	}
	defer opened.Close()

	path := directory + "/" + name
	digest := sha256.New()
	if err := storage.From(ctx).WriteStream(ctx, path, io.TeeReader(opened, digest)); err != nil {
		return nil, fmt.Errorf("store upload: %w", err)
	}

	return createFileRecord(ctx, path, originalName, mime, upload.Size, digest.Sum(nil))
}

func createFileRecord(ctx context.Context, path, originalName, mime string, size int64, sum []byte) (*models.File, error) {
	var uploadedBy *int64
	if user := models.CurrentUser(ctx); user != nil {
		id := user.ID
		uploadedBy = &id
	}

	file := models.File{
		Disk:         config.From(ctx).Filesystems.Default,
		Path:         path,
		OriginalName: originalName,
		Mime:         mime,
		Size:         size,
		Sha256:       hex.EncodeToString(sum),
		UploadedBy:   uploadedBy,
	}
	if err := model.Create(ctx, &file); err != nil {
		return nil, fmt.Errorf("create file record: %w", err)
	}

	return &file, nil
}

// DeleteFile removes a file's bytes from storage and its database row.
func DeleteFile(ctx context.Context, file *models.File) error {
	if file == nil {
		return nil
	}
	if _, ok := config.From(ctx).Filesystems.Disks[file.Disk]; ok {
		if err := storage.Use(file.Disk).Delete(ctx, file.Path); err != nil {
			return fmt.Errorf("delete stored file: %w", err)
		}
	}

	return model.Delete(ctx, file)
}

func randomHex(size int) string {
	buf := make([]byte, size)
	_, _ = rand.Read(buf)

	return hex.EncodeToString(buf)
}
