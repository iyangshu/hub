package factories

import (
	"fmt"

	"go.laravel.com/factory"

	"app/models"
)

var User = factory.New(func(fake *factory.Faker) models.User {
	return models.User{
		Name:     fake.Name(),
		Phone:    fmt.Sprintf("13%09d", fake.Unique().Number(0, 999999999)),
		Password: fake.Password(),
		Role:     models.RoleMember,
	}
})

func Admin(_ *factory.Faker, user *models.User) {
	user.Role = models.RoleAdmin
}

func MustChangePassword(_ *factory.Faker, user *models.User) {
	user.MustChangePassword = true
}

func Disabled(_ *factory.Faker, user *models.User) {
	now := user.CreatedAt
	user.DisabledAt = &now
}
