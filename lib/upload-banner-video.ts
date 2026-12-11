type UploadResult={url:string;key:string;mediaType:string};
async function readUpload(response:Response){
 let data:any;try{data=await response.json();}catch{throw Error(`تعذر استلام نتيجة الرفع (${response.status}). أعد المحاولة.`);}
 if(!response.ok)throw Error(data.error||`تعذر رفع الفيديو (${response.status})`);
 return data;
}
export async function uploadBannerVideo(file:File,progress:(value:number)=>void):Promise<UploadResult>{
 const endpoint='/api/banners/video',headers={'Content-Type':file.type||'application/octet-stream','X-Video-Name':encodeURIComponent(file.name)};
 const chunkSize=8*1024*1024;
 progress(0);
 if(file.size<=chunkSize){const data=await readUpload(await fetch(endpoint,{method:'POST',headers,body:file}));if(typeof data.url!=='string'||!data.url.startsWith('/api/images/banners/videos/'))throw Error('لم يصل رابط الفيديو؛ لم يتم حفظ البنر.');progress(100);return data;}
 const session=await readUpload(await fetch(endpoint+'?action=init',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,type:file.type})}));
 if(!session.uploadId||!session.key)throw Error('تعذر بدء رفع الفيديو');
 const query=`&key=${encodeURIComponent(session.key)}&uploadId=${encodeURIComponent(session.uploadId)}`;
 try{
  const parts=[];
  for(let offset=0,partNumber=1;offset<file.size;offset+=chunkSize,partNumber++){
   const chunk=file.slice(offset,Math.min(offset+chunkSize,file.size));let part:any,lastError:unknown;
   for(let attempt=0;attempt<3;attempt++){try{part=await readUpload(await fetch(`${endpoint}?action=part${query}&partNumber=${partNumber}`,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:chunk}));break;}catch(error){lastError=error;}}
   if(!part?.etag)throw lastError||Error('تعذر رفع جزء من الفيديو');
   parts.push({partNumber,etag:part.etag});progress(Math.min(99,Math.floor((offset+chunk.size)/file.size*100)));
  }
  const data=await readUpload(await fetch(endpoint+'?action=complete'+query,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({parts})}));
  if(typeof data.url!=='string'||!data.url.startsWith('/api/images/banners/videos/'))throw Error('لم يصل رابط الفيديو بعد الرفع');
  progress(100);return data;
 }catch(error){try{await fetch(endpoint+'?action=abort'+query,{method:'POST'});}catch{}throw error;}
}
