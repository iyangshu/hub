package htmlpackages

import (
	"archive/zip"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"path"
	"strings"
	"unicode/utf8"

	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"
	"golang.org/x/text/encoding/simplifiedchinese"

	"app/models"
)

const (
	MaxZipBytes   int64 = 200 << 20
	MaxFileBytes  int64 = 200 << 20
	MaxTotalBytes int64 = 500 << 20
	MaxFiles            = 2000
	EntryFile           = "index.html"
)

var ErrInvalid = errors.New("html package invalid")

type InvalidError struct {
	Reason string
}

func (e *InvalidError) Error() string {
	return e.Reason
}

func (e *InvalidError) Unwrap() error {
	return ErrInvalid
}

func IsInvalid(err error) bool {
	return errors.Is(err, ErrInvalid)
}

var allowedExtensions = map[string]bool{
	".html": true, ".htm": true, ".css": true, ".js": true, ".mjs": true, ".json": true,
	".png": true, ".jpg": true, ".jpeg": true, ".gif": true, ".webp": true, ".svg": true,
	".ico": true, ".bmp": true, ".avif": true,
	".woff": true, ".woff2": true, ".ttf": true, ".otf": true, ".eot": true,
	".mp4": true, ".webm": true, ".mp3": true, ".wav": true, ".ogg": true, ".m4a": true,
	".vtt": true, ".srt": true, ".txt": true, ".md": true, ".xml": true, ".map": true, ".wasm": true,
}

// ContentTypes maps the allowed package extensions to the exact type the asset
// handler sends, so uploaded bytes are never sniffed by the browser.
var ContentTypes = map[string]string{
	".html":  "text/html; charset=utf-8",
	".htm":   "text/html; charset=utf-8",
	".css":   "text/css; charset=utf-8",
	".js":    "text/javascript; charset=utf-8",
	".mjs":   "text/javascript; charset=utf-8",
	".json":  "application/json; charset=utf-8",
	".png":   "image/png",
	".jpg":   "image/jpeg",
	".jpeg":  "image/jpeg",
	".gif":   "image/gif",
	".webp":  "image/webp",
	".svg":   "image/svg+xml",
	".ico":   "image/x-icon",
	".bmp":   "image/bmp",
	".avif":  "image/avif",
	".woff":  "font/woff",
	".woff2": "font/woff2",
	".ttf":   "font/ttf",
	".otf":   "font/otf",
	".eot":   "application/vnd.ms-fontobject",
	".mp4":   "video/mp4",
	".webm":  "video/webm",
	".mp3":   "audio/mpeg",
	".wav":   "audio/wav",
	".ogg":   "audio/ogg",
	".m4a":   "audio/mp4",
	".vtt":   "text/vtt; charset=utf-8",
	".srt":   "text/plain; charset=utf-8",
	".txt":   "text/plain; charset=utf-8",
	".md":    "text/plain; charset=utf-8",
	".xml":   "application/xml; charset=utf-8",
	".map":   "application/json; charset=utf-8",
	".wasm":  "application/wasm",
}

