const projectPages = [
    ['Über CorrespExplorer', 'about.html'],
    ['Quellen und Lizenzen', 'about.html#quellen'],
    ['Quellcode', 'https://github.com/DigitalHumanitiesCraft/CorrespExplorer']
];

for (const slot of document.querySelectorAll('[data-project-links]')) {
    const nav = document.createElement('nav');
    nav.className = 'public-project-links';
    nav.setAttribute('aria-label', 'Projekt');
    for (const [label, href] of projectPages) {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        if (href === 'about.html') {
            link.textContent = 'Über';
            const name = document.createElement('span');
            name.className = 'public-link-name';
            name.textContent = ' CorrespExplorer';
            link.append(name);
            link.setAttribute('aria-label', label);
            if (location.pathname.endsWith('/about.html')) link.setAttribute('aria-current', 'page');
        }
        nav.append(link);
    }
    slot.replaceChildren(nav);
}
