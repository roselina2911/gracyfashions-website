import mongoose, { Schema, model, models } from 'mongoose';

export interface IProduct {
  _id: string;
  productCode: string;
  name: string;
  category: 'linen' | 'cotton' | 'jamdani' | 'mysore-crepe' | 'all';
  price: number; // Selling price (shown to customers)
  mrp?: number; // Original/strike-through price for showing a discount badge
  costPrice?: number; // Cost price (for admin reports)
  salesCount: number; // Total units sold, used to rank "trending"/recommended products
  quantity: number; // Available stock (total, auto-summed from colorStock)
  stock: number; // Total stock (same as quantity, for clarity)
  imageUrl: string; // Kept for backward compatibility
  images?: string[]; // Multiple images support
  description?: string;
  colors?: string[]; // Available colors list
  colorStock?: Record<string, number>; // Per-color stock: { "green and black": 5, "white and red": 3 }
  occasions?: string[]; // e.g. ['daily', 'office', 'festive', 'wedding', 'party']
  ratingAvg?: number; // average of approved reviews
  ratingCount?: number; // number of approved reviews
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
    mrp: {
      type: Number,
      min: [0, 'MRP cannot be negative'],
    },
    costPrice: {
      type: Number,
      min: [0, 'Cost price cannot be negative'],
      default: 0,
    },
    salesCount: {
      type: Number,
      min: [0, 'Sales count cannot be negative'],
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
    colorStock: {
      type: Map,
      of: Number,
      default: {},
    },
    occasions: {
      type: [String],
      default: [],
    },
    ratingAvg: {
      type: Number,
      default: 0,
    },
    ratingCount: {
      type: Number,
      default: 0,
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
ProductSchema.index({ salesCount: -1 });

const Product = models.Product || model<IProduct>('Product', ProductSchema);

export default Product;
