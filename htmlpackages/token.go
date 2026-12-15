package htmlpackages

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/url"
	"strconv"
	"strings"
	"time"

	"app/models"
)

const DefaultTTL = 2 * time.Hour

// SignToken returns "<expiry>.<signature>" granting read access to one package
// until expiry. The signature binds the package ID and expiry to the app key.
func SignToken(appKey string, packageID int64, expires time.Time) string {
	mac := hmac.New(sha256.New, tokenKey(appKey))
	fmt.Fprintf(mac, "html-package:%d:%d", packageID, expires.Unix())

	return fmt.Sprintf("%d.%s", expires.Unix(), hex.EncodeToString(mac.Sum(nil)))
}

func VerifyToken(appKey string, packageID int64, token string, now time.Time) bool {
	expiryPart, signature, ok := strings.Cut(token, ".")
	if !ok || signature == "" {
		return false
	}
	expiry, err := strconv.ParseInt(expiryPart, 10, 64)
	if err != nil || now.Unix() > expiry {
		return false
	}
	expected := SignToken(appKey, packageID, time.Unix(expiry, 0))
	_, expectedSignature, _ := strings.Cut(expected, ".")

	return hmac.Equal([]byte(signature), []byte(expectedSignature))
}

// EntryURL builds the iframe URL for a package entry file on the asset origin.
func EntryURL(assetsBase, appKey string, pkg *models.HtmlPackage, now time.Time, ttl time.Duration) string {
	token := SignToken(appKey, pkg.ID, now.Add(ttl))
	entry := pkg.EntryPath
	if entry == "" {
		entry = EntryFile
	}
	segments := strings.Split(entry, "/")
	for i, segment := range segments {
		segments[i] = url.PathEscape(segment)
	}

	return fmt.Sprintf("%s/html-assets/%d/%s/%s", strings.TrimRight(assetsBase, "/"), pkg.ID, token, strings.Join(segments, "/"))
}

func tokenKey(appKey string) []byte {
	sum := sha256.Sum256([]byte("html-assets:" + appKey))

	return sum[:]
}
