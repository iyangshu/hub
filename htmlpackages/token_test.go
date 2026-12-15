package htmlpackages

import (
	"strings"
	"testing"
	"time"

	"app/models"
)

func TestTokenIsScopedToPackageAndExpiry(t *testing.T) {
	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.UTC)
	expires := now.Add(2 * time.Hour)
	token := SignToken("app-key", 7, expires)

	if !VerifyToken("app-key", 7, token, now) {
		t.Fatal("fresh token should be valid")
	}
	if VerifyToken("app-key", 7, token, expires.Add(time.Second)) {
		t.Fatal("expired token must be rejected")
	}
	if VerifyToken("app-key", 8, token, now) {
		t.Fatal("token must not grant access to another package")
	}
	if VerifyToken("other-key", 7, token, now) {
		t.Fatal("token signed with another key must be rejected")
	}
	if VerifyToken("app-key", 7, token[:len(token)-1]+"0", now) && token[len(token)-1] != '0' {
		t.Fatal("tampered token must be rejected")
	}
	for _, bad := range []string{"", "abc", "123", "123.", "."} {
		if VerifyToken("app-key", 7, bad, now) {
			t.Fatalf("malformed token %q must be rejected", bad)
		}
	}
}

func TestEntryURLPointsAtEntryFile(t *testing.T) {
	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.UTC)
	pkg := &models.HtmlPackage{ID: 12, EntryPath: "index.html"}

	link := EntryURL("https://assets.hub.example.com/", "app-key", pkg, now, time.Hour)

	if !strings.HasPrefix(link, "https://assets.hub.example.com/html-assets/12/") {
		t.Fatalf("unexpected entry URL: %s", link)
	}
	if !strings.HasSuffix(link, "/index.html") {
		t.Fatalf("entry URL should end with the entry file: %s", link)
	}
	token := strings.Split(strings.TrimPrefix(link, "https://assets.hub.example.com/html-assets/12/"), "/")[0]
	if !VerifyToken("app-key", 12, token, now.Add(30*time.Minute)) {
		t.Fatalf("entry URL token should verify: %s", link)
	}
}
