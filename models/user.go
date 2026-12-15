package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
)

const (
	RoleAdmin  = "admin"
	RoleMember = "member"
)

type User struct {
	ID                 int64      `json:"id"`
	Name               string     `json:"name"`
	Phone              string     `json:"phone"`
	Password           string     `json:"-"`
	Role               string     `json:"role" db:",default"`
	MustChangePassword bool       `json:"must_change_password" db:",default"`
	DisabledAt         *time.Time `json:"disabled_at,omitempty"`
	RememberToken      *string    `json:"-"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}

func (u User) AuthIdentifier() string {
	return strconv.FormatInt(u.ID, 10)
}

func (u User) AuthPassword() string {
	return u.Password
}

func (u User) AuthRememberToken() string {
	if u.RememberToken == nil {
		return ""
	}

	return *u.RememberToken
}

func (u User) IsAdmin() bool {
	return u.Role == RoleAdmin
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}
