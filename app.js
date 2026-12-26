const repository = {
    owner: 'Unknoun-Boy',
    name: 'iqra-ma3na',
    branch: 'main'
};

const categories = window.LIBRARY_CATEGORIES || [];
const categoryByFolder = new Map(categories.map((c) => [c.folder, c]));

const elements = {
    totalBadge: document.getElementById('total-badge'),
    categoriesTotal: document.getElementById('categories-total'),
    openCategories: document.getElementById('open-categories'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon'),
    search: document.getElementById('search-input'),
    filters: document.getElementById('category-filters'),
    loading: document.getElementById('loading-state'),
    grid: document.getElementById('books-grid'),
    empty: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyText: document.getElementById('empty-text'),
    catsModal: document.getElementById('categories-modal'),
    catsSearch: document.getElementById('category-search'),
    catsGroups: document.getElementById('categories-groups'),
    modal: document.getElementById('preview-modal'),
    previewTitle: document.getElementById('preview-title'),
    previewOpen: document.getElementById('preview-open'),
    previewDownload: document.getElementById('preview-download'),
    previewFrame: document.getElementById('preview-frame')
};

let books = [];
let selectedFolder = 'all';
let countsByFolder = new Map();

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

function getTitle(fileName) {
    return fileName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
}

function getRawUrl(path) {
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    return `https://raw.githubusercontent.com/${repository.owner}/${repository.name}/${repository.branch}/${encodedPath}`;
}

function getFilteredBooks() {
    const term = elements.search.value.trim().toLocaleLowerCase('ar');
    return books.filter((book) => {
        const matchesCategory = selectedFolder === 'all' || book.folder === selectedFolder;
        const matchesSearch =
            !term ||
            book.title.toLocaleLowerCase('ar').includes(term) ||
            book.category.toLocaleLowerCase('ar').includes(term);
        return matchesCategory && matchesSearch;
    });
}

function computeCounts() {
    countsByFolder = new Map();
    for (const book of books) {
        countsByFolder.set(book.folder, (countsByFolder.get(book.folder) || 0) + 1);
    }

    elements.categoriesTotal.textContent = categories.length;
    elements.totalBadge.textContent =
        books.length === 0
            ? `${categories.length} قسماً جاهزاً`
            : `${books.length} ${books.length === 1 ? 'كتاب' : 'كتب'} · ${categories.length} قسماً`;
}

function createPill(folder, label, count) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pill${selectedFolder === folder ? ' active' : ''}`;
    btn.dataset.folder = folder;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(selectedFolder === folder));

    const text = document.createTextNode(`${label} `);
    const badge = document.createElement('span');
    badge.className = 'pill-count';
    badge.textContent = count;

    btn.append(text, badge);
    return btn;
}

function renderFilterBar() {
    const items = [createPill('all', 'الكل', books.length)];

    // Show currently selected category if not 'all'
    const featured = [];
    if (selectedFolder !== 'all') {
        featured.push(selectedFolder);
    }

    // Add categories that actually have books
    const populated = [...countsByFolder.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([folder]) => folder);

    for (const folder of populated) {
        if (!featured.includes(folder)) featured.push(folder);
        if (featured.length >= 10) break;
    }

    // If few books exist yet, show a few quick starter categories
    const defaults = ['general', 'islamic', 'novels', 'educational', 'history', 'science', 'programming', 'self-development'];
    for (const folder of defaults) {
        if (featured.length >= 8) break;
        if (!featured.includes(folder)) featured.push(folder);
    }

    for (const folder of featured) {
        const cat = categoryByFolder.get(folder);
        const label = cat ? cat.label : folder;
        items.push(createPill(folder, label, countsByFolder.get(folder) || 0));
    }

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'pill pill-more';
    moreBtn.textContent = `كل الأقسام (${categories.length})`;
    moreBtn.addEventListener('click', openCategoriesModal);
    items.push(moreBtn);

    elements.filters.replaceChildren(...items);
}

function renderCategoriesModal() {
    const term = elements.catsSearch.value.trim().toLocaleLowerCase('ar');
    const grouped = new Map();

    for (const cat of categories) {
        if (
            term &&
            !cat.label.toLocaleLowerCase('ar').includes(term) &&
            !cat.group.toLocaleLowerCase('ar').includes(term) &&
            !cat.folder.toLowerCase().includes(term)
        ) {
            continue;
        }
        if (!grouped.has(cat.group)) grouped.set(cat.group, []);
        grouped.get(cat.group).push(cat);
    }

    if (grouped.size === 0) {
        const empty = document.createElement('p');
        empty.className = 'cats-empty';
        empty.textContent = 'لا يوجد قسم مطابق للبحث.';
        elements.catsGroups.replaceChildren(empty);
        return;
    }

    const sections = [];
    for (const [groupName, cats] of grouped.entries()) {
        const section = document.createElement('div');
        section.className = 'cat-group';

        const heading = document.createElement('h3');
        heading.className = 'cat-group-title';
        heading.textContent = `${groupName} (${cats.length})`;

        const list = document.createElement('div');
        list.className = 'cat-group-list';

        for (const cat of cats) {
            const btn = createPill(cat.folder, cat.label, countsByFolder.get(cat.folder) || 0);
            btn.addEventListener('click', () => {
                selectCategory(cat.folder);
                closeCategoriesModal();
            });
            list.append(btn);
        }

        section.append(heading, list);
        sections.push(section);
    }

    elements.catsGroups.replaceChildren(...sections);
}

function selectCategory(folder) {
    selectedFolder = folder;
    renderFilterBar();
    renderBooks();
}

function openCategoriesModal() {
    elements.catsSearch.value = '';
    renderCategoriesModal();
    elements.catsModal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => elements.catsSearch.focus(), 50);
}

function closeCategoriesModal() {
    elements.catsModal.hidden = true;
    document.body.style.overflow = '';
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
        // Single Git Trees API request for all books across 100+ categories
        const url = `https://api.github.com/repos/${repository.owner}/${repository.name}/git/trees/${repository.branch}?recursive=1`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`GitHub API ${response.status}`);
        }

        const data = await response.json();
        const tree = Array.isArray(data.tree) ? data.tree : [];

        books = tree
            .filter((item) => item.type === 'blob' && /^books\/[^/]+\/.+\.pdf$/i.test(item.path))
            .map((item) => {
                const parts = item.path.split('/');
                const folder = parts[1];
                const fileName = parts[parts.length - 1];
                const cat = categoryByFolder.get(folder);
                return {
                    title: getTitle(fileName),
                    folder,
                    category: cat ? cat.label : folder,
                    url: getRawUrl(item.path)
                };
            })
            .sort((a, b) => a.title.localeCompare(b.title, 'ar'));

        computeCounts();
        renderFilterBar();
        renderBooks();
    } catch (error) {
        console.error('Failed to load books:', error);
        elements.categoriesTotal.textContent = categories.length;
        elements.totalBadge.textContent = 'تعذر الاتصال';
        elements.emptyTitle.textContent = 'تعذر تحميل الكتب';
        elements.emptyText.textContent = 'تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.';
        elements.empty.hidden = false;
        renderFilterBar();
    } finally {
        elements.loading.hidden = true;
    }
}

elements.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
});

elements.search.addEventListener('input', renderBooks);
elements.openCategories.addEventListener('click', openCategoriesModal);
elements.catsSearch.addEventListener('input', renderCategoriesModal);

elements.filters.addEventListener('click', (event) => {
    const pill = event.target.closest('.pill[data-folder]');
    if (!pill) return;
    selectCategory(pill.dataset.folder);
});

elements.modal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close-modal')) closePreview();
});

elements.catsModal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close-categories')) closeCategoriesModal();
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        if (!elements.modal.hidden) closePreview();
        if (!elements.catsModal.hidden) closeCategoriesModal();
    } else if (
        event.key === '/' &&
        document.activeElement !== elements.search &&
        document.activeElement !== elements.catsSearch &&
        elements.modal.hidden &&
        elements.catsModal.hidden
    ) {
        event.preventDefault();
        elements.search.focus();
    }
});

initTheme();
loadBooks();
