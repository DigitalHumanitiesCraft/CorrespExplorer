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
function mirrorMessage() {
    if (!message.hidden && message.textContent) status.textContent = message.textContent;
}
new MutationObserver(mirrorMessage).observe(message, {attributes:true, childList:true, subtree:true, characterData:true});
// atlas.js may report synchronously before this module runs, e.g. after reloading an import.
mirrorMessage();
function updateEntry() {
    const show = views.hidden;
    const changed = document.body.classList.contains('upload-entry') !== show;
    document.body.classList.toggle('upload-entry', show);
    document.querySelector('.workbench-skip').href = show ? '#upload-home' : '#main-content';
    document.title = show ? 'CorrespExplorer' : 'CorrespExplorer – Atlas';
    if (changed && !show && document.activeElement !== document.body) {
        document.querySelector('#main-content').focus({ preventScroll: true });
    }
}
new MutationObserver(updateEntry).observe(views,{attributes:true,attributeFilter:['hidden']});
updateEntry();

const selection = document.querySelector('#summary-count');
const exportMenu = document.querySelector('#export-menu');
function labelExport() {
    const count=selection.dataset.count;
    if (count === undefined) return;
    const label=new Intl.NumberFormat('de').format(Number(count))+' '+(count==='1'?'Nachweis':'Nachweise');
    const exportLabel = exportMenu.querySelector('summary .atlas-control-text, summary:not(:has(svg))');
    if (exportLabel) exportLabel.textContent = 'Exportieren';
    for(const [id,format] of [['csv','CSV'],['json','JSON']]) document.getElementById(id).textContent=label+' als '+format;
}
new MutationObserver(labelExport).observe(selection,{attributes:true,attributeFilter:['data-count']});
labelExport();
document.querySelector('.study-head .import').addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const control = document.body.classList.contains('upload-entry') ? 'choose-files' : 'open-import';
    document.getElementById(control).click();
});
