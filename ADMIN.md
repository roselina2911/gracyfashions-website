# Admin Access

## Admin Login Credentials

**URL:** http://localhost:3000/admin

**Password:** `admin123`

⚠️ **Important:** Change this password in production!

## How to Change Admin Password

Edit the `.env.local` file:

```env
ADMIN_PASSWORD=your_new_secure_password
```

## Quick Start

1. **Access Admin Panel:**
   - Go to http://localhost:3000/admin
   - Enter password: `admin123`

2. **Upload Products:**
   - Download the Excel template
   - Fill in product details:
     - Name
     - Category (linen, cotton, jamdani, mysore-crepe, or all)
     - Price
     - Quantity
     - Google Drive Image URL
     - Description (optional)
   - Upload the file

3. **Customer Features:**
   - Browse products: http://localhost:3000/collections/all
   - Add to cart
   - Checkout with online payment or COD
   - WhatsApp ordering available

## Environment Variables

Update `.env.local` with your details:

```env
MONGODB_URI=mongodb://localhost:27017/gracyfashions
NEXT_PUBLIC_WHATSAPP_NUMBER=919876543210
ADMIN_PASSWORD=admin123
```