// Import unpacks an uploaded zip into its own storage directory and records
// the package. Any failure removes the files written so far.
func Import(ctx context.Context, upload *web.Upload, uploadedBy int64) (*models.HtmlPackage, error) {
	if upload == nil {
		return nil, invalid("请选择 HTML 课件 zip 文件")
	}
	if upload.Size > MaxZipBytes {
		return nil, invalid("zip 文件不能超过 %d MB", MaxZipBytes>>20)
	}

	archive, err := upload.Open()
	if err != nil {
		return nil, fmt.Errorf("open upload: %w", err)
	}
	defer archive.Close()

	reader, err := zip.NewReader(archive, upload.Size)
	if err != nil {
		return nil, invalid("无法读取 zip 文件，请确认文件未损坏")
	}

	prefix := "html/" + randomHex(16)
	disk := storage.From(ctx)
	cleanup := func() {
		_ = disk.DeleteDirectory(context.WithoutCancel(ctx), prefix)
	}

	seen := make(map[string]bool, len(reader.File))
	var count int64
	var total int64
	hasEntry := false

	for _, file := range reader.File {
		if file.FileInfo().IsDir() {
			continue
		}
		if file.Mode()&fs.ModeSymlink != 0 {
			cleanup()
			return nil, invalid("课件包不能包含符号链接")
		}
		if file.Flags&0x1 != 0 {
			cleanup()
			return nil, invalid("不支持加密的 zip 文件")
		}

		name, err := cleanEntryName(file.Name)
		if err != nil {
			cleanup()
			return nil, err
		}
		ext := strings.ToLower(path.Ext(name))
		if ext == "" || !allowedExtensions[ext] {
			cleanup()
			return nil, invalid("课件包包含不支持的文件类型：%s", name)
		}
		if seen[name] {
			cleanup()
			return nil, invalid("课件包中存在重名文件：%s", name)
		}
		seen[name] = true

		count++
		if count > MaxFiles {
			cleanup()
			return nil, invalid("课件包文件数量不能超过 %d 个", MaxFiles)
		}
		if file.UncompressedSize64 > uint64(MaxFileBytes) {
			cleanup()
			return nil, invalid("单个文件不能超过 %d MB：%s", MaxFileBytes>>20, name)
		}
		total += int64(file.UncompressedSize64)
		if total > MaxTotalBytes {
			cleanup()
			return nil, invalid("课件包解压后的总大小不能超过 %d MB", MaxTotalBytes>>20)
		}

		if err := writeEntry(ctx, disk, prefix, name, file); err != nil {
			cleanup()
			return nil, err
		}
		if name == EntryFile {
			hasEntry = true
		}
	}

	if !hasEntry {
		cleanup()
		return nil, invalid("zip 根目录必须包含 %s 文件", EntryFile)
	}

	uploader := uploadedBy
	pkg := models.HtmlPackage{
		StoragePrefix: prefix,
		EntryPath:     EntryFile,
		FileCount:     count,
		TotalSize:     total,
		OriginalName:  upload.Name,
		UploadedBy:    &uploader,
	}
	if err := model.Create(ctx, &pkg); err != nil {
		cleanup()
		return nil, fmt.Errorf("create html package: %w", err)
	}

	return &pkg, nil
}

// Remove deletes a replaced package from storage and the database.
func Remove(ctx context.Context, pkg *models.HtmlPackage) error {
	if pkg == nil {
		return nil
	}
	if err := storage.From(ctx).DeleteDirectory(ctx, pkg.StoragePrefix); err != nil {
		return fmt.Errorf("delete html package files: %w", err)
	}

	return model.Delete(ctx, pkg)
}

func writeEntry(ctx context.Context, disk *storage.Disk, prefix, name string, file *zip.File) error {
	opened, err := file.Open()
	if err != nil {
		return invalid("无法解压文件：%s", name)
	}
	defer opened.Close()

	counting := &countingReader{reader: io.LimitReader(opened, MaxFileBytes+1)}
	if err := disk.WriteStream(ctx, prefix+"/"+name, counting); err != nil {
		return fmt.Errorf("store html package file %s: %w", name, err)
	}
	if counting.read > MaxFileBytes {
		return invalid("单个文件不能超过 %d MB：%s", MaxFileBytes>>20, name)
	}

	return nil
}

type countingReader struct {
	reader io.Reader
	read   int64
}

func (c *countingReader) Read(p []byte) (int, error) {
	n, err := c.reader.Read(p)
	c.read += int64(n)

	return n, err
}

func cleanEntryName(raw string) (string, error) {
	name := strings.ReplaceAll(raw, "\\", "/")
	if !utf8.ValidString(name) {
		decoded, err := simplifiedchinese.GBK.NewDecoder().String(name)
		if err != nil {
			return "", invalid("文件名编码无法识别：%s", raw)
		}
		name = strings.ReplaceAll(decoded, "\\", "/")
	}

	if strings.HasPrefix(name, "/") || strings.ContainsRune(name, 0) || strings.Contains(name, ":") {
		return "", invalid("课件包包含非法路径：%s", raw)
	}

	var parts []string
	for _, part := range strings.Split(strings.TrimSuffix(name, "/"), "/") {
		if part == "" || part == "." {
			continue
		}
		if part == ".." {
			return "", invalid("课件包包含非法路径：%s", raw)
		}
		for _, r := range part {
			if r < 0x20 || r == 0x7f {
				return "", invalid("课件包包含非法路径：%s", raw)
			}
		}
		parts = append(parts, part)
	}
	if len(parts) == 0 {
		return "", invalid("课件包包含非法路径：%s", raw)
	}

	return strings.Join(parts, "/"), nil
}

func invalid(format string, args ...any) error {
	return &InvalidError{Reason: fmt.Sprintf(format, args...)}
}

func randomHex(size int) string {
	buf := make([]byte, size)
	_, _ = rand.Read(buf)

	return hex.EncodeToString(buf)
}
