export function bannerMediaPayload(value:{style?:unknown;imageUrl?:unknown}){
 let style:Record<string,unknown>={};try{const raw=typeof value.style==='string'?JSON.parse(value.style):value.style;if(raw&&typeof raw==='object'&&!Array.isArray(raw))style={...raw};}catch{}
 const videoUrl=typeof style.videoUrl==='string'?style.videoUrl.trim():'',imageUrl=typeof value.imageUrl==='string'?value.imageUrl.trim():'';
 if(videoUrl&&!imageUrl)style.mediaType='video';
 if(style.mediaType==='video'&&!videoUrl)return {error:'ارفع فيديو البنر قبل الحفظ.'};
 if(!imageUrl&&!videoUrl)return {error:'البنر بدون ملف. ارفع صورة أو فيديو قبل الحفظ.'};
 return {style:style as Record<string,string|number|boolean>};
}
