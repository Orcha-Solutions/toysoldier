export const PRODUCT_CATEGORIES = [
  "AEG",
  "GBB",
  "HPA",
  "Attachments",
  "Gear",
  "BBs & Gas",
  "Etc.",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: ProductCategory;
  description: string;
  price: number;
  stock: number;
  fps: number | null;
  caliber: string | null;
  image_url: string | null;
  images: string[];
  youtube_url: string | null;
  specs: string[];
  includes: string[];
  featured: boolean;
  is_active: boolean;
  arrival_date: string;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface SiteSettings {
  logo_url: string | null;
  footer_description: string;
  landline: string;
  mobile_phone: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
}

export interface EmailSubscriber {
  id: string;
  email: string;
  created_at: string;
}
