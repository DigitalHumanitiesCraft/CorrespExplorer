/**
 * @param {HTMLElement} toggle
 * @param {Function} [preferClosed] - whether the current view keeps the filters closed on a wide screen
 * @param {{overlay?: boolean, beforeOpen?: Function}} [options] - overlay: the filters are a menu over
 *   the view at every width and close when the reader turns to something else
 */
export function mountFilterSidebar(toggle, preferClosed = () => false, { overlay = false, beforeOpen } = {}) {
    const sidebar = document.getElementById(toggle.getAttribute('aria-controls'));
    const closeButton = sidebar.querySelector('.filter-sidebar__close');
    const header = toggle.closest('header');
    const result = sidebar.querySelector('.filter-sidebar__result');
    const desktop = window.matchMedia('(min-width: 861px)');
    let opener = toggle;
    let openedByUser = false;

    function setOpen(open, trigger, preferredControl) {
        sidebar.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (trigger) {
            openedByUser = true;
            opener = trigger;
        }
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
        if ((desktop.matches && !overlay) || sidebar.hidden || event.target === toggle || sidebar.contains(event.target)) return;
        // Let Tab continue to the focused control without leaving an overlay over it.
        setOpen(false);
        opener = toggle;
    });

    if (overlay) {
        document.addEventListener('pointerdown', event => {
            if (sidebar.hidden || sidebar.contains(event.target) || toggle.contains(event.target)) return;
            setOpen(false);
            opener = toggle;
        });
    }

    // Atlas wraps its header at different widths, so reserve its measured height in both shells.
    new ResizeObserver(() => {
        sidebar.style.setProperty('--filter-sidebar-clearance', header.offsetHeight + 'px');
    }).observe(header);
    desktop.addEventListener('change', follow);

    function revealToggle() {
        setOpen(desktop.matches && !preferClosed());
        toggle.hidden = false;
    }

    // Until somebody opens or closes the filters, the view decides whether they stand open
    function follow() {
        if (!toggle.hidden && !openedByUser && !sidebar.contains(document.activeElement)) setOpen(desktop.matches && !preferClosed());
    }

    return {
        revealToggle,
        follow,
        openFrom: (trigger, control) => setOpen(true, trigger, control),
        showCount(count) {
            result.textContent = count.toLocaleString('de-DE') + (count === 1 ? ' Brief' : ' Briefe');
        }
    };
}

export function readFilterYears(first, last, bounds, changed) {
    const start = Number.isInteger(first.valueAsNumber) ? first.valueAsNumber : bounds[0];
    const end = Number.isInteger(last.valueAsNumber) ? last.valueAsNumber : bounds[1];
    if (start <= end) return [start, end];
    // Keep the year just entered when the two bounds cross.
    const year = changed === first ? start : end;
    return [year, year];
}
