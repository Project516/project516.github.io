// Blog post manifest: newest first. Update when adding new posts.
const BLOG_POSTS = [
    { slug: '09172026', title: 'project516\'s iOS Sideloading Overview'},
    { slug: '05292026', title: 'retroview: 17,000 downloads!' },
    { slug: '04222026', title: 'retroview' },
    { slug: '02212026', title: 'Switching to SideStore' },
    { slug: '12212025', title: 'Happy Holidays!' },
    { slug: '11092025', title: 'Adnauseam' },
    { slug: '10282025', title: 'Fedora 43 released!' },
    { slug: '09302025', title: 'Minecraft 1.21.9' },
    { slug: '09292025', title: 'iOS Sideloading' },
    { slug: '08122025', title: 'My current browser!' },
    { slug: '03212025', title: 'Hello!' },
    { slug: '01252025', title: 'Switching to Firefox!' },
    { slug: '01202025', title: 'Super Mario 64 Hack Of The Year' },
    { slug: '01172025', title: 'Switch 2 got announced!' },
    { slug: '01012025', title: "Its 2025!!!" },
    { slug: '12312024', title: '1st Blog!' }
];

document.addEventListener('DOMContentLoaded', function () {

    const yearElement = document.getElementById('year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    if (window.location.pathname.match(/\/projects(\.html)?$/)) {
        loadProjects();

        // Name only the clicked tile, so it grows into the project page's header
        const tiles = document.querySelectorAll('.featured-card');
        tiles.forEach(tile => tile.addEventListener('click', () => {
            tiles.forEach(other => { other.style.viewTransitionName = other === tile ? 'room' : ''; });
        }));
    }

    // Older and newer links on blog posts
    const slug = window.location.pathname.match(/\/blogs\/(\d{8})(?:\.html)?$/)?.[1];
    const idx = BLOG_POSTS.findIndex(post => post.slug === slug);
    if (idx !== -1) {
        const postNav = document.createElement('nav');
        postNav.className = 'post-nav';
        postNav.setAttribute('aria-label', 'Posts');
        [['older', 'Older post', BLOG_POSTS[idx + 1]], ['newer', 'Newer post', BLOG_POSTS[idx - 1]]].forEach(([kind, label, post]) => {
            if (!post) return;
            const link = document.createElement('a');
            link.href = '/blogs/' + post.slug + '.html';
            link.className = 'post-nav-' + kind;
            const title = document.createElement('b');
            title.textContent = post.title;
            link.append(label, title);
            postNav.appendChild(link);
        });
        document.querySelector('main').appendChild(postNav);
    }

    // Blog search filter
    const searchInput = document.getElementById('blog-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.toLowerCase().trim();
            document.querySelectorAll('article').forEach(article => {
                const text = article.querySelector('h3').textContent + ' ' + article.querySelector('.article-excerpt').textContent;
                article.hidden = !text.toLowerCase().includes(query);
            });
            document.querySelectorAll('.year').forEach(year => {
                year.hidden = !year.querySelector('article:not([hidden])');
            });
            document.getElementById('blog-no-results').hidden = !!document.querySelector('article:not([hidden])');
        });
    }
});

async function loadProjects() {
    const reposContainer = document.getElementById('github-repos');
    if (!reposContainer) return;

    const status = document.createElement('p');
    status.className = 'repo-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Loading projects from GitHub...';
    reposContainer.appendChild(status);

    try {
        const CACHE_KEY = 'p516_repos';
        const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

        let repos = null;

        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                const { data, ts } = JSON.parse(cached);
                if (Date.now() - ts < CACHE_TTL) {
                    repos = data;
                }
            }
        } catch (_) {
            // localStorage unavailable; will fetch fresh
        }

        if (!repos) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);

            let response;
            try {
                response = await fetch('https://api.github.com/users/Project516/repos?sort=updated&per_page=100', {
                    signal: controller.signal
                });
            } finally {
                clearTimeout(timeout);
            }

            if (!response.ok) {
                throw new Error(`Could not load projects (HTTP ${response.status})`);
            }

            repos = await response.json();

            try {
                localStorage.setItem(CACHE_KEY, JSON.stringify({ data: repos, ts: Date.now() }));
            } catch (_) {
                // localStorage write failed; continue without caching
            }
        }

        // Notable projects have a card and a page of their own above, so they
        // do not repeat down here. The card markup is the only list to update.
        const pinned = new Set(
            [...document.querySelectorAll('.featured-card[data-repo]')]
                .map(card => card.dataset.repo.toLowerCase())
        );
        const hidden = new Set(['project516/spectrumstrategy-flutter-archive']);
        repos = repos.filter(repo => {
            const name = repo.full_name.toLowerCase();
            return !pinned.has(name) && !hidden.has(name);
        });

        if (repos.length === 0) {
            status.textContent = 'No public repositories found.';
            return;
        }

        const list = document.createElement('div');
        list.className = 'repo-list';
        repos.forEach(repo => {
            const item = document.createElement('div');
            item.className = 'repo';

            const h3 = document.createElement('h3');
            const link = document.createElement('a');
            link.href = repo.html_url;
            link.textContent = repo.name;
            h3.appendChild(link);

            const description = document.createElement('p');
            description.textContent = repo.description || 'No description available.';

            const updated = new Date(repo.updated_at).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
            });
            const meta = document.createElement('p');
            meta.className = 'repo-meta';
            meta.textContent = [
                repo.language,
                repo.stargazers_count && '★ ' + repo.stargazers_count,
                'updated ' + updated
            ].filter(Boolean).join(', ');

            item.append(h3, description, meta);
            list.appendChild(item);
        });
        status.remove();
        reposContainer.appendChild(list);
    } catch (error) {
        console.error('Failed to load projects:', error);
        const link = document.createElement('a');
        link.href = 'https://github.com/Project516';
        link.textContent = 'See the repositories on GitHub';
        status.replaceChildren('The list did not load. ', link, '.');
    }
}
