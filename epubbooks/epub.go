package epubbooks

import (
	"archive/zip"
	"encoding/xml"
	"errors"
	"fmt"
	"html"
	"io"
	"net/url"
	"path"
	"strings"

	"github.com/microcosm-cc/bluemonday"
	"go.laravel.com/web"
)

const (
	MaxEpubBytes  int64 = 200 << 20
	MaxCoverBytes int64 = 10 << 20
	MaxXMLBytes   int64 = 4 << 20
)

var ErrInvalid = errors.New("epub invalid")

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

type Cover struct {
	Data []byte
	Mime string
	Ext  string
}

type Metadata struct {
	Title   string
	Author  string
	Summary string
	Cover   *Cover
}

type containerXML struct {
	Rootfiles struct {
		Files []struct {
			FullPath  string `xml:"full-path,attr"`
			MediaType string `xml:"media-type,attr"`
		} `xml:"rootfile"`
	} `xml:"rootfiles"`
}

type opfPackage struct {
	Metadata struct {
		Titles       []string `xml:"title"`
		Creators     []string `xml:"creator"`
		Descriptions []string `xml:"description"`
		Metas        []struct {
			Name    string `xml:"name,attr"`
			Content string `xml:"content,attr"`
		} `xml:"meta"`
	} `xml:"metadata"`
	Manifest struct {
		Items []struct {
			ID         string `xml:"id,attr"`
			Href       string `xml:"href,attr"`
			MediaType  string `xml:"media-type,attr"`
			Properties string `xml:"properties,attr"`
		} `xml:"item"`
	} `xml:"manifest"`
}

// Parse validates an uploaded EPUB container and reads its core metadata and
// embedded cover image.
func Parse(upload *web.Upload) (*Metadata, error) {
	if upload == nil {
		return nil, invalid("请选择 EPUB 文件")
	}
	if upload.Size <= 0 {
		return nil, invalid("EPUB 文件为空")
	}
	if upload.Size > MaxEpubBytes {
		return nil, invalid("EPUB 文件不能超过 %d MB", MaxEpubBytes>>20)
	}

	file, err := upload.Open()
	if err != nil {
		return nil, fmt.Errorf("open epub upload: %w", err)
	}
	defer file.Close()

	reader, err := zip.NewReader(file, upload.Size)
	if err != nil {
		return nil, invalid("无法读取 EPUB 文件，请确认文件未损坏且为标准 EPUB 格式")
	}

	entries := make(map[string]*zip.File, len(reader.File))
	for _, entry := range reader.File {
		if entry.FileInfo().IsDir() {
			continue
		}
		entries[entry.Name] = entry
	}

	mimetypeEntry := entries["mimetype"]
	if mimetypeEntry == nil {
		return nil, invalid("不是有效的 EPUB 文件：缺少 mimetype")
	}
	mimetype, err := readEntry(mimetypeEntry, 128)
	if err != nil || strings.TrimSpace(string(mimetype)) != "application/epub+zip" {
		return nil, invalid("不是有效的 EPUB 文件：mimetype 不正确")
	}

	containerEntry := entries["META-INF/container.xml"]
	if containerEntry == nil {
		return nil, invalid("不是有效的 EPUB 文件：缺少 META-INF/container.xml")
	}
	containerData, err := readEntry(containerEntry, MaxXMLBytes)
	if err != nil {
		return nil, invalid("无法读取 EPUB 的 container.xml")
	}
	var container containerXML
	if err := xml.Unmarshal(containerData, &container); err != nil || len(container.Rootfiles.Files) == 0 {
		return nil, invalid("不是有效的 EPUB 文件：container.xml 无法解析")
	}

	opfPath := strings.TrimPrefix(strings.TrimSpace(container.Rootfiles.Files[0].FullPath), "/")
	if opfPath == "" || strings.Contains(opfPath, "..") || strings.Contains(opfPath, "\\") {
		return nil, invalid("不是有效的 EPUB 文件：OPF 路径无效")
	}
	opfEntry := entries[opfPath]
	if opfEntry == nil {
		return nil, invalid("不是有效的 EPUB 文件：找不到 OPF 文件")
	}
	opfData, err := readEntry(opfEntry, MaxXMLBytes)
	if err != nil {
		return nil, invalid("无法读取 EPUB 的 OPF 文件")
	}
	var pkg opfPackage
	if err := xml.Unmarshal(opfData, &pkg); err != nil {
		return nil, invalid("不是有效的 EPUB 文件：OPF 文件无法解析")
	}

	title := firstNonEmpty(pkg.Metadata.Titles)
	if title == "" {
		base := path.Base(strings.ReplaceAll(upload.Name, "\\", "/"))
		title = strings.TrimSuffix(base, path.Ext(base))
	}
	title = truncateRunes(strings.TrimSpace(title), 200)
	if title == "" {
		title = "未命名课程"
	}

	var authors []string
	for _, creator := range pkg.Metadata.Creators {
		creator = strings.TrimSpace(creator)
		if creator != "" {
			authors = append(authors, creator)
		}
	}

	summary := ""
	if len(pkg.Metadata.Descriptions) > 0 {
		raw := html.UnescapeString(strings.TrimSpace(pkg.Metadata.Descriptions[0]))
		summary = strings.TrimSpace(bluemonday.StrictPolicy().Sanitize(raw))
		summary = truncateRunes(summary, 2000)
	}

	meta := &Metadata{
		Title:   title,
		Author:  truncateRunes(strings.Join(authors, "、"), 200),
		Summary: summary,
	}
	meta.Cover = extractCover(&pkg, opfPath, entries)

	return meta, nil
}

