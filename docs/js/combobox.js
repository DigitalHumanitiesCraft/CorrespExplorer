// Shared keyboard state of a text field with a suggestion list (ARIA combobox and listbox).
// Used by the catalogue search in the Atlas header (start-catalog.js) and the collection search on the
// Atlas entry (collection-search.js), which each render their own options.

/**
 * @param {HTMLInputElement} input - the field with role="combobox"
 * @param {HTMLElement} list - the element with role="listbox"; its options may sit inside groups
 */
export function createListbox(input, list) {
    let active = -1;
    const optionAt = index => list.querySelectorAll('[role="option"]')[index];
    function setActive(next) {
        optionAt(active)?.setAttribute('aria-selected', 'false');
        active = next;
        if (active < 0) {
            input.removeAttribute('aria-activedescendant');
            return;
        }
        const option = optionAt(active);
        option.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
    }
    return {
        get active() { return active; },
        setActive,
        close() {
            setActive(-1);
            list.hidden = true;
            input.setAttribute('aria-expanded', 'false');
        },
        // Arrow keys cycle through the options; ArrowUp from the field starts at the last one.
        move(key, count) {
            setActive(key === 'ArrowDown' ? (active + 1) % count
                : active < 0 ? count - 1 : (active - 1 + count) % count);
        }
    };
}
