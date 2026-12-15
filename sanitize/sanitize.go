package sanitize

import "github.com/microcosm-cc/bluemonday"

var html = newHTMLPolicy()

// HTML cleans admin-authored rich text before it is stored or rendered.
func HTML(input string) string {
	return html.Sanitize(input)
}

func newHTMLPolicy() *bluemonday.Policy {
	p := bluemonday.UGCPolicy()
	p.AllowTables()

	return p
}
