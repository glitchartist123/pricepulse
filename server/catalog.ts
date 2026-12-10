import type { Availability, Mode, Offer, Product, RetailerId } from '../src/lib/types';

export interface RetailerConfig {
  id: RetailerId;
  name: string;
  mode: Mode;
  deliveryFee: number;
  freeAbove: number;
  platformFee: number;
  /** Typical delivery estimate in minutes; null = source does not provide one. */
  etaBase: number | null;
  domain: string;
}

export const RETAILERS: RetailerConfig[] = [
  { id: 'amazon', name: 'Amazon India', mode: 'ecommerce', deliveryFee: 0, freeAbove: 0, platformFee: 0, etaBase: 2880, domain: 'amazon.in' },
  { id: 'flipkart', name: 'Flipkart', mode: 'ecommerce', deliveryFee: 0, freeAbove: 0, platformFee: 0, etaBase: 2880, domain: 'flipkart.com' },
  { id: 'croma', name: 'Croma', mode: 'ecommerce', deliveryFee: 49, freeAbove: 5000, platformFee: 0, etaBase: 4320, domain: 'croma.com' },
  { id: 'reliance', name: 'Reliance Digital', mode: 'ecommerce', deliveryFee: 0, freeAbove: 0, platformFee: 0, etaBase: 4320, domain: 'reliancedigital.in' },
  { id: 'myntra', name: 'Myntra', mode: 'ecommerce', deliveryFee: 49, freeAbove: 999, platformFee: 0, etaBase: 4320, domain: 'myntra.com' },
  { id: 'ajio', name: 'AJIO', mode: 'ecommerce', deliveryFee: 49, freeAbove: 799, platformFee: 0, etaBase: 5760, domain: 'ajio.com' },
  { id: 'blinkit', name: 'Blinkit', mode: 'quick', deliveryFee: 25, freeAbove: 199, platformFee: 6, etaBase: 12, domain: 'blinkit.com' },
  { id: 'zepto', name: 'Zepto', mode: 'quick', deliveryFee: 25, freeAbove: 199, platformFee: 6, etaBase: 11, domain: 'zepto.com' },
  { id: 'instamart', name: 'Swiggy Instamart', mode: 'quick', deliveryFee: 30, freeAbove: 199, platformFee: 7, etaBase: 16, domain: 'swiggy.com' },
  { id: 'bigbasket', name: 'BigBasket', mode: 'quick', deliveryFee: 35, freeAbove: 499, platformFee: 5, etaBase: 90, domain: 'bigbasket.com' },
];

export const retailerById = (id: RetailerId): RetailerConfig =>
  RETAILERS.find((r) => r.id === id) ?? RETAILERS[0];

type OfferSeed = [RetailerId, number | null, number | null, number | null, Availability?];

interface Seed {
  id: string;
  name: string;
  brand: string;
  variant: string;
  category: string;
  mode: Mode;
  unit?: string;
  attributes: Record<string, string>;
  tags: string[];
  offers: OfferSeed[];
}

const E: Mode = 'ecommerce';
const Q: Mode = 'quick';

