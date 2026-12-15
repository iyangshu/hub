package htmlassets

import (
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"path"
	"strings"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/htmlpackages"
	"app/models"
)

// Show serves files of an HTML course package. Access is granted by the
// short-lived token in the URL, so the asset origin never needs the session
// cookie of the main site.
func Show(r *web.Request) *web.Response {
	packageID, err := r.PathInt("package")
	if err != nil {
		return web.Fail(err)
	}
	pkg, err := model.Find[models.HtmlPackage](r, packageID)
	if err != nil {
		return web.Fail(err)
	}
	if !htmlpackages.VerifyToken(config.From(r).App.Key, pkg.ID, r.PathValue("token"), date.Now(r)) {
		return web.Abort(http.StatusForbidden)
	}

	relative, ok := cleanRelativePath(r.PathValue("path"))
	if !ok {
		return web.Abort(http.StatusNotFound)
	}
	contentType, ok := htmlpackages.ContentTypes[strings.ToLower(path.Ext(relative))]
	if !ok {
		return web.Abort(http.StatusNotFound)
	}

	opened, err := storage.From(r).ReadStream(r, pkg.StoragePrefix+"/"+relative)
	if errors.Is(err, fs.ErrNotExist) || errors.Is(err, fs.ErrInvalid) {
		return web.Abort(http.StatusNotFound)
	}
	if err != nil {
		return web.Fail(err)
	}
	r.OnFinish(func() { _ = opened.Close() })

	res := web.Stream(func(w io.Writer) error {
		_, err := io.Copy(w, opened)

		return err
	}).WithHeader("Content-Type", contentType).
		WithHeader("X-Content-Type-Options", "nosniff").
		WithHeader("Cache-Control", "private, max-age=300")

	if origin := originOf(config.From(r).App.URL); origin != "" {
		res.WithHeader("Content-Security-Policy", fmt.Sprintf("frame-ancestors 'self' %s", origin))
	}

	return res
}

func cleanRelativePath(raw string) (string, bool) {
	if raw == "" || strings.ContainsRune(raw, 0) || strings.Contains(raw, "\\") {
		return "", false
	}
	cleaned := strings.TrimPrefix(path.Clean("/"+raw), "/")
	if cleaned == "" || cleaned == "." || strings.HasPrefix(cleaned, "..") {
		return "", false
	}
	for _, segment := range strings.Split(cleaned, "/") {
		if segment == ".." {
			return "", false
		}
	}

	return cleaned, true
}

func originOf(raw string) string {
	parsed, err := url.Parse(raw)
	if err != nil || parsed.Scheme == "" || parsed.Host == "" {
		return ""
	}

	return parsed.Scheme + "://" + parsed.Host
}
