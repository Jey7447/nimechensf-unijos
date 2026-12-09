export function escapeHtml(value:string){return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function inline(value:string){
 let s=escapeHtml(value);
 s=s.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g,(_,alt,url)=>'<img src="'+escapeHtml(url)+'" alt="'+escapeHtml(alt)+'" loading="lazy" />');
 s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,label,url)=>{
  const isImage=/\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(url)||/\/storage\/v1\/object\/public\//i.test(url);
  return isImage?'<img src="'+escapeHtml(url)+'" alt="'+label+'" loading="lazy" />':'<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
 });
 s=s.replace(/(^|\s)(https?:\/\/[^\s<]+)/g,(match,prefix,url)=>{
  const clean=url.replace(/[),.]+$/g,"");
  const trailing=url.slice(clean.length);
  const isImage=/\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(clean)||/\/storage\/v1\/object\/public\//i.test(clean);
  return isImage?prefix+'<img src="'+escapeHtml(clean)+'" alt="Chapter announcement image" loading="lazy" />'+trailing:match;
 });
 s=s.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/(^|[^*])\*([^*]+)\*/g,"$1<em>$2</em>").replace(/~~([^~]+)~~/g,"<del>$1</del>").replace(/\`([^\`]+)\`/g,"<code>$1</code>");
 return s;
}
export function contentMarkdownFirstImage(markdown:string){const match=(markdown||"").match(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/);return match?{url:match[2],alt:match[1]||"Chapter publication image"}:null;}
export function contentMarkdownToHtml(markdown:string){const lines=(markdown||"").replace(/\r/g,"").split("\n");const out:string[]=[];let paragraph:string[]=[];let list:"ul"|"ol"|null=null;
 const flush=()=>{if(paragraph.length){out.push("<p>"+paragraph.map(inline).join("<br/>")+"</p>");paragraph=[];}};
 const closeList=()=>{if(list){out.push("</"+list+">");list=null;}};
 for(const line of lines){const trimmed=line.trim();if(!trimmed){flush();closeList();continue;}
 const heading=trimmed.match(/^(#{1,3})\s+(.+)$/);const bullet=trimmed.match(/^[-*]\s+(.+)$/);const numbered=trimmed.match(/^\d+\.\s+(.+)$/);
 if(heading){flush();closeList();const level=heading[1].length;out.push("<h"+level+">"+inline(heading[2])+"</h"+level+">");continue;}
 if(/^>\s?/.test(trimmed)){flush();closeList();out.push("<blockquote>"+inline(trimmed.replace(/^>\s?/,""))+"</blockquote>");continue;}
 if(bullet||numbered){flush();const next=bullet?"ul":"ol";if(list!==next){closeList();list=next;out.push("<"+list+">");}out.push("<li>"+inline((bullet||numbered)![1])+"</li>");continue;}
 closeList();paragraph.push(trimmed);
 }
 flush();closeList();return out.join("\n");
}
export function contentMarkdownToText(markdown:string,maxLength=180){
 let plain=(markdown||"");
 // Remove image syntax entirely so attachment filenames never leak into card previews.
 plain=plain.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g," ");
 plain=plain.replace(/\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g,(_match,label,url)=>{
  const isImage=/\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(url)||/\/storage\/v1\/object\/public\//i.test(url);
  return isImage?" ":label;
 });
 plain=plain.replace(/https?:\/\/[^\s<)]+/g,url=>/\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(url)||/\/storage\/v1\/object\/public\//i.test(url)?" ":url);
 plain=plain.replace(/^#{1,3}\s+/gm,"").replace(/^>\s?/gm,"");
 plain=plain.replace(/^\s*[-*]\s+/gm,"• ").replace(/^\s*\d+\.\s+/gm,"");
 plain=plain.replace(/\*\*(.*?)\*\*/g,"$1").replace(/\*(.*?)\*/g,"$1").replace(/~~(.*?)~~/g,"$1");
 plain=plain.replace(/\s+/g," ").trim();
 return plain.length>maxLength?plain.slice(0,maxLength).trimEnd()+"…":plain;
}