const SEEDS: Seed[] = [
  // ------------------------------ Smartphones ------------------------------
  {
    id: 'galaxy-s25-128', name: 'Samsung Galaxy S25 5G', brand: 'Samsung', variant: '128 GB · Icy Blue',
    category: 'Smartphones', mode: E, attributes: { Storage: '128 GB', RAM: '12 GB', Colour: 'Icy Blue', Display: '6.2 inch' },
    tags: ['samsung', 'galaxy', 's25', 'phone', 'mobile', '5g', 'android'],
    offers: [['amazon', 74999, 79999, 1440], ['flipkart', 72999, 79999, 1440], ['croma', 74990, 79999, 2880]],
  },
  {
    id: 'galaxy-s25-256', name: 'Samsung Galaxy S25 5G', brand: 'Samsung', variant: '256 GB · Icy Blue',
    category: 'Smartphones', mode: E, attributes: { Storage: '256 GB', RAM: '12 GB', Colour: 'Icy Blue', Display: '6.2 inch' },
    tags: ['samsung', 'galaxy', 's25', 'phone', 'mobile', '5g', 'android'],
    offers: [['amazon', 84999, 89999, 1440], ['flipkart', 82999, 89999, 1440], ['reliance', 84499, 89999, 2880]],
  },
  {
    id: 'iphone-16-128', name: 'Apple iPhone 16', brand: 'Apple', variant: '128 GB · Black',
    category: 'Smartphones', mode: E, attributes: { Storage: '128 GB', Colour: 'Black', Display: '6.1 inch' },
    tags: ['apple', 'iphone', '16', 'phone', 'mobile', 'ios'],
    offers: [['amazon', 74900, 79900, 1440], ['flipkart', 71999, 79900, 1440], ['croma', 75900, 79900, 2880]],
  },
  {
    id: 'iphone-16-256', name: 'Apple iPhone 16', brand: 'Apple', variant: '256 GB · Black',
    category: 'Smartphones', mode: E, attributes: { Storage: '256 GB', Colour: 'Black', Display: '6.1 inch' },
    tags: ['apple', 'iphone', '16', 'phone', 'mobile', 'ios'],
    offers: [['amazon', 84900, 89900, 1440], ['flipkart', 82499, 89900, 1440], ['reliance', 85900, 89900, 2880]],
  },
  // ------------------------------- Audio -----------------------------------
  {
    id: 'sony-wh1000xm5', name: 'Sony WH-1000XM5 Wireless Headphones', brand: 'Sony', variant: 'Over-ear · Black',
    category: 'Headphones', mode: E, attributes: { Type: 'Over-ear', Colour: 'Black', ANC: 'Yes' },
    tags: ['sony', 'headphones', 'anc', 'wireless', 'noise cancelling'],
    offers: [['amazon', 26990, 34990, 1440], ['flipkart', 27499, 34990, 1440], ['croma', null, 34990, null, 'out_of_stock'], ['reliance', 27990, 34990, 2880]],
  },
  {
    id: 'sony-wf1000xm5', name: 'Sony WF-1000XM5 Earbuds', brand: 'Sony', variant: 'TWS · Silver',
    category: 'Headphones', mode: E, attributes: { Type: 'TWS', Colour: 'Silver', ANC: 'Yes' },
    tags: ['sony', 'earbuds', 'tws', 'wireless', 'noise cancelling'],
    offers: [['amazon', 19990, 24990, 1440], ['flipkart', 19499, 24990, 1440], ['croma', 22990, 24990, 2880]],
  },
  {
    id: 'boat-airdopes-141', name: 'boAt Airdopes 141 TWS Earbuds', brand: 'boAt', variant: 'Bold Black',
    category: 'Headphones', mode: E, attributes: { Type: 'TWS', Colour: 'Black', Playback: '42 hr' },
    tags: ['boat', 'earbuds', 'tws', 'budget', 'headphones'],
    offers: [['amazon', 1299, 4490, 1440], ['flipkart', 1199, 4490, 1440], ['myntra', 1349, 4490, null]],
  },
  {
    id: 'oneplus-buds-3', name: 'OnePlus Buds 3', brand: 'OnePlus', variant: 'TWS · Metallic Grey',
    category: 'Headphones', mode: E, attributes: { Type: 'TWS', Colour: 'Grey' },
    tags: ['oneplus', 'earbuds', 'tws', 'headphones'],
    offers: [['amazon', 4799, 5499, 1440], ['flipkart', 4599, 5499, 1440]],
  },
  // ------------------------------- Fashion ---------------------------------
  {
    id: 'nike-revolution-7', name: 'Nike Revolution 7 Running Shoes', brand: 'Nike', variant: 'UK 9 · Black/White',
    category: 'Sports Equipment', mode: E, attributes: { Size: 'UK 9', Colour: 'Black/White', Use: 'Running' },
    tags: ['nike', 'shoes', 'running', 'sports', 'footwear'],
    offers: [['amazon', 2795, 3695, 2880], ['flipkart', 2699, 3695, 2880], ['myntra', 3095, 3695, null], ['ajio', 2899, 3695, null]],
  },
  {
    id: 'adidas-ultraboost-light', name: 'Adidas Ultraboost Light', brand: 'Adidas', variant: 'UK 9 · Core Black',
    category: 'Sports Equipment', mode: E, attributes: { Size: 'UK 9', Colour: 'Core Black', Use: 'Running' },
    tags: ['adidas', 'shoes', 'running', 'sports', 'footwear'],
    offers: [['amazon', 12999, 19999, 2880], ['myntra', 11999, 19999, null], ['ajio', 12499, 19999, null]],
  },
  {
    id: 'levis-511-32', name: "Levi's 511 Slim Fit Jeans", brand: "Levi's", variant: 'W32 · Dark Indigo',
    category: 'Fashion', mode: E, attributes: { Size: '32', Colour: 'Dark Indigo', Fit: 'Slim' },
    tags: ['levis', 'jeans', 'denim', 'fashion', 'clothing'],
    offers: [['amazon', 2199, 3999, 2880], ['flipkart', 2299, 3999, 2880], ['myntra', 1899, 3999, null], ['ajio', 1799, 3999, null]],
  },
  {
    id: 'allen-solly-shirt-m', name: 'Allen Solly Slim Fit Formal Shirt', brand: 'Allen Solly', variant: 'M · White',
    category: 'Fashion', mode: E, attributes: { Size: 'M', Colour: 'White', Fit: 'Slim' },
    tags: ['allen solly', 'shirt', 'formal', 'fashion', 'clothing'],
    offers: [['myntra', 1199, 2299, null], ['ajio', 1099, 2299, null], ['amazon', 1299, 2299, 2880]],
  },
  // ------------------------------- Laptops ---------------------------------
  {
    id: 'hp-pavilion-14', name: 'HP Pavilion 14 Laptop', brand: 'HP', variant: 'i5-1235U · 16 GB · 512 GB SSD',
    category: 'Laptops', mode: E, attributes: { Processor: 'Intel Core i5-1235U', RAM: '16 GB', Storage: '512 GB SSD', Display: '14 inch FHD' },
    tags: ['hp', 'pavilion', 'laptop', 'notebook', 'intel'],
    offers: [['amazon', 58990, 68999, 2880], ['flipkart', 57990, 68999, 2880], ['reliance', 59990, 68999, 4320]],
  },
  {
    id: 'lenovo-ideapad-slim3', name: 'Lenovo IdeaPad Slim 3', brand: 'Lenovo', variant: 'Ryzen 5 · 8 GB · 512 GB SSD',
    category: 'Laptops', mode: E, attributes: { Processor: 'AMD Ryzen 5 7520U', RAM: '8 GB', Storage: '512 GB SSD', Display: '15.6 inch FHD' },
    tags: ['lenovo', 'ideapad', 'laptop', 'notebook', 'amd', 'budget'],
    offers: [['amazon', 39990, 52990, 2880], ['flipkart', 38490, 52990, 2880], ['reliance', 39990, 52990, 4320]],
  },
  {
    id: 'macbook-air-m3-256', name: 'Apple MacBook Air M3', brand: 'Apple', variant: '8 GB · 256 GB SSD · Midnight',
    category: 'Laptops', mode: E, attributes: { Chip: 'Apple M3', RAM: '8 GB', Storage: '256 GB SSD', Display: '13.6 inch' },
    tags: ['apple', 'macbook', 'air', 'laptop', 'm3'],
    offers: [['amazon', 94990, 114900, 2880], ['flipkart', 92990, 114900, 2880], ['croma', 96990, 114900, 4320]],
  },
  // ---------------------------- Home appliances ---------------------------
  {
    id: 'lg-43-4k-tv', name: 'LG 43 inch 4K Smart TV', brand: 'LG', variant: '43UR7500 · 4K UHD',
    category: 'Home Appliances', mode: E, attributes: { Screen: '43 inch', Resolution: '4K UHD', Type: 'LED' },
    tags: ['lg', 'tv', 'television', '4k', 'smart tv'],
    offers: [['amazon', 29990, 44990, 4320], ['flipkart', 28499, 44990, 4320], ['reliance', 29990, 44990, 5760], ['croma', null, 44990, null]],
  },
  {
    id: 'samsung-253l-fridge', name: 'Samsung 253 L Double Door Refrigerator', brand: 'Samsung', variant: '253 L · 3 Star',
    category: 'Home Appliances', mode: E, attributes: { Capacity: '253 L', Stars: '3 Star', Type: 'Double Door' },
    tags: ['samsung', 'refrigerator', 'fridge', 'home appliance'],
    offers: [['amazon', 23490, 29490, 4320], ['flipkart', 22990, 29490, 4320], ['reliance', 23990, 29490, 5760], ['croma', 24490, 29490, 4320]],
  },
  {
    id: 'ifb-7kg-washer', name: 'IFB 7 kg Front Load Washing Machine', brand: 'IFB', variant: '7 kg · Front Load',
    category: 'Home Appliances', mode: E, attributes: { Capacity: '7 kg', Type: 'Front Load', Stars: '5 Star' },
    tags: ['ifb', 'washing machine', 'home appliance', 'laundry'],
    offers: [['amazon', 26990, 33490, 4320], ['flipkart', 25990, 33490, 4320], ['croma', 27490, 33490, 4320]],
  },
  {
    id: 'philips-airfryer-hd9200', name: 'Philips Air Fryer HD9200', brand: 'Philips', variant: '4.1 L · Black',
    category: 'Home Appliances', mode: E, attributes: { Capacity: '4.1 L', Colour: 'Black', Power: '1400 W' },
    tags: ['philips', 'air fryer', 'kitchen', 'home appliance'],
    offers: [['amazon', 8499, 12995, 2880], ['flipkart', 8299, 12995, 2880], ['croma', 8995, 12995, 4320]],
  },
  // ------------------------------- Books ----------------------------------
  {
    id: 'atomic-habits', name: 'Atomic Habits', brand: 'Penguin', variant: 'Paperback · English',
    category: 'Books', mode: E, attributes: { Format: 'Paperback', Language: 'English', Author: 'James Clear' },
    tags: ['book', 'atomic habits', 'self help', 'james clear'],
    offers: [['amazon', 449, 799, 2880], ['flipkart', 439, 799, 2880]],
  },
  {
    id: 'ikigai', name: 'Ikigai', brand: 'Penguin', variant: 'Paperback · English',
    category: 'Books', mode: E, attributes: { Format: 'Paperback', Language: 'English', Author: 'Héctor García' },
    tags: ['book', 'ikigai', 'self help'],
    offers: [['amazon', 350, 599, 2880], ['flipkart', 329, 599, 2880]],
  },
  // ---------------------------- Accessories -------------------------------
  {
    id: 'anker-20000', name: 'Anker 20000 mAh Power Bank', brand: 'Anker', variant: '22.5 W · Black',
    category: 'Accessories', mode: E, attributes: { Capacity: '20000 mAh', Output: '22.5 W', Colour: 'Black' },
    tags: ['anker', 'power bank', 'charger', 'accessory'],
    offers: [['amazon', 2999, 4499, 2880], ['flipkart', 2799, 4499, 2880], ['croma', 3299, 4499, 4320]],
  },
  {
    id: 'logitech-mx-master-3s', name: 'Logitech MX Master 3S Mouse', brand: 'Logitech', variant: 'Graphite',
    category: 'Accessories', mode: E, attributes: { Colour: 'Graphite', Connectivity: 'Bluetooth + USB-C' },
    tags: ['logitech', 'mouse', 'accessory', 'productivity'],
    offers: [['amazon', 8995, 10995, 2880], ['flipkart', 8799, 10995, 2880]],
  },
  {
    id: 'xiaomi-band-8', name: 'Xiaomi Smart Band 8', brand: 'Xiaomi', variant: 'Black Strap',
    category: 'Accessories', mode: E, attributes: { Display: '1.62 inch AMOLED', Colour: 'Black' },
    tags: ['xiaomi', 'smart band', 'fitness', 'wearable', 'accessory'],
    offers: [['amazon', 2199, 2999, 2880], ['flipkart', 2099, 2999, 2880], ['myntra', 2299, 2999, null]],
  },
  {
    id: 'yonex-astrox-88d', name: 'Yonex Astrox 88D Pro Badminton Racket', brand: 'Yonex', variant: '4U · Strung',
    category: 'Sports Equipment', mode: E, attributes: { Weight: '4U', Grip: 'G5', Type: 'Badminton' },
    tags: ['yonex', 'badminton', 'racket', 'sports'],
    offers: [['amazon', 17990, 21990, 2880], ['flipkart', 17499, 21990, 2880]],
  },
  // ---------------------------- Quick commerce ----------------------------
  {
    id: 'amul-milk-500', name: 'Amul Taaza Toned Milk', brand: 'Amul', variant: '500 ml · Pouch', unit: '500 ml',
    category: 'Dairy', mode: Q, attributes: { Type: 'Toned', Pack: 'Pouch', Size: '500 ml' },
    tags: ['milk', 'amul', 'dairy', 'taaza'],
    offers: [['blinkit', 27, 28, 12], ['zepto', 28, 28, 11], ['instamart', 27, 28, 16], ['bigbasket', 26, 28, 90]],
  },
  {
    id: 'amul-butter-100', name: 'Amul Butter', brand: 'Amul', variant: '100 g · Salted', unit: '100 g',
    category: 'Dairy', mode: Q, attributes: { Type: 'Salted', Size: '100 g' },
    tags: ['butter', 'amul', 'dairy'],
    offers: [['blinkit', 62, 62, 12], ['zepto', 60, 62, 11], ['instamart', 62, 62, 16, 'low_stock'], ['bigbasket', 59, 62, 90]],
  },
  {
    id: 'britannia-bread-400', name: 'Britannia Whole Wheat Bread', brand: 'Britannia', variant: '400 g', unit: '400 g',
    category: 'Groceries', mode: Q, attributes: { Type: 'Whole Wheat', Size: '400 g' },
    tags: ['bread', 'britannia', 'bakery'],
    offers: [['blinkit', 50, 55, 12], ['zepto', 50, 55, 11], ['instamart', 52, 55, 16], ['bigbasket', 48, 55, 90]],
  },
  {
    id: 'eggs-6', name: 'Farm Fresh Eggs', brand: 'Eggoz', variant: '6 pieces', unit: '6 pcs',
    category: 'Dairy', mode: Q, attributes: { Pack: '6 pieces', Type: 'Protein rich' },
    tags: ['eggs', 'anda', 'dairy', 'breakfast'],
    offers: [['blinkit', 63, 66, 12], ['zepto', 66, 66, 11, 'out_of_stock'], ['instamart', 63, 66, 16], ['bigbasket', 60, 66, 90]],
  },
  {
    id: 'maggi-70', name: 'Maggi 2-Minute Masala Noodles', brand: 'Maggi', variant: '70 g', unit: '70 g',
    category: 'Snacks', mode: Q, attributes: { Flavour: 'Masala', Size: '70 g' },
    tags: ['maggi', 'noodles', 'snacks', 'instant'],
    offers: [['blinkit', 14, 14, 12], ['zepto', 14, 14, 11], ['instamart', 15, 15, 16], ['bigbasket', 13.5, 14, 90]],
  },
  {
    id: 'lays-classic-52', name: "Lay's Classic Salted Chips", brand: "Lay's", variant: '52 g', unit: '52 g',
    category: 'Snacks', mode: Q, attributes: { Flavour: 'Salted', Size: '52 g' },
    tags: ['lays', 'chips', 'snacks', 'wafers'],
    offers: [['blinkit', 20, 20, 12], ['zepto', 20, 20, 11], ['instamart', 20, 20, 16], ['bigbasket', 19, 20, 90]],
  },
  {
    id: 'coke-750', name: 'Coca-Cola Soft Drink', brand: 'Coca-Cola', variant: '750 ml', unit: '750 ml',
    category: 'Beverages', mode: Q, attributes: { Size: '750 ml', Type: 'Carbonated' },
    tags: ['coke', 'cola', 'cold drink', 'beverages'],
    offers: [['blinkit', 45, 45, 12], ['zepto', 45, 45, 11], ['instamart', 44, 45, 16], ['bigbasket', 42, 45, 90]],
  },
  {
    id: 'redbull-250', name: 'Red Bull Energy Drink', brand: 'Red Bull', variant: '250 ml', unit: '250 ml',
    category: 'Beverages', mode: Q, attributes: { Size: '250 ml', Type: 'Energy' },
    tags: ['red bull', 'energy drink', 'beverages'],
    offers: [['blinkit', 125, 125, 12], ['zepto', 125, 125, 11], ['instamart', 124, 125, 16], ['bigbasket', 119, 125, 90]],
  },
  {
    id: 'tata-salt-1kg', name: 'Tata Salt', brand: 'Tata', variant: '1 kg', unit: '1 kg',
    category: 'Groceries', mode: Q, attributes: { Type: 'Iodised', Size: '1 kg' },
    tags: ['salt', 'tata', 'grocery', 'kitchen'],
    offers: [['blinkit', 28, 28, 12], ['zepto', 28, 28, 11], ['instamart', 27, 28, 16], ['bigbasket', 26, 28, 90]],
  },
  {
    id: 'aashirvaad-atta-5kg', name: 'Aashirvaad Shudh Chakki Atta', brand: 'Aashirvaad', variant: '5 kg', unit: '5 kg',
    category: 'Groceries', mode: Q, attributes: { Type: 'Whole wheat', Size: '5 kg' },
    tags: ['atta', 'flour', 'aashirvaad', 'grocery'],
    offers: [['blinkit', 265, 295, 12], ['zepto', 259, 295, 11], ['instamart', 262, 295, 16], ['bigbasket', 249, 295, 90]],
  },
  {
    id: 'fortune-oil-1l', name: 'Fortune Sunflower Oil', brand: 'Fortune', variant: '1 L · Pouch', unit: '1 L',
    category: 'Groceries', mode: Q, attributes: { Type: 'Sunflower', Size: '1 L' },
    tags: ['oil', 'sunflower', 'fortune', 'grocery', 'cooking'],
    offers: [['blinkit', 145, 155, 12], ['zepto', 139, 155, 11], ['instamart', 142, 155, 16], ['bigbasket', 135, 155, 90]],
  },
  {
    id: 'surf-excel-1kg', name: 'Surf Excel Easy Wash Detergent Powder', brand: 'Surf Excel', variant: '1 kg', unit: '1 kg',
    category: 'Household Essentials', mode: Q, attributes: { Type: 'Powder', Size: '1 kg' },
    tags: ['washing powder', 'detergent', 'surf excel', 'household', 'laundry'],
    offers: [['blinkit', 130, 140, 12], ['zepto', 125, 140, 11], ['instamart', 128, 140, 16], ['bigbasket', 122, 140, 90]],
  },
  {
    id: 'colgate-200g', name: 'Colgate Strong Teeth Toothpaste', brand: 'Colgate', variant: '200 g', unit: '200 g',
    category: 'Personal Care', mode: Q, attributes: { Type: 'Toothpaste', Size: '200 g' },
    tags: ['toothpaste', 'colgate', 'personal care'],
    offers: [['blinkit', 105, 115, 12], ['zepto', 99, 115, 11], ['instamart', 105, 115, 16], ['bigbasket', 98, 115, 90]],
  },
  {
    id: 'dove-bodywash-400', name: 'Dove Deep Moisture Body Wash', brand: 'Dove', variant: '400 ml', unit: '400 ml',
    category: 'Personal Care', mode: Q, attributes: { Type: 'Body wash', Size: '400 ml' },
    tags: ['body wash', 'dove', 'personal care', 'soap'],
    offers: [['blinkit', 299, 349, 12], ['zepto', 285, 349, 11], ['instamart', 299, 349, 16], ['bigbasket', 275, 349, 90]],
  },
  {
    id: 'dettol-handwash-750', name: 'Dettol Original Handwash Refill', brand: 'Dettol', variant: '750 ml', unit: '750 ml',
    category: 'Personal Care', mode: Q, attributes: { Type: 'Handwash', Size: '750 ml' },
    tags: ['handwash', 'dettol', 'personal care', 'hygiene'],
    offers: [['blinkit', 199, 219, 12], ['zepto', 189, 219, 11], ['instamart', 195, 219, 16], ['bigbasket', 179, 219, 90]],
  },
  {
    id: 'haldiram-bhujia-200', name: "Haldiram's Aloo Bhujia", brand: "Haldiram's", variant: '200 g', unit: '200 g',
    category: 'Snacks', mode: Q, attributes: { Type: 'Namkeen', Size: '200 g' },
    tags: ['bhujia', 'namkeen', 'haldiram', 'snacks'],
    offers: [['blinkit', 55, 55, 12], ['zepto', 52, 55, 11], ['instamart', 55, 55, 16], ['bigbasket', 49, 55, 90]],
  },
  {
    id: 'banana-1kg', name: 'Banana Robusta', brand: 'Fresh Produce', variant: '1 kg · approx 6 pcs', unit: '1 kg',
    category: 'Fruits & Vegetables', mode: Q, attributes: { Type: 'Robusta', Size: '1 kg' },
    tags: ['banana', 'fruit', 'fresh', 'produce'],
    offers: [['blinkit', 68, 75, 12], ['zepto', 64, 75, 11], ['instamart', 66, 75, 16], ['bigbasket', 62, 75, 90]],
  },
  {
    id: 'tomato-500g', name: 'Tomato Hybrid', brand: 'Fresh Produce', variant: '500 g', unit: '500 g',
    category: 'Fruits & Vegetables', mode: Q, attributes: { Type: 'Hybrid', Size: '500 g' },
    tags: ['tomato', 'vegetable', 'fresh', 'produce'],
    offers: [['blinkit', 24, 30, 12], ['zepto', 22, 30, 11], ['instamart', 25, 30, 16], ['bigbasket', 21, 30, 90]],
  },
  {
    id: 'amul-curd-400', name: 'Amul Masti Dahi', brand: 'Amul', variant: '400 g · Cup', unit: '400 g',
    category: 'Dairy', mode: Q, attributes: { Type: 'Curd', Size: '400 g' },
    tags: ['curd', 'dahi', 'amul', 'dairy'],
    offers: [['blinkit', 42, 45, 12], ['zepto', 40, 45, 11], ['instamart', 42, 45, 16], ['bigbasket', 39, 45, 90]],
  },
];

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export const PRODUCTS: Product[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  brand: s.brand,
  variant: s.variant,
  category: s.category,
  mode: s.mode,
  unit: s.unit,
  attributes: s.attributes,
  tags: s.tags,
  matchKey: `${slug(s.brand)}|${slug(s.name)}|${slug(s.variant)}`,
  source: 'demo',
}));