func extractCover(pkg *opfPackage, opfPath string, entries map[string]*zip.File) *Cover {
	coverID := ""
	for _, m := range pkg.Metadata.Metas {
		if strings.EqualFold(strings.TrimSpace(m.Name), "cover") {
			coverID = strings.TrimSpace(m.Content)

			break
		}
	}

	href := ""
	for _, item := range pkg.Manifest.Items {
		for _, property := range strings.Fields(item.Properties) {
			if property == "cover-image" {
				href = item.Href

				break
			}
		}
		if href != "" {
			break
		}
	}
	if href == "" && coverID != "" {
		for _, item := range pkg.Manifest.Items {
			if item.ID == coverID {
				href = item.Href

				break
			}
		}
	}
	if href == "" {
		return nil
	}

	entry := findManifestEntry(opfPath, href, entries)
	if entry == nil || entry.UncompressedSize64 > uint64(MaxCoverBytes) {
		return nil
	}

	ext := strings.ToLower(path.Ext(strings.SplitN(href, "?", 2)[0]))
	mime := mimeForExt(ext)
	if mime == "" {
		return nil
	}
	data, err := readEntry(entry, MaxCoverBytes)
	if err != nil || len(data) == 0 {
		return nil
	}

	return &Cover{Data: data, Mime: mime, Ext: strings.TrimPrefix(ext, ".")}
}

func findManifestEntry(opfPath, href string, entries map[string]*zip.File) *zip.File {
	candidates := []string{href}
	if unescaped, err := url.PathUnescape(href); err == nil && unescaped != href {
		candidates = append(candidates, unescaped)
	}
	for _, candidate := range candidates {
		candidate = strings.SplitN(candidate, "#", 2)[0]
		joined := path.Clean(path.Join(path.Dir(opfPath), candidate))
		if joined == "." || strings.HasPrefix(joined, "../") {
			continue
		}
		if entry := entries[joined]; entry != nil {
			return entry
		}
	}

	return nil
}

func readEntry(entry *zip.File, limit int64) ([]byte, error) {
	reader, err := entry.Open()
	if err != nil {
		return nil, err
	}
	defer reader.Close()

	data, err := io.ReadAll(io.LimitReader(reader, limit+1))
	if err != nil {
		return nil, err
	}
	if int64(len(data)) > limit {
		return nil, errors.New("entry too large")
	}

	return data, nil
}

func mimeForExt(ext string) string {
	switch ext {
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".png":
		return "image/png"
	case ".gif":
		return "image/gif"
	case ".webp":
		return "image/webp"
	default:
		return ""
	}
}

func firstNonEmpty(values []string) string {
	for _, value := range values {
		if trimmed := strings.TrimSpace(value); trimmed != "" {
			return trimmed
		}
	}

	return ""
}

func truncateRunes(value string, max int) string {
	runes := []rune(value)
	if len(runes) <= max {
		return value
	}

	return string(runes[:max]) + "…"
}

func invalid(format string, args ...any) error {
	return &InvalidError{Reason: fmt.Sprintf(format, args...)}
}
