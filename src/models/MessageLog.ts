import { Schema, model, models } from 'mongoose';

// Every outbound WhatsApp message, for de-duplication, frequency caps and the admin log.
export interface IMessageLog {
  phone: string;
  kind: string; // otp | order_confirmed | order_shipped | order_delivered | cart_reminder | browse_reminder | back_in_stock | price_drop | offer | agent_reply
  ref?: string; // order number / product id / offer id
  ok: boolean;
  error?: string;
  createdAt: Date;
}

const MessageLogSchema = new Schema<IMessageLog>(
  {
    phone: { type: String, required: true },
    kind: { type: String, required: true },
    ref: String,
    ok: { type: Boolean, default: true },
    error: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MessageLogSchema.index({ phone: 1, kind: 1, ref: 1 });
MessageLogSchema.index({ createdAt: -1 });

const MessageLog = models.MessageLog || model<IMessageLog>('MessageLog', MessageLogSchema);
export default MessageLog;
