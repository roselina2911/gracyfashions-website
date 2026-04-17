import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import * as XLSX from 'xlsx';

// Helper function to extract Google Drive file ID and convert to direct image URL
function convertGoogleDriveUrl(url: string): string {
  if (!url) return '';
  
  // If already a direct link
  if (url.includes('uc?export=view') || url.includes('uc?id=')) {
    return url;
  }
  
  // Extract file ID from various Google Drive URL formats
  let fileId = '';
  
  // Format: https://drive.google.com/file/d/FILE_ID/view
  const match1 = url.match(/\/file\/d\/([^\/]+)/);
  if (match1) {
    fileId = match1[1];
  }
  
  // Format: https://drive.google.com/open?id=FILE_ID
  const match2 = url.match(/[?&]id=([^&]+)/);
  if (match2) {
    fileId = match2[1];
  }
  
  if (fileId) {
    return `https://drive.google.com/uc?export=view&id=${fileId}`;
  }
  
  return url;
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const password = formData.get('password') as string;

    // Simple password check
    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized',
        },
        { status: 401 }
      );
    }

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          error: 'No file uploaded',
        },
        { status: 400 }
      );
    }

    // Read the file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Parse Excel file
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);

    // Process and import products
    const products = [];
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row: any = data[i];
      
      try {
        // Map Excel columns to product fields
        // Support multiple column name formats
        const imageUrlRaw = row['Image URL'] || row['imageUrl'] || row['Image'] || row['Image link'] || '';
        
        // Handle multiple images (comma-separated Google Drive links)
        const imageUrls = imageUrlRaw
          .split(',')
          .map((url: string) => convertGoogleDriveUrl(url.trim()))
          .filter((url: string) => url);
        
        const productData = {
          productCode: (row['Product Code'] || row['productCode'] || row['Product code'] || '').toString().trim(),
          name: row['Name'] || row['name'] || row['Product Name'] || '',
          category: (row['Category'] || row['category'] || '').toLowerCase().trim().replace(/\s+/g, '-'),
          price: parseFloat(row['Price'] || row['price'] || row['Selling Price (?)'] || row['Selling Price'] || 0),
          costPrice: parseFloat(row['Cost Price'] || row['costPrice'] || row['Cost Price (?)'] || 0),
          quantity: parseInt(row['Quantity'] || row['quantity'] || row['Stock'] || 0),
          stock: parseInt(row['Stock'] || row['stock'] || row['Quantity'] || 0),
          imageUrl: imageUrls[0] || '', // First image as primary
          images: imageUrls, // All images
          description: row['Description'] || row['description'] || '',
          colors: row['Colors'] || row['colors'] 
            ? (row['Colors'] || row['colors']).split(',').map((c: string) => c.trim()).filter(Boolean)
            : [],
        };

        // Validate required fields
        if (!productData.productCode || !productData.name || !productData.category) {
          errors.push({
            row: i + 2, // Excel rows start at 1, +1 for header
            error: 'Missing required fields (Product Code, Name, or Category)',
            data: row,
          });
          continue;
        }

        // If no image URL provided, use a placeholder
        if (!productData.imageUrl) {
          productData.imageUrl = 'https://via.placeholder.com/400x600?text=No+Image';
        }

        // Validate category - normalize common variations
        const categoryMap: Record<string, string> = {
          'mysore-crape': 'mysore-crepe',
          'mysore-crepe': 'mysore-crepe',
          'linen': 'linen',
          'cotton': 'cotton',
          'jamdani': 'jamdani',
          'all': 'all',
        };
        
        const normalizedCategory = categoryMap[productData.category];
        if (!normalizedCategory) {
          errors.push({
            row: i + 2,
            error: `Invalid category: "${productData.category}". Must be one of: linen, cotton, jamdani, mysore-crepe, or all`,
            data: row,
          });
          continue;
        }
        productData.category = normalizedCategory;

        // Create or update product
        const existingProduct = await Product.findOne({ 
          productCode: productData.productCode,
        });

        if (existingProduct) {
          // Update existing product
          await Product.findByIdAndUpdate(existingProduct._id, productData);
          products.push({ ...productData, status: 'updated' });
        } else {
          // Create new product
          await Product.create(productData);
          products.push({ ...productData, status: 'created' });
        }
      } catch (error: any) {
        errors.push({
          row: i + 2,
          error: error.message,
          data: row,
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        total: data.length,
        imported: products.length,
        failed: errors.length,
        products,
        errors,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
