// Menus of the explorer: a button opens a short list over the page (header, scope of the network).
// The popover element brings toggling, one open menu at a time, closing by Escape or a press
// outside, and the return of focus. This module adds the place under the button and the arrow keys.

/**
 * @param {HTMLButtonElement} button - carries popovertarget for the menu
 * @param {HTMLElement} menu - element with the popover attribute
 */
export function initViewMenu(button, menu) {
    const items = () => [...menu.querySelectorAll('.view-menu__item:not(.hidden)')];
    const close = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };

    menu.addEventListener('beforetoggle', event => {
        if (event.newState !== 'open') return;
        // WebKit leaves a pressed button without focus; the arrow keys and Escape start from it
        button.focus({ preventScroll: true });
        const box = button.getBoundingClientRect();
        menu.style.setProperty('--menu-x', `${Math.round(box.left)}px`);
        menu.style.setProperty('--menu-y', `${Math.round(box.bottom)}px`);
    });
    // The menu stands at a fixed place, so it closes when the page moves its button away
    window.addEventListener('scroll', event => { if (!menu.contains(event.target)) close(); }, { capture: true, passive: true });
    window.addEventListener('resize', close);
    window.addEventListener('popstate', close);
    // Also when the entry opens in another tab
    menu.addEventListener('click', event => { if (event.target.closest('.view-menu__item')) close(); });

    button.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown') return;
        event.preventDefault();
        if (!menu.matches(':popover-open')) button.click();
        items()[0]?.focus();
    });
    menu.addEventListener('keydown', event => {
        // An entry is a link for a public dataset and a button otherwise, Space chooses either
        if (event.key === ' ' && event.target.matches('a.view-menu__item')) {
            event.preventDefault();
            event.target.click();
            return;
        }
        const all = items();
        const at = all.indexOf(document.activeElement);
        const target = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[event.key];
        if (target === undefined || !all.length) return;
        event.preventDefault();
        all[(target + all.length) % all.length].focus();
    });
    // Tab past either end leaves the menu. A null target (window switch) keeps it open.
    [button, menu].forEach(part => part.addEventListener('focusout', event => {
        const next = event.relatedTarget;
        if (next && next !== button && !menu.contains(next)) close();
    }));
}
