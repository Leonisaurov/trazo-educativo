// Run before publishing: node configure-social.mjs https://example.org/trazo/
import fs from 'node:fs';
const url=new URL(process.argv[2]);
if(url.protocol!=='https:' || url.search || url.hash) throw Error('Provide the public HTTPS site URL without query or fragment');
if(!url.pathname.endsWith('/') && !url.pathname.endsWith('/index.html')) url.pathname+='/';
const image=new URL('./icons/social-preview.png',url).href;
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
let html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
html=html.replace(/\s*<meta property="og:url"[^>]*>/g,'').replace(/\s*<link rel="canonical"[^>]*>/g,'');
html=html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(">)/g,(_,a,b)=>a+esc(image)+b);
html=html.replace('</head>',`  <meta property="og:url" content="${esc(url.href)}">\n  <link rel="canonical" href="${esc(url.href)}">\n</head>`);
fs.writeFileSync(new URL('./index.html',import.meta.url),html);
console.log('Social metadata configured:',url.href,image);