const productById = new Map(PRODUCTS.map((p) => [p.id, p]));

/**
 * Builds the sample offer set. Every offer is labelled provenance "sample" so the
 * interface can never present it as a live retailer price.
 */
export const SAMPLE_OFFERS: Offer[] = SEEDS.flatMap((s) => {
  const product = productById.get(s.id)!;
  const mode = product.mode;
  return s.offers.map(([rid, price, mrp, eta, avail], i): Offer => {
    const r = retailerById(rid);
    const availability: Availability = avail ?? 'in_stock';
    const discountPct =
      price !== null && mrp !== null && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : null;
    const known = availability !== 'out_of_stock' && price !== null;
    const delivery = known ? (r.freeAbove > 0 && price! >= r.freeAbove ? 0 : r.deliveryFee) : null;
    return {
      id: `${s.id}::${rid}::${i}`,
      productId: s.id,
      retailerId: rid,
      retailerName: r.name,
      price,
      mrp,
      discountPct,
      deliveryFee: delivery,
      platformFee: known ? r.platformFee : null,
      total: known ? price! + delivery! + r.platformFee : null,
      availability,
      etaMinutes: eta,
      url: `https://www.${r.domain}/search?q=${encodeURIComponent(product.name)}`,
      provenance: price === null ? 'unavailable' : 'sample',
      retrievedAt: new Date().toISOString(),
      note:
        price === null
          ? 'Retailer did not return a price for this product in the demo catalogue.'
          : mode === 'quick'
            ? 'Sample quick-commerce price for demonstration.'
            : 'Sample e-commerce price for demonstration.',
    };
  });
});

/** Deterministic illustrative series, only ever shown with a "sample" label. */
const seeded = (str: string) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

export const SAMPLE_HISTORY: Record<string, { t: string; price: number }[]> = Object.fromEntries(
  PRODUCTS.map((p) => {
    const rnd = seeded(p.id);
    const base = SAMPLE_OFFERS.filter((o) => o.productId === p.id && o.price).map((o) => o.price!);
    const end = base.length ? Math.min(...base) : 100;
    const points: { t: string; price: number }[] = [];
    const days = 45;
    let value = end * (1.08 + rnd() * 0.12);
    for (let i = days; i >= 0; i -= 3) {
      value = Math.max(end * 0.94, value * (0.985 + rnd() * 0.03));
      points.push({ t: new Date(Date.now() - i * 86_400_000).toISOString(), price: Math.round(value) });
    }
    points[points.length - 1].price = Math.round(end);
    return [p.id, points];
  }),
);

export const productSize = PRODUCTS.length;
