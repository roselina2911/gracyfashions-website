# 📸 Multiple Images Per Product - User Guide

## ✨ Feature Overview

Your products can now display **multiple images** in a beautiful carousel! Customers can browse through all product images by hovering and clicking arrows.

---

## 📋 How to Add Multiple Images

### In Your CSV/Excel File:

**Image URL Column Format:**
```csv
Image URL
"https://drive.google.com/file/d/IMAGE1_ID/view,https://drive.google.com/file/d/IMAGE2_ID/view,https://drive.google.com/file/d/IMAGE3_ID/view"
```

### Examples:

**Single Image:**
```csv
Product Code,Name,Category,Selling Price,Cost Price,Stock,Colors,Image URL,Description
GF001,Cotton Saree,cotton,1800,1200,10,Red,https://drive.google.com/file/d/ABC123/view,Single image product
```

**Multiple Images (3 images):**
```csv
Product Code,Name,Category,Selling Price,Cost Price,Stock,Colors,Image URL,Description
GF002,Linen Saree,linen,2500,1800,15,"Blue,Green","https://drive.google.com/file/d/IMG1/view,https://drive.google.com/file/d/IMG2/view,https://drive.google.com/file/d/IMG3/view",Product with 3 images
```

---

## 🎯 Key Points

### ✅ DO:
- Separate multiple image URLs with **commas**
- Use **quotes** around the entire URL list if you have multiple images
- Share each Google Drive image as "Anyone with link can view"
- Use consistent Google Drive URL format: `https://drive.google.com/file/d/FILE_ID/view`

### ❌ DON'T:
- Mix folder links and individual image links
- Use spaces between commas
- Forget quotes when you have multiple URLs

---

## 🖼️ Customer Experience

### Single Image:
- Product displays one image
- Standard hover effect (zoom)

### Multiple Images:
- **Hover** over product card → Arrow buttons appear
- **Click arrows** → Navigate through images
- **Dots at bottom** → Show current image (click to jump)
- Smooth carousel transition

---

## 📝 CSV Template Example

Download the updated template from Admin Dashboard or use this format:

```csv
Product Code,Name,Category,Selling Price,Cost Price,Stock,Colors,Image URL,Description
GF001,Red Linen Saree,linen,2500,1800,10,Red,https://drive.google.com/file/d/IMG1/view,Single image
GF002,Blue Cotton Saree,cotton,1800,1200,15,"Blue,White","https://drive.google.com/file/d/IMG1/view,https://drive.google.com/file/d/IMG2/view",Two images - front and back view
GF003,Green Silk Saree,jamdani,3500,2500,8,"Green,Gold","https://drive.google.com/file/d/IMG1/view,https://drive.google.com/file/d/IMG2/view,https://drive.google.com/file/d/IMG3/view",Three images - full saree, border detail, pallu detail
```

---

## 🔧 How It Works

1. **Upload CSV** with multiple image URLs (comma-separated)
2. **System processes** each URL:
   - Converts to direct Google Drive view link
   - Stores all images in database
   - First image becomes the primary display image

3. **Customer views product**:
   - First image loads immediately
   - Hover to see navigation arrows
   - Click arrows or dots to browse
   - Smooth transitions between images

---

## 💡 Pro Tips

### Image Organization:
```
Image 1: Full saree display (main image)
Image 2: Close-up of border/pattern
Image 3: Pallu/end piece detail
Image 4: Back/alternate view
Image 5: Model wearing (optional)
```

### Best Practices:
- **2-4 images** per product is ideal
- Keep image order consistent (front → detail → back)
- Use high-quality images (min 800x800px)
- Compress images for faster loading
- Maintain aspect ratio consistency

---

## 🎨 Visual Example

### In Excel:
| Product Code | Name | Image URL |
|-------------|------|-----------|
| GF001 | Cotton Saree | `https://drive.google.com/file/d/ABC/view,https://drive.google.com/file/d/DEF/view` |

### On Website:
```
┌─────────────────────┐
│  < [Image 1] >      │  ← Arrows appear on hover
│  • • ○             │  ← Current: Image 2 of 3
├─────────────────────┤
│  Cotton Saree       │
│  ₹1,800    10 left  │
│  [Add to Cart]      │
└─────────────────────┘
```

---

## ⚠️ Troubleshooting

### Problem: Images not showing
**Solution:**
- Check Google Drive sharing: "Anyone with link can view"
- Verify URL format: `https://drive.google.com/file/d/FILE_ID/view`
- No spaces in URL

### Problem: Only one image shows despite multiple URLs
**Solution:**
- Ensure URLs are comma-separated
- Use quotes in CSV: `"URL1,URL2,URL3"`
- Check no extra spaces between commas

### Problem: Images load slowly
**Solution:**
- Compress images before uploading to Google Drive
- Limit to 4-5 images per product
- Use consistent image dimensions

---

## 📊 Upload Instructions

1. **Prepare Images:**
   - Upload all images to Google Drive
   - Set sharing: "Anyone with link can view"
   - Copy each file's sharing link

2. **Update CSV:**
   - Download template from admin
   - Add product details
   - In "Image URL" column:
     - Single image: `https://drive.google.com/file/d/ABC/view`
     - Multiple: `"https://drive.google.com/file/d/ABC/view,https://drive.google.com/file/d/DEF/view"`

3. **Upload to Admin:**
   - Go to `/admin`
   - Upload CSV file
   - Approve products

4. **Test:**
   - Visit product catalog
   - Hover over products with multiple images
   - Click arrows to navigate

---

## 🎯 Summary

- ✅ Support for **unlimited images** per product
- ✅ Comma-separated URLs in CSV
- ✅ Automatic carousel with arrows
- ✅ Dot indicators show current image
- ✅ Smooth transitions
- ✅ Works with single or multiple images
- ✅ Mobile-friendly navigation

---

**Example CSV Row:**
```csv
GF123,Silk Saree,linen,3500,2500,12,"Red,Gold","https://drive.google.com/file/d/IMAGE1_ID/view,https://drive.google.com/file/d/IMAGE2_ID/view,https://drive.google.com/file/d/IMAGE3_ID/view",Beautiful silk saree with intricate work
```

**Status:** ✅ Multi-image feature ready!
**Updated:** January 9, 2026
