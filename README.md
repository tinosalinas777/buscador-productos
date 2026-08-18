# Investigar Rotación

Herramienta privada para chequear, antes de comprar stock, si un producto
tiene rotación real en Mercado Libre: cuántas publicaciones hay, cuánto
vendieron, y si el precio que te ofrece un proveedor es consistente con el
precio de mercado.

## Cómo correrlo local

1. `npm install`
2. `cp .env.example .env` y completá `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_PUBLISHABLE_KEY` (Supabase → Project Settings → API)
3. `npm run dev`

Nota: el buscador (`/api/mercadolibre-search`) es una función serverless de
Vercel — en `npm run dev` (Vite solo) no va a responder. Para probarla local
hace falta `vercel dev` en su lugar (`npm i -g vercel`, después `vercel dev`).

## Cómo deployarlo

1. Subí esta carpeta a un repo de GitHub.
2. En Vercel → New Project → importá el repo. Se detecta solo como proyecto
   Vite, no hace falta tocar nada del build.
3. En Vercel → Settings → Environment Variables, cargá `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_PUBLISHABLE_KEY` en Production y Preview.
4. En Supabase (podés usar el mismo proyecto de Supabase que ya tenés para
   AlmacénExpress, o uno nuevo — no comparte tablas con nada, así que
   cualquiera de las dos sirve):
   - Authentication → Users → Add user, creá tu login (email + contraseña).
   - No hay registro público en esta app — el único acceso es el usuario que
     crees vos a mano ahí.
5. Redeploy, y entrá a `/login` con ese email y contraseña.

## Qué hace `/api/mercadolibre-search`

Es un proxy server-side a la API pública de Mercado Libre
(`api.mercadolibre.com`). Corre en el servidor (no en el navegador) por dos
motivos: evita problemas de CORS, y de paso consulta la reputación de cada
vendedor (MercadoLíder, ventas totales) — algo que la búsqueda pública no
trae y que en el navegador hubiera significado un llamado extra por cada
publicación.

No usa API key ni credenciales de Mercado Libre — son todos endpoints
públicos, sin autenticación.
"# buscador-productos" 
