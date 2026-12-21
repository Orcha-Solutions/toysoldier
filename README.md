# TOY SOLDIER — Airsoft E-Commerce & Inventory Armory

Modern TypeScript Next.js e-commerce storefront and owner inventory management portal for **Toy Soldier** airsoft shop, built with a **black & red** tactical theme, **Roboto** typography, and **Supabase PostgreSQL**.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + `Roboto` (`next/font/google`)
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + Supabase Auth)
- **Icons:** Lucide React

## Supabase Setup
1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql) to create:
   - `public.products`
   - `public.orders` & `public.order_items`
   - `public.store_owners`
   - `public.place_order(...)` atomic checkout function & RLS policies
3. (Optional) Run [`supabase/seed.sql`](supabase/seed.sql) in the SQL Editor to populate the initial 10 airsoft products.
4. Create an owner user in **Authentication → Users**, then register them as an owner in SQL Editor:
   ```sql
   insert into public.store_owners (user_id, email, full_name)
   values ('<AUTH_USER_UUID>', 'owner@toysoldier.shop', 'Toy Soldier Owner');
   ```
5. Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

## Local Development
```bash
npm install
npm run dev
```

- **Storefront:** `http://localhost:3000`
- **Owner Login:** `http://localhost:3000/admin/login`
- **Owner Inventory Dashboard:** `http://localhost:3000/admin/inventory`
