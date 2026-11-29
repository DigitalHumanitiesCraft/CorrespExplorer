const chooser = document.querySelector('#cmif');
const area = document.querySelector('.drop-area');
const status = document.querySelector('#upload-status');
const views = document.querySelector('#atlas-views');
const message = document.querySelector('#message');
const action = document.querySelector('#choose-files');
action.addEventListener('click', () => chooser.click());
chooser.addEventListener('change', () => { status.textContent = 'Dateien werden gelesen …'; }, {capture:true});
area.addEventListener('dragover', event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    area.toggleAttribute('data-drag', true);
});
area.addEventListener('dragleave', event => {
    if (!area.contains(event.relatedTarget)) area.removeAttribute('data-drag');
});
area.addEventListener('drop', event => {
    event.preventDefault();
    area.removeAttribute('data-drag');
    if (!event.dataTransfer.files.length) return;
    chooser.files = event.dataTransfer.files;
    chooser.dispatchEvent(new Event('change', {bubbles:true}));
});
new MutationObserver(() => {
    if (!message.hidden && message.textContent) status.textContent = message.textContent;
}).observe(message, {attributes:true, childList:true, subtree:true, characterData:true});
function updateEntry() {
    const show = views.hidden;
    const changed = document.body.classList.contains('upload-entry') !== show;
    document.body.classList.toggle('upload-entry', show);
    document.title = show ? 'CorrespExplorer' : 'CorrespExplorer – Atlas';
    if (changed && !show) document.querySelector('#main-content').focus();
}
new MutationObserver(updateEntry).observe(views,{attributes:true,attributeFilter:['hidden']});
updateEntry();
