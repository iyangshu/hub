package feature_test

import (
	"archive/zip"
	"bytes"
	"encoding/base64"
	"net/url"
	"path"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func newClient(t *testing.T, with ...laraveltest.Option) *laraveltest.Client {
	t.Helper()

	if len(with) == 0 {
		with = []laraveltest.Option{laraveltest.FakeDisk()}
	}

	return tests.New(t, with...)
}

func login(t *testing.T, client *laraveltest.Client, user models.User) *laraveltest.Client {
	t.Helper()

	client.Post("/login", url.Values{
		"phone":    {user.Phone},
		"password": {"password"},
	}).AssertRedirect("/")

	return client
}

func loginWithPassword(t *testing.T, client *laraveltest.Client, phone, password string) *laraveltest.Client {
	t.Helper()

	client.Post("/login", url.Values{
		"phone":    {phone},
		"password": {password},
	}).AssertRedirect("/")

	return client
}

func adminUser(t *testing.T, client *laraveltest.Client) models.User {
	t.Helper()

	return client.Create(factories.User.State(factories.Admin))
}

func memberUser(t *testing.T, client *laraveltest.Client) models.User {
	t.Helper()

	return client.Create(factories.User)
}

func zipArchive(t *testing.T, files map[string]string) []byte {
	t.Helper()

	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)
	for name, content := range files {
		entry, err := writer.Create(name)
		if err != nil {
			t.Fatalf("create zip entry %q: %v", name, err)
		}
		if _, err := entry.Write([]byte(content)); err != nil {
			t.Fatalf("write zip entry %q: %v", name, err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close zip: %v", err)
	}

	return buffer.Bytes()
}

func createCourse(t *testing.T, client *laraveltest.Client, admin *models.User, title string) models.Course {
	t.Helper()

	client.ActingAs(admin).Post("/admin/courses", url.Values{
		"title":   {title},
		"summary": {"课程简介"},
	})

	var course models.Course
	course, err := firstModel[models.Course](client, "title", title)
	if err != nil {
		t.Fatalf("find created course: %v", err)
	}

	return course
}

func createStandard(t *testing.T, client *laraveltest.Client, admin *models.User, title string) models.Standard {
	t.Helper()

	client.ActingAs(admin).Post("/admin/standards", url.Values{
		"title":   {title},
		"summary": {"标准简介"},
	})

	standard, err := firstModel[models.Standard](client, "title", title)
	if err != nil {
		t.Fatalf("find created standard: %v", err)
	}

	return standard
}

func urlPath(t *testing.T, raw string) string {
	t.Helper()

	parsed, err := url.Parse(raw)
	if err != nil {
		t.Fatalf("parse url %q: %v", raw, err)
	}
	result := parsed.EscapedPath()
	if parsed.RawQuery != "" {
		result += "?" + parsed.RawQuery
	}

	return result
}

func replaceLastSegment(t *testing.T, raw, replacement string) string {
	t.Helper()

	parsed, err := url.Parse(raw)
	if err != nil {
		t.Fatalf("parse url %q: %v", raw, err)
	}
	dir := path.Dir(parsed.Path)
	parsed.Path = path.Join(dir, replacement)
	parsed.RawPath = ""

	return parsed.String()
}

func fakePDF() []byte {
	return []byte("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF\n")
}

func fakeMP4() []byte {
	header := []byte{0x00, 0x00, 0x00, 0x18, 'f', 't', 'y', 'p', 'm', 'p', '4', '2', 0x00, 0x00, 0x00, 0x00}
	header = append(header, []byte("mp42isom")...)
	header = append(header, 0x00, 0x00, 0x00, 0x08, 'f', 'r', 'e', 'e')

	return header
}

func fakePNG(t *testing.T) []byte {
	t.Helper()

	data, err := base64.StdEncoding.DecodeString("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
	if err != nil {
		t.Fatalf("decode png: %v", err)
	}

	return data
}

func firstModel[T any](client *laraveltest.Client, column string, value any) (T, error) {
	return model.Query[T]().WhereEq(column, value).First(client.Context())
}
