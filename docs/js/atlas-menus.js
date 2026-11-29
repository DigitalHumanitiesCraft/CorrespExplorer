// Disclosure menus of the Atlas toolbar (views, collection, export, point export).
// They are overlays over the figure, so one is open at a time and each closes when the pointer or
// the keyboard focus leaves it. Escape closes the menu itself, returns focus to its summary and
// stops there, so a menu inside the point popover does not close the popover as well.
// Introduced on 2026-11-29 after the 30-reviewer review (knowledge/testing.md).

/**
 * Wire the shared behaviour of the given <details> menus.
 * @param {HTMLDetailsElement[]} menus
 */
export function initDisclosureMenus(menus) {
    // WebKit moves focus to the surrounding <main> when a menu button is clicked, so focus leaving
    // a menu only closes it for keyboard use; pointer use is handled by the outside-click rule.
    let pointerPressed = false;
    document.addEventListener('pointerdown', () => { pointerPressed = true; }, true);
    document.addEventListener('pointerup', () => setTimeout(() => { pointerPressed = false; }), true);
    document.addEventListener('pointerdown', event => {
        for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    for (const menu of menus) {
        menu.addEventListener('toggle', () => {
            if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
        });
        // A null relatedTarget (native select popup, window switch) keeps the menu open.
        menu.addEventListener('focusout', event => {
            if (!pointerPressed && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
        });
        menu.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !menu.open) return;
            event.preventDefault();
            event.stopPropagation();
            menu.open = false;
            menu.querySelector('summary').focus({ preventScroll: true });
        });
    }
}
