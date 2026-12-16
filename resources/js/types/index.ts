export type User = {
    id: number;
    name: string;
    phone: string;
    role: 'admin' | 'member';
    must_change_password: boolean;
    disabled_at?: string | null;
    created_at?: string;
};

export type Category = {
    id: number;
    kind: 'course' | 'standard';
    name: string;
    sort: number;
};

export type FileInfo = {
    id: number;
    original_name: string;
    mime: string;
    size: number;
};

export type Course = {
    id: number;
    title: string;
    author: string;
    summary: string;
    epub_file_id?: number | null;
    epub?: FileInfo;
    cover_file_id?: number | null;
    category_id?: number | null;
    status: 'draft' | 'published' | 'archived';
    is_pinned: boolean;
    published_at?: string | null;
    created_at: string;
    updated_at: string;
    category?: Category;
    cover?: FileInfo;
};

export type ReadingProgress = {
    id: number;
    user_id: number;
    course_id: number;
    cfi: string;
    percentage: number;
    chapter_title: string;
    updated_at?: string;
    created_at?: string;
    course?: Course;
};

export type Bookmark = {
    id: number;
    course_id: number;
    cfi: string;
    percentage: number;
    chapter_title: string;
    created_at: string;
};

export type Annotation = {
    id: number;
    course_id: number;
    cfi_range: string;
    selected_text: string;
    note: string;
    color: 'yellow' | 'green' | 'blue' | 'pink';
    created_at: string;
    updated_at: string;
};

export type InertiaFlash = {
    toast?: unknown;
    toastType?: unknown;
};

export type StandardVersion = {
    id: number;
    standard_id: number;
    version_no: string;
    content_type: 'richtext' | 'pdf';
    file_id?: number | null;
    body_html?: string | null;
    change_note: string;
    status: 'draft' | 'effective' | 'archived';
    effective_at?: string | null;
    created_at: string;
    updated_at: string;
    file?: FileInfo;
};

export type Standard = {
    id: number;
    title: string;
    summary: string;
    category_id?: number | null;
    is_pinned: boolean;
    current_version_id?: number | null;
    created_at: string;
    updated_at: string;
    category?: Category;
    current_version?: StandardVersion;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    page?: number | null;
    active: boolean;
};

export type Paginator<T> = {
    current_page: number;
    data: T[];
    last_page: number;
    per_page: number;
    total: number;
    from?: number | null;
    to?: number | null;
    prev_page_url?: string | null;
    next_page_url?: string | null;
    links?: PaginationLink[];
};

export type SharedProps = {
    name: string;
    auth: {
        user: User | null;
    };
    flash: {
        toast?: unknown;
        toastType?: unknown;
    };
    errors?: Record<string, string>;
};
