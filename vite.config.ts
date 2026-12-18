import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fields } from './src/foodApi';
const target='https://world.openfoodfacts.org';
const proxy = {
 '/api/off/product': {target,changeOrigin:true,headers:{'User-Agent':'GreenFood/3.0 (local development; http://localhost:5173)'},rewrite:(path:string)=>{const u=new URL(path,'http://localhost');const code=u.searchParams.get('code')||'';return `/api/v2/product/${encodeURIComponent(code)}.json?${new URLSearchParams({fields})}`;}},
 '/api/off/search': {target,changeOrigin:true,headers:{'User-Agent':'GreenFood/3.0 (local development; http://localhost:5173)'},rewrite:(path:string)=>{const u=new URL(path,'http://localhost');return `/cgi/search.pl?${new URLSearchParams({search_terms:u.searchParams.get('q')||'',json:'1',page_size:'100',fields})}`;}}
};
export default defineConfig({ plugins: [react(), tailwindcss()],server:{proxy},preview:{proxy} });
