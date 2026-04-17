# Product Approval Workflow

## Overview

GracyFashions includes a **bulk approval system** where all products uploaded via Excel are approved together with a single button click. Once approved, products become visible to customers on the website.

## How It Works

### 1. Product Upload
- Admin uploads Excel/CSV file at `/admin`
- All products are imported with `approved: false` status by default
- Products are saved to database but **NOT visible to customers yet**
- Products show as **⏳ Pending** in the inventory table

### 2. Bulk Approval
- After reviewing the uploaded products in the admin dashboard
- Click the **"Approve All Pending Products"** button at the top of the inventory
- **All pending products** are approved at once
- Status changes from **⏳ Pending** to **✓ Live**
- Products immediately become visible to customers across all pages

### 3. Customer View
- Only **approved (live)** products appear in:
  - Homepage category sections
  - Collection pages (/collections/all, /collections/linen, etc.)
  - Product catalog
  - Search results
- Pending products are completely hidden from customers

## Admin Actions

### Approve All Products
1. Go to Admin Dashboard (`http://localhost:3000/admin`)
2. Upload Excel/CSV file with products
3. Review the products in the inventory table (all will show **⏳ Pending**)
4. Click **"Approve All Pending Products"** green button at the top
5. Confirm the action
6. All pending products become **✓ Live** and visible to customers
7. The approve button disappears (only shows when there are pending products)

### Delete a Product
1. Find the product in the table
2. Click the **red trash (🗑️)** button
3. Confirm deletion
4. Product is permanently removed from database

### Re-upload Products
1. If you upload the same Excel file again, products will update (not duplicate)
2. Matching is done by **Product Code**
3. Updated products remain **✓ Live** if they were already approved
4. New products added to the file will be **⏳ Pending**

## API Endpoints

### POST `/api/admin/approve-all`
- Bulk approves all pending products
- Returns count of approved products

### GET `/api/products`
- **Customer queries** (default): Returns only approved products
- **Admin queries** (`?showAll=true`): Returns all products including pending

## Database Schema

### Product Model
```typescript
{
  productCode: string;     // Unique product identifier
  name: string;            // Product name
  category: string;        // linen, cotton, jamdani, mysore-crepe, all
  price: number;           // Selling price
  quantity: number;        // Stock quantity
  imageUrl: string;        // Google Drive image link
  description?: string;    // Optional description
  approved: boolean;       // ✓ Default: false
  createdAt: Date;
  updatedAt: Date;
}
```

## Best Practices

1. **Review Before Approving**
   - Scroll through the entire inventory table
   - Check product images load correctly
   - Verify prices and quantities
   - Ensure product codes are unique
   - Validate category assignments

2. **Bulk Approval Workflow**
   - Upload CSV with all products
   - Review the complete list in admin panel
   - Fix any issues (delete incorrect products)
   - Click "Approve All Pending Products" once satisfied
   - All products go live simultaneously

3. **Managing Updates**
   - To update products, upload a new CSV with same product codes
   - Already-approved products stay live after updates
   - Only new products need approval
   - Delete discontinued products individually

4. **Quality Control**
   - Only approve when all products have valid images
   - Ensure descriptions are accurate
   - Check for any duplicate products
   - Verify all categories are correct

## Troubleshooting

### Products Not Showing on Customer Site
- **Check**: Are products approved (showing ✓ Live)?
- **Solution**: Click "Approve All Pending Products" button

### Approve Button Not Visible
- **Reason**: All products are already approved
- **Check**: Look for ⏳ Pending badges in status column
- **Solution**: Upload new products or they're already live

### Want to Remove Products From Customer View
- **Solution**: Delete the products using trash icon
- **Note**: There's no "unapprove" function - products stay live once approved

### Accidentally Approved Wrong Products
- **Solution**: Delete incorrect products immediately
- **Then**: Upload correct products and approve again

### Some Products Not Approved After Clicking Button
- **Check**: Make sure MongoDB is connected
- **Solution**: Check browser console for errors
- **Retry**: Click the approve button again

## Security

- Only authenticated admins can:
  - View pending products
  - Approve products in bulk
  - Delete products
- Customers have no access to pending products
- No API exposes pending products without admin authentication

## Workflow Summary

```
1. Upload Excel → All products pending (⏳)
2. Review inventory → Check all details
3. Click "Approve All" → All products live (✓)
4. Customers see products → Organized by category
```

---

**Need Help?** Check [ADMIN.md](./ADMIN.md) for general admin panel usage.
