package htmlpackages

import (
	"testing"

	"golang.org/x/text/encoding/simplifiedchinese"
)

func TestCleanEntryNameAcceptsSafePaths(t *testing.T) {
	cases := map[string]string{
		"index.html":          "index.html",
		"./assets/app.js":     "assets/app.js",
		`assets\images\a.png`: "assets/images/a.png",
		"a//b/./style.css":    "a/b/style.css",
		"课程/第一章.html":         "课程/第一章.html",
	}
	for input, want := range cases {
		got, err := cleanEntryName(input)
		if err != nil {
			t.Fatalf("cleanEntryName(%q) returned error: %v", input, err)
		}
		if got != want {
			t.Errorf("cleanEntryName(%q) = %q, want %q", input, got, want)
		}
	}
}

func TestCleanEntryNameRejectsUnsafePaths(t *testing.T) {
	unsafe := []string{
		"../evil.html",
		"assets/../../evil.html",
		"/etc/passwd",
		"C:/windows/file.html",
		"assets/..\\evil.html",
		"bad\x00name.html",
		"",
		"./",
	}
	for _, input := range unsafe {
		if got, err := cleanEntryName(input); err == nil {
			t.Errorf("cleanEntryName(%q) = %q, want error", input, got)
		}
	}
}

func TestCleanEntryNameDecodesGBKFilenames(t *testing.T) {
	encoded, err := simplifiedchinese.GBK.NewEncoder().Bytes([]byte("图片/封面.png"))
	if err != nil {
		t.Fatal(err)
	}

	got, err := cleanEntryName(string(encoded))
	if err != nil {
		t.Fatalf("GBK filename rejected: %v", err)
	}
	if got != "图片/封面.png" {
		t.Fatalf("GBK filename decoded to %q", got)
	}
}
