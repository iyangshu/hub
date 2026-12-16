package feature_test

import (
	"archive/zip"
	"bytes"
	"encoding/base64"
	"fmt"
	"html"
	"net/url"
	"path"
	"strings"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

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

type epubChapter struct {
	Title string
	Href  string
	Body  string
}

type epubOptions struct {
	Title    string
	Author   string
	Summary  string
	Chapters []epubChapter
	Cover    []byte
}

func defaultChapters() []epubChapter {
	return []epubChapter{
		{Title: "第一章 开始", Href: "ch1.xhtml", Body: "<h1>第一章 开始</h1><p>这是第一章的正文内容，用来测试阅读器功能。</p>"},
		{Title: "第二章 进阶", Href: "ch2.xhtml", Body: "<h1>第二章 进阶</h1><p>这是第二章的正文内容，包含搜索关键词：视频号运营。</p>"},
	}
}

func buildEPUB(t *testing.T, opts epubOptions) []byte {
	t.Helper()

	if len(opts.Chapters) == 0 {
		opts.Chapters = defaultChapters()
	}

	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)

	writeEntry := func(name, content string, store bool) {
		t.Helper()
		header := &zip.FileHeader{Name: name, Method: zip.Deflate}
		if store {
			header.Method = zip.Store
		}
		entry, err := writer.CreateHeader(header)
		if err != nil {
			t.Fatalf("create epub entry %q: %v", name, err)
		}
		if _, err := entry.Write([]byte(content)); err != nil {
			t.Fatalf("write epub entry %q: %v", name, err)
		}
	}

	writeEntry("mimetype", "application/epub+zip", true)
	writeEntry("META-INF/container.xml", `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`, false)

	var manifest strings.Builder
	var spine strings.Builder
	var navItems strings.Builder
	for i, chapter := range opts.Chapters {
		id := fmt.Sprintf("ch%d", i+1)
		fmt.Fprintf(&manifest, `<item id="%s" href="%s" media-type="application/xhtml+xml"/>`, id, chapter.Href)
		fmt.Fprintf(&spine, `<itemref idref="%s"/>`, id)
		fmt.Fprintf(&navItems, `<li><a href="%s">%s</a></li>`, chapter.Href, html.EscapeString(chapter.Title))
		title := chapter.Title
		if title == "" {
			title = fmt.Sprintf("第 %d 章", i+1)
		}
		writeEntry("OEBPS/"+chapter.Href, fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head><title>%s</title></head>
<body>%s</body>
</html>`, html.EscapeString(title), chapter.Body), false)
	}
	writeEntry("OEBPS/nav.xhtml", fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-CN" lang="zh-CN">
<head><title>目录</title></head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>目录</h1>
    <ol>%s</ol>
  </nav>
</body>
</html>`, navItems.String()), false)

	coverItem := ""
	if len(opts.Cover) > 0 {
		coverItem = `<item id="cover-image" href="cover.png" media-type="image/png" properties="cover-image"/>`
		header := &zip.FileHeader{Name: "OEBPS/cover.png", Method: zip.Deflate}
		entry, err := writer.CreateHeader(header)
		if err != nil {
			t.Fatalf("create cover entry: %v", err)
		}
		if _, err := entry.Write(opts.Cover); err != nil {
			t.Fatalf("write cover entry: %v", err)
		}
	}

	writeEntry("OEBPS/content.opf", fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">urn:uuid:hub-test-%d</dc:identifier>
    <dc:title>%s</dc:title>
    <dc:creator>%s</dc:creator>
    <dc:description>%s</dc:description>
    <dc:language>zh-CN</dc:language>
    <meta property="dcterms:modified">2026-12-16T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    %s
    %s
  </manifest>
  <spine>%s</spine>
</package>`, len(opts.Title)+len(opts.Chapters), html.EscapeString(opts.Title), html.EscapeString(opts.Author), html.EscapeString(opts.Summary), coverItem, manifest.String(), spine.String()), false)

	if err := writer.Close(); err != nil {
		t.Fatalf("close epub archive: %v", err)
	}

	return buffer.Bytes()
}

func createCourse(t *testing.T, client *laraveltest.Client, adminClient *laraveltest.Client, title string) models.Course {
	t.Helper()

	content := buildEPUB(t, epubOptions{
		Title:   title,
		Author:  "测试作者",
		Summary: "测试课程简介",
		Cover:   fakePNG(t),
	})
	adminClient.From("/admin/courses/create").Upload("/admin/courses", nil, webtest.File{
		Field:   "epub",
		Name:    "course.epub",
		Content: content,
	}).AssertRedirectContains("/admin/courses/")

	course, err := firstModel[models.Course](client, "title", title)
	if err != nil {
		t.Fatalf("find uploaded course: %v", err)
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
