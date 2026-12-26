const repository = {
    owner: 'Unknoun-Boy',
    name: 'iqra-ma3na',
    branch: 'main'
};

const categories = [
    { folder: 'general', label: 'عام', countId: 'count-general' },
    { folder: 'islamic', label: 'إسلامي', countId: 'count-islamic' },
    { folder: 'educational', label: 'تعليمي', countId: 'count-educational' },
    { folder: 'literary', label: 'أدبي', countId: 'count-literary' },
    { folder: 'novels', label: 'روايات', countId: 'count-novels' },
    { folder: 'history', label: 'تاريخ', countId: 'count-history' },
    { folder: 'science', label: 'علوم وتقنية', countId: 'count-science' },
    { folder: 'self-development', label: 'تطوير الذات', countId: 'count-self-development' },
    { folder: 'philosophy', label: 'فلسفة وفكر', countId: 'count-philosophy' },
    { folder: 'language', label: 'لغات', countId: 'count-language' },
    { folder: 'psychology', label: 'علم النفس', countId: 'count-psychology' },
    { folder: 'business', label: 'إدارة واقتصاد', countId: 'count-business' },
    { folder: 'medicine', label: 'طب وصحة', countId: 'count-medicine' },
    { folder: 'law', label: 'قانون وحقوق', countId: 'count-law' },
    { folder: 'politics', label: 'سياسة ومجتمع', countId: 'count-politics' },
    { folder: 'geography', label: 'جغرافيا ورحلات', countId: 'count-geography' },
    { folder: 'biography', label: 'سير وتراجم', countId: 'count-biography' },
    { folder: 'poetry', label: 'شعر وأدب', countId: 'count-poetry' },
    { folder: 'children', label: 'كتب الأطفال', countId: 'count-children' },
    { folder: 'programming', label: 'برمجة وحاسوب', countId: 'count-programming' }
];

