(() => {
 const $=id=>document.getElementById(id),photos=new Map(),previews=new Map(),cards=new Map();let queue=Promise.resolve();
 const loadImage=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Не удалось загрузить изображение'));image.src=src});
 const paper=loadImage(window.PAPER);
 const ready=Promise.all([document.fonts.load('900 70px Druk'),document.fonts.load('400 34px Onest'),document.fonts.ready]);
 const surface=document.createElement('canvas');surface.width=surface.height=1024;let glass;
 try{glass=new GlassSphere(surface)}catch(error){console.warn('Используется запасной способ отображения шара',error)}
 function portrait(person){if(!photos.has(person.id))photos.set(person.id,new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='portraits/'+person.id+'.js';s.onload=()=>loadImage(window.GIFT_PHOTOS[person.id]).then(resolve,reject);s.onerror=()=>{photos.delete(person.id);reject(Error('Не удалось загрузить фото'))};document.head.append(s)}));return photos.get(person.id)}
 function typeset(text){return text.replace(/(?<![\p{L}\p{N}_])(а|и|но|да|или|либо|что|чтобы|чтоб|как|когда|если|хотя|чем|в|во|на|с|со|к|ко|у|о|об|обо|от|ото|до|за|из|изо|по|под|подо|над|надо|для|без|безо|при|про|перед|передо|через|между|ради|не|ни|я|ты|мы|вы|он|она|оно|они)[ \t\u00a0]+(?=\S)/giu,'$1\u00a0').replace(/ —/g,'\u00a0—')}
 function wrap(ctx,text,width){const lines=[];let line='';for(const word of typeset(text).split(' ')){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>width){lines.push(line);line=word}else line=candidate}if(line)lines.push(line);return lines}
 async function render(person){
 await ready;const [photo,sheet]=await Promise.all([portrait(person),paper]);
 const c=document.createElement('canvas');c.width=1080;c.height=1600;const x=c.getContext('2d');
 // The canvas remains transparent outside the gift silhouette.
 const metal=x.createLinearGradient(482,0,598,0);['#66766a','#dce5d8','#748377','#edf2e8','#859588','#d7e0d1','#64776b'].forEach((color,i)=>metal.addColorStop(i/6,color));
 x.fillStyle=metal;x.beginPath();x.roundRect(482,77,116,76,[18,18,3,3]);x.fill();
 x.strokeStyle='#c2cec1';x.lineWidth=5;x.beginPath();x.ellipse(540,50,28,37,0,0,Math.PI*2);x.stroke();
 if(glass){glass.texture(1,photo);glass.draw(Math.PI,1.7,person.variation);x.drawImage(surface,20,115,1040,1040)}
 else {x.save();x.beginPath();x.arc(540,635,500,0,Math.PI*2);x.clip();x.drawImage(photo,40,135,1000,1000);x.restore();x.strokeStyle='#b9cec070';x.lineWidth=12;x.beginPath();x.arc(540,635,502,0,Math.PI*2);x.stroke()}
 // Use the same proportions and natural text flow as the game's paper.
 const scale=904/390,padX=35*scale,padTop=31*scale,padBottom=34*scale;
 const nameSize=34*scale,nameHeight=nameSize*1.05,gap=15*scale;
 const bodySize=15.5*scale,lineHeight=bodySize*1.5;
 x.font='400 '+bodySize+'px Onest';
 const lines=wrap(x,person.wish,904-padX*2);
 const paperHeight=Math.max(210*scale,padTop+nameHeight+gap+lines.length*lineHeight+padBottom);
 x.save();x.translate(540,990);x.rotate(([-5,3,-2,5,-4,2,4,-3][person.variation%8]+Math.floor(person.variation/8)*.2)*Math.PI/180);
 x.shadowColor='#0005';x.shadowBlur=16;x.shadowOffsetY=9;x.drawImage(sheet,-452,0,904,paperHeight);x.shadowColor='transparent';
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#38362f';x.font='900 '+nameSize+'px Druk';
 x.fillText(person.name.replace(/!+$/,'').toUpperCase()+'!',0,padTop+nameHeight/2,904-padX*2);
 x.fillStyle='#45423b';x.font='400 '+bodySize+'px Onest';
 const textTop=padTop+nameHeight+gap;
 lines.forEach((line,i)=>x.fillText(line,0,textTop+i*lineHeight+lineHeight/2));
 x.restore();return c;
 }
 function blob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Не удалось сохранить PNG')),'image/png'))}
 function ensurePreview(person){if(previews.has(person.id))return previews.get(person.id);const job=queue.then(()=>render(person)).then(blob).then(b=>{const url=URL.createObjectURL(b);const card=cards.get(person.id);card.img.src=url;card.button.disabled=false;card.button.textContent='Скачать PNG ↓';return {blob:b,url}}).catch(error=>{previews.delete(person.id);const card=cards.get(person.id);card.button.disabled=false;card.button.textContent='Повторить загрузку';$('status').textContent=error.message;throw error});queue=job.catch(()=>{});previews.set(person.id,job);return job}
 const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);ensurePreview(entry.target.person).catch(()=>{})}},{rootMargin:'200px'});
 for(const person of window.GIFTS){const card=document.createElement('article');card.className='gift';card.person=person;const img=document.createElement('img');img.className='preview';img.alt='Шар и предсказание: '+person.fullName;img.width=1080;img.height=1600;const name=document.createElement('h2');name.textContent=person.fullName;const button=document.createElement('button');button.textContent='Готовим открытку…';button.disabled=true;const hint=document.createElement('small');hint.textContent='PNG · 1080 × 1600 · прозрачный фон';card.append(img,name,button,hint);cards.set(person.id,{card,img,button});$('gallery').append(card);observer.observe(card);
 button.onclick=async()=>{button.disabled=true;try{const result=await ensurePreview(person);const a=document.createElement('a');a.href=result.url;a.download='2027-'+person.id+'.png';document.body.append(a);a.click();a.remove();$('status').textContent=''}catch(error){$('status').textContent=error.message}finally{button.disabled=false}};
 }
 $('search').oninput=()=>{const query=$('search').value.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();for(const person of window.GIFTS)cards.get(person.id).card.hidden=!person.fullName.toLocaleLowerCase('ru').replace(/ё/g,'е').includes(query)};
})();
