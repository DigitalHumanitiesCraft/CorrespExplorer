import { foldText, searchableText } from './utils.js';

/**
 * Adds a search field that narrows a native topic select without replacing it.
 * @param {HTMLSelectElement} select
 * @returns {() => void} Removes the enhancement and restores every option.
 */
export function mountAtlasTopicPicker(select) {
    if (!(select instanceof HTMLSelectElement)) return () => {};

    const picker = document.createElement('div');
    picker.className = 'atlas-topic-picker';
    const label = document.createElement('label');
    const search = document.createElement('input');
    search.type = 'search';
    search.autocomplete = 'off';
    search.placeholder = 'Thema eingeben';
    search.setAttribute('aria-controls', select.id);
    label.htmlFor = `${select.id}-search`;
    label.textContent = 'Themen durchsuchen';
    search.id = `${select.id}-search`;
    const status = document.createElement('span');
    status.className = 'atlas-topic-picker__status';
    status.setAttribute('role', 'status');
    status.hidden = true;
    picker.append(label, search, status);
    select.before(picker);

    const apply = () => {
        const term = foldText(search.value.trim());
        let matches = 0;
        let topics = 0;
        for (const option of select.options) {
            if (!option.value) {
                option.hidden = false;
                continue;
            }
            topics += 1;
            const found = !term || searchableText(`${option.textContent} ${option.value}`).includes(term);
            if (found) matches += 1;
            option.hidden = !found && option.value !== select.value;
        }
        status.hidden = !term;
        status.textContent = term
            ? `${matches} ${matches === 1 ? 'Thema' : 'Themen'} gefunden`
            : `${topics} ${topics === 1 ? 'Thema' : 'Themen'} verfügbar`;
    };

    const chooseUniqueMatch = event => {
        if (event.key !== 'Enter') return;
        const term = foldText(search.value.trim());
        if (!term) return;
        const matches = [...select.options].filter(option => option.value
            && searchableText(`${option.textContent} ${option.value}`).includes(term));
        if (matches.length !== 1) return;
        select.value = matches[0].value;
        select.dispatchEvent(new Event('change', {bubbles:true}));
        apply();
    };

    search.addEventListener('input', apply);
    search.addEventListener('keydown', chooseUniqueMatch);
    select.addEventListener('change', apply);
    const observer = new MutationObserver(apply);
    observer.observe(select, {childList:true});
    apply();

    return () => {
        observer.disconnect();
        search.removeEventListener('input', apply);
        search.removeEventListener('keydown', chooseUniqueMatch);
        select.removeEventListener('change', apply);
        for (const option of select.options) option.hidden = false;
        picker.remove();
    };
}
