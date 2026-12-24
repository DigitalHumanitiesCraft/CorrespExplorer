/**
 * The filters are a menu over the view and close when the reader turns to something else.
 * @param {HTMLElement} toggle
 * @param {Function} [beforeOpen]
 */
export function mountFilterSidebar(toggle, beforeOpen) {
    const sidebar = document.getElementById(toggle.getAttribute('aria-controls'));
    const closeButton = sidebar.querySelector('.filter-sidebar__close');
    const header = toggle.closest('header');
    const result = sidebar.querySelector('.filter-sidebar__result');
    let opener = toggle;

    function setOpen(open, trigger, preferredControl) {
        sidebar.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (trigger) opener = trigger;
        if (open && trigger) {
            const first = preferredControl || Array.from(sidebar.querySelectorAll('.filter-sidebar__fields :is(input, select, summary)'))
                .find(control => !control.disabled && control.getClientRects().length);
            (first || closeButton).focus();
        }
        if (!open && trigger) {
            (opener.getClientRects().length ? opener : toggle).focus({ preventScroll: true });
        }
    }

    function close() {
        setOpen(false, opener);
        opener = toggle;
    }

    toggle.addEventListener('click', () => {
        if (sidebar.hidden) {
            beforeOpen?.();
            setOpen(true, toggle);
        }
        else {
            opener = toggle;
            close();
        }
    });
    closeButton.addEventListener('click', close);
    function escape(event) {
        if (event.key !== 'Escape' || event.defaultPrevented || sidebar.hidden) return;
        event.preventDefault();
        event.stopPropagation();
        close();
    }
    sidebar.addEventListener('keydown', escape);
    toggle.addEventListener('keydown', escape);
    document.addEventListener('focusin', event => {
        if (sidebar.hidden || event.target === toggle || sidebar.contains(event.target)) return;
        // Let Tab continue to the focused control without leaving an overlay over it.
        setOpen(false);
        opener = toggle;
    });

    document.addEventListener('pointerdown', event => {
        if (sidebar.hidden || sidebar.contains(event.target) || toggle.contains(event.target)) return;
        setOpen(false);
        opener = toggle;
    });

    // The header wraps at narrow widths, so reserve its measured height
    new ResizeObserver(() => {
        sidebar.style.setProperty('--filter-sidebar-clearance', header.offsetHeight + 'px');
    }).observe(header);

    function revealToggle() {
        setOpen(false);
        toggle.hidden = false;
    }

    return {
        revealToggle,
        openFrom: (trigger, control) => setOpen(true, trigger, control),
        showCount(count) {
            result.textContent = count.toLocaleString('de-DE') + (count === 1 ? ' Brief' : ' Briefe');
        }
    };
}

export function readFilterYears(first, last, bounds, changed) {
    // A year outside the holding limits nothing, as an empty field; the fields then show the bounds
    const within = (field, fallback) => {
        const year = field.valueAsNumber;
        return Number.isInteger(year) && year >= bounds[0] && year <= bounds[1] ? year : fallback;
    };
    const start = within(first, bounds[0]);
    const end = within(last, bounds[1]);
    if (start <= end) return [start, end];
    // Keep the year just entered when the two bounds cross.
    const year = changed === first ? start : end;
    return [year, year];
}
