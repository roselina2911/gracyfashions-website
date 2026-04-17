import mongoose, { Schema, model, models } from 'mongoose';

export interface IProduct {
  _id: string;
  productCode: string;
  name: string;
  category: 'linen' | 'cotton' | 'jamdani' | 'mysore-crepe' | 'all';
  price: number; // Selling price (shown to customers)
  costPrice?: number; // Cost price (for admin reports)
  quantity: number; // Available stock
  stock: number; // Total stock (same as quantity, for clarity)
  imageUrl: string; // Kept for backward compatibility
  images?: string[]; // Multiple images support
  description?: string;
  colors?: string[]; // Available colors
  approved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    productCode: {
      type: String,
      required: [true, 'Product code is required'],
      trim: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['linen', 'cotton', 'jamdani', 'mysore-crepe', 'all'],
    },
    price: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Price cannot be negative'],
    },
    costPrice: {
      type: Number,
      min: [0, 'Cost price cannot be negative'],
      default: 0,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    stock: {
      type: Number,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    images: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
    },
    colors: {
      type: [String],
      default: [],
    },
    approved: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
ProductSchema.index({ category: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ createdAt: -1 });

const Product = models.Product || model<IProduct>('Product', ProductSchema);

export default Product;
