package flash

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

func Success(r *web.Request, message string) {
	inertia.Flash(r, "toast", message)
	inertia.Flash(r, "toastType", "success")
}

func Error(r *web.Request, message string) {
	inertia.Flash(r, "toast", message)
	inertia.Flash(r, "toastType", "error")
}
