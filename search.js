// Site search. Runs in the browser over search-index.json (built by tools/build_search.py).
(() => {
    const GROUPS = ['Pages', 'Videos', 'Urja Watch', 'Blog'];
    const SHOWN = 5;
    const actions = document.querySelector('.header-actions');
    if (!actions || !window.HTMLDialogElement) return;

    const make = (tag, props, ...children) => {
        const node = Object.assign(document.createElement(tag), props);
        node.append(...children);
        return node;
    };

    const open = make('button', { type: 'button', className: 'search-open', title: 'Search (press /)' });
    open.setAttribute('aria-label', 'Search the website');
    open.innerHTML = '<i class="fas fa-search" aria-hidden="true"></i>';
    actions.prepend(open);

    const input = make('input', { type: 'search', placeholder: 'Search pages, videos, Urja Watch, blog', autocomplete: 'off' });
    input.setAttribute('aria-label', 'Search the website');
    const close = make('button', { type: 'button', className: 'search-close', textContent: 'Close' });
    const status = make('p', { className: 'search-status' });
    status.setAttribute('role', 'status');
    const results = make('div', { className: 'search-results' });
    const dialog = make('dialog', { className: 'search-dialog' },
        make('div', { className: 'search-bar' }, input, close), status, results);
    dialog.setAttribute('aria-label', 'Search the website');
    document.body.append(dialog);

    let index = null;
    let loading = null;
    const load = () => loading || (loading = fetch('search-index.json')
        .then(reply => reply.ok ? reply.json() : Promise.reject(reply.status))
        .then(data => {
            index = data.map(entry => ({ ...entry, title: entry.t.toLowerCase(), text: entry.x.toLowerCase() }));
            search();
        })
        .catch(() => {
            loading = null;
            status.textContent = 'Search could not load. Check your connection and type again.';
        }));

    // Text with the searched words marked, built from text nodes only
    const marked = (text, words) => {
        const pattern = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        return text.split(new RegExp('(' + pattern + ')', 'i'))
            .map((part, i) => i % 2 ? make('mark', { textContent: part }) : part);
    };

    const snippet = (entry, words) => {
        const at = words.map(word => entry.text.indexOf(word)).filter(i => i >= 0).sort((a, b) => a - b)[0] || 0;
        const start = Math.max(0, at - 50);
        return (start ? '…' : '') + entry.x.slice(start, start + 160) + (entry.x.length > start + 160 ? '…' : '');
    };

    const link = (entry, words) => make('a', { href: entry.u },
        make('strong', {}, ...marked(entry.t, words)),
        make('span', {}, ...marked(snippet(entry, words), words)));

    function search() {
        const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
        results.replaceChildren();
        if (input.value.trim().length < 2) {
            status.textContent = 'Type at least two letters.';
            return;
        }
        if (!index) {
            status.textContent = 'Loading…';
            load();
            return;
        }
        // Every word must appear; matches in the title come first
        const found = index
            .filter(entry => words.every(word => entry.title.includes(word) || entry.text.includes(word)))
            .map(entry => ({
                entry,
                score: words.reduce((sum, word) => sum + (entry.title.includes(word) ? 10 : 0)
                    + Math.min(entry.text.split(word).length - 1, 5), 0)
            }))
            .sort((a, b) => b.score - a.score);
        status.textContent = found.length
            ? found.length + (found.length === 1 ? ' result' : ' results')
            : 'Nothing found. Try a shorter or different word.';

        GROUPS.forEach(group => {
            const matches = found.filter(match => match.entry.k === group);
            if (!matches.length) return;
            const section = make('section', {}, make('h2', { textContent: group + ' (' + matches.length + ')' }),
                ...matches.slice(0, SHOWN).map(match => link(match.entry, words)));
            if (matches.length > SHOWN) {
                const more = make('button', { type: 'button', className: 'search-more', textContent: 'Show all ' + matches.length });
                more.addEventListener('click', () => {
                    more.replaceWith(...matches.slice(SHOWN).map(match => link(match.entry, words)));
                });
                section.append(more);
            }
            results.append(section);
        });
    }

    const show = () => {
        if (dialog.open) return;
        dialog.showModal();
        input.focus();
        load();
        search();
    };

    open.addEventListener('click', show);
    close.addEventListener('click', () => dialog.close());
    input.addEventListener('input', search);

    // Browsers use the first Escape to clear a search box; close straight away instead
    input.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        dialog.close();
    });
    // A click on the backdrop, or on a result leading to this same page, closes the box
    dialog.addEventListener('click', event => {
        if (event.target === dialog || event.target.closest('a')) dialog.close();
    });
    document.addEventListener('keydown', event => {
        if (event.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) && !event.target.isContentEditable) {
            event.preventDefault();
            show();
        }
    });

    // Arriving from a result: scroll to the video, newsletter issue or member and outline it
    const find = new URLSearchParams(location.search).get('find');
    if (find) {
        const reveal = () => {
            const quoted = CSS.escape(find);
            const member = Array.from(document.querySelectorAll('.president-info'))
                .find(card => card.querySelector('h2')?.textContent.trim() === find);
            const target = document.querySelector('[data-video="' + quoted + '"]')?.closest('.video-card')
                || document.querySelector('a[href="' + quoted + '"]')?.closest('.uw-card')
                || member?.closest('.president-card') || member;
            if (!target) return;
            target.classList.add('search-found');
            target.scrollIntoView({ block: 'center' });
        };
        // At once, then again when pictures have loaded and may have moved the target
        reveal();
        window.addEventListener('load', reveal);
    }
})();
