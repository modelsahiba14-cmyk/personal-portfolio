const cfg=window.APP_CONFIG||{};
const $=(s,p=document)=>p.querySelector(s);
const $$=(s,p=document)=>[...p.querySelectorAll(s)];
function esc(v=''){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function money(p){if(p===null||p===undefined||p==='')return 'Request a quote';return p;}
function safeHttpUrl(value){try{const url=new URL(String(value||''));return ['https:','http:'].includes(url.protocol)?url.href:'';}catch{return '';}}
function sb(){if(!window.supabase||!cfg.SUPABASE_URL||cfg.SUPABASE_URL.includes('YOUR-PROJECT'))return null;return window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);}
function waUrl(message){const n=(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'');return n?`https://wa.me/${n}?text=${encodeURIComponent(message)}`:`https://wa.me/?text=${encodeURIComponent(message)}`;}
function navSetup(){$('.menu')?.addEventListener('click',()=> $('nav')?.classList.toggle('open'));}
function footerSetup(){$$('[data-year]').forEach(x=>x.textContent=new Date().getFullYear());}
document.addEventListener('DOMContentLoaded',()=>{navSetup();footerSetup();});
