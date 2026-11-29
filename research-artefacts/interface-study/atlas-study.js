const selection = document.querySelector('#summary-count');
const exportMenu = document.querySelector('#export-menu');
function labelExport() {
    const count=selection.dataset.count;
    if (count === undefined) return;
    const label=new Intl.NumberFormat('de').format(Number(count))+' '+(count==='1'?'Nachweis':'Nachweise');
    exportMenu.querySelector('summary').textContent=label+' exportieren';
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
