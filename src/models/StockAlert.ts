import { Schema, model, models } from 'mongoose';

// "Notify me when back in stock" requests
export interface IStockAlert {
  _id: string;
  customerId: string;
  phone: string;
  productId: string;
  selectedColor?: string;
  notifiedAt?: Date;
  createdAt: Date;
}

const StockAlertSchema = new Schema<IStockAlert>(
  {
    customerId: { type: String, required: true },
    phone: { type: String, required: true },
    productId: { type: String, required: true },
    selectedColor: { type: String, trim: true },
    notifiedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

StockAlertSchema.index({ notifiedAt: 1, productId: 1 });
StockAlertSchema.index({ customerId: 1, productId: 1, selectedColor: 1 }, { unique: true });

const StockAlert = models.StockAlert || model<IStockAlert>('StockAlert', StockAlertSchema);
export default StockAlert;
