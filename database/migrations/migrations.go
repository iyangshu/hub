package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_15_000001_create_categories_table", Run: createCategoriesTable},
	{Name: "2026_12_15_000002_create_files_table", Run: createFilesTable},
	{Name: "2026_12_15_000003_create_html_packages_table", Run: createHTMLPackagesTable},
	{Name: "2026_12_15_000004_create_courses_table", Run: createCoursesTable},
	{Name: "2026_12_15_000005_create_course_lessons_table", Run: createCourseLessonsTable},
	{Name: "2026_12_15_000006_create_standards_table", Run: createStandardsTable},
	{Name: "2026_12_15_000007_create_standard_versions_table", Run: createStandardVersionsTable},
	{Name: "2026_12_16_000001_add_mode_to_courses_table", Run: addModeToCoursesTable},
	{Name: "2026_12_16_000002_simplify_courses_for_epub", Run: simplifyCoursesForEpub},
}
