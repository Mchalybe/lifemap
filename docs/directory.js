(() => {
 const get=id=>document.getElementById(id);
 const query=get('query'),preview=document.querySelector('dialog');
 const clean=text=>text.normalize('NFKC').toLowerCase().replace(/[\s·・()_-]/g,'');
 const groups=[...document.querySelectorAll('main section')].map(section=>{
  const link=document.querySelector('nav a[href="#'+section.id+'"]');
  const items=[...section.querySelectorAll('li')].map(item=>{
   const destination=item.querySelector('a.destination');
   const key=clean(item.dataset.title+item.dataset.desc+destination.textContent);
   if(typeof preview.showModal==='function'){
    const button=document.createElement('button');
    button.type='button';button.textContent='미리보기';
    button.setAttribute('aria-label',destination.textContent+' 미리보기');
    button.setAttribute('aria-haspopup','dialog');
    button.onclick=()=>{
     get('previewImage').src=item.dataset.image;
     get('previewName').textContent=item.dataset.title;
     get('previewDesc').textContent=item.dataset.desc;
     get('openGuide').href=destination.href;
     const source=item.querySelector('small')?.cloneNode(true);
     get('previewSource').replaceChildren();
     if(source){
      source.hidden=false;
      source.querySelector('a').target='_blank';
      source.querySelector('a').rel='noopener noreferrer';
      get('previewSource').append(source);
     }
     preview.showModal();preview.scrollTop=0;
    };
    item.append(button);
   }
   return {item,key};
  });
  return {section,link,items};
 });
 function filter(){
  const terms=query.value.trim().split(/\s+/).map(clean).filter(Boolean);
  let total=0;
  for(const {section,link,items} of groups){
   let n=0;
   for(const {item,key} of items){
    item.hidden=!terms.every(t=>key.includes(t));
    if(!item.hidden)n++;
   }
   section.hidden=link.hidden=!n;
   link.querySelector('b').textContent=n;
   total+=n;
  }
  get('featured').hidden=!!terms.length;
  get('reset').disabled=!query.value;
  get('found').textContent=total?(terms.length?'검색 결과 ':'전체 가이드 ')+total+'개':
   '일치하는 가이드가 없어요. 도시명이나 역 이름을 짧게 입력해 보세요.';
 }
 get('lookup').hidden=false;
 query.oninput=filter;
 get('reset').onclick=()=>{query.value='';filter();query.focus()};
 filter();
})();