const elements = {
    totalBadge: document.getElementById('total-badge'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon'),
    search: document.getElementById('search-input'),
    filters: document.getElementById('category-filters'),
    countAll: document.getElementById('count-all'),
    loading: document.getElementById('loading-state'),
    grid: document.getElementById('books-grid'),
    empty: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyText: document.getElementById('empty-text'),
    modal: document.getElementById('preview-modal'),
    previewTitle: document.getElementById('preview-title'),
    previewOpen: document.getElementById('preview-open'),
    previewDownload: document.getElementById('preview-download'),
    previewFrame: document.getElementById('preview-frame')
};

let books = [];
let selectedCategory = 'الكل';

function initTheme() {
    const saved = localStorage.getItem('iqra-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    elements.themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
    localStorage.setItem('iqra-theme', theme);
}

function getApiUrl(folder) {
    return `https://api.github.com/repos/${repository.owner}/${repository.name}/contents/books/${folder}?ref=${repository.branch}`;
}

function getTitle(fileName) {
    return fileName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
}

function getFilteredBooks() {
    const term = elements.search.value.trim().toLocaleLowerCase('ar');
    return books.filter((book) => {
        const matchesSearch = !term || book.title.toLocaleLowerCase('ar').includes(term);
        const matchesCategory = selectedCategory === 'الكل' || book.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });
}

function updateCounts() {
    elements.countAll.textContent = books.length;
    elements.totalBadge.textContent =
        books.length === 0
            ? 'جاهزة لإضافة الكتب'
            : `${books.length} ${books.length === 1 ? 'كتاب' : 'كتب'}`;

    for (const category of categories) {
        const count = books.filter((b) => b.category === category.label).length;
        const el = document.getElementById(category.countId);
        if (el) el.textContent = count;
    }
}

function openPreview(book) {
    elements.previewTitle.textContent = book.title;
    elements.previewOpen.href = book.url;
    elements.previewDownload.href = book.url;
    elements.previewDownload.download = `${book.title}.pdf`;
    elements.previewFrame.src = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(book.url)}`;
    elements.modal.hidden = false;
    document.body.style.overflow = 'hidden';
}

function closePreview() {
    elements.modal.hidden = true;
    elements.previewFrame.src = '';
    document.body.style.overflow = '';
}

function createBookCard(book) {
    const card = document.createElement('article');
    card.className = 'book-card';

    const header = document.createElement('div');

    const top = document.createElement('div');
    top.className = 'book-top';

    const badge = document.createElement('span');
    badge.className = 'book-badge';
    badge.textContent = book.category;

    const ext = document.createElement('span');
    ext.className = 'book-ext';
    ext.textContent = 'PDF';

    top.append(badge, ext);

    const title = document.createElement('h2');
    title.className = 'book-title';
    title.textContent = book.title;

    header.append(top, title);

    const actions = document.createElement('div');
    actions.className = 'book-actions';

    const readBtn = document.createElement('button');
    readBtn.type = 'button';
    readBtn.className = 'btn btn-primary';
    readBtn.textContent = 'قراءة';
    readBtn.addEventListener('click', () => openPreview(book));

    const downloadLink = document.createElement('a');
    downloadLink.className = 'btn btn-ghost';
    downloadLink.href = book.url;
    downloadLink.target = '_blank';
    downloadLink.rel = 'noopener noreferrer';
    downloadLink.download = `${book.title}.pdf`;
    downloadLink.textContent = 'تحميل';

    actions.append(readBtn, downloadLink);
    card.append(header, actions);
    return card;
}

function renderBooks() {
    const filtered = getFilteredBooks();
    elements.grid.replaceChildren(...filtered.map(createBookCard));

    const hasBooks = filtered.length > 0;
    elements.grid.hidden = !hasBooks;
    elements.empty.hidden = hasBooks;

    if (!hasBooks && books.length > 0) {
        elements.emptyTitle.textContent = 'لا توجد نتائج مطابقة';
        elements.emptyText.textContent = 'جرّب كلمة بحث مختلفة أو اختر قسماً آخر.';
    } else if (!hasBooks) {
        elements.emptyTitle.textContent = 'لا توجد كتب بعد';
        elements.emptyText.innerHTML =
            'ارفع ملفات PDF داخل أحد مجلدات <code>books/</code> على GitHub لتظهر هنا تلقائياً.';
    }
}

async function loadBooks() {
    elements.loading.hidden = false;
    elements.grid.hidden = true;
    elements.empty.hidden = true;

    try {
        const results = await Promise.all(
            categories.map(async (category) => {
                const response = await fetch(getApiUrl(category.folder));
                if (!response.ok) {
                    throw new Error(`GitHub API ${response.status}`);
                }
                const files = await response.json();
                return files
                    .filter((file) => file.type === 'file' && /\.pdf$/i.test(file.name))
                    .map((file) => ({
                        title: getTitle(file.name),
                        category: category.label,
                        url: file.download_url
                    }));
            })
        );

        books = results.flat().sort((a, b) => a.title.localeCompare(b.title, 'ar'));
        updateCounts();
        renderBooks();
    } catch (error) {
        console.error('Failed to load books:', error);
        elements.totalBadge.textContent = 'تعذر الاتصال';
        elements.emptyTitle.textContent = 'تعذر تحميل الكتب';
        elements.emptyText.textContent = 'تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.';
        elements.empty.hidden = false;
    } finally {
        elements.loading.hidden = true;
    }
}

elements.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
});

elements.search.addEventListener('input', renderBooks);

elements.filters.addEventListener('click', (event) => {
    const pill = event.target.closest('.pill');
    if (!pill) return;

    selectedCategory = pill.dataset.category;
    for (const btn of elements.filters.querySelectorAll('.pill')) {
        const isActive = btn === pill;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
    }
    renderBooks();
});

elements.modal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close-modal')) {
        closePreview();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.modal.hidden) {
        closePreview();
    } else if (
        event.key === '/' &&
        document.activeElement !== elements.search &&
        elements.modal.hidden
    ) {
        event.preventDefault();
        elements.search.focus();
    }
});

initTheme();
loadBooks();
