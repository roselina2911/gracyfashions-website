import { Schema, model, models } from 'mongoose';

// First-party shop events used for the weekly numbers in Admin → Analytics.
export interface IEvent {
  vid: string;
  type: string;
  productId?: string;
  value?: number;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  path?: string;
  at: Date;
}

const EventSchema = new Schema<IEvent>({
  vid: { type: String, required: true },
  type: { type: String, required: true },
  productId: String,
  value: Number,
  utmSource: String,
  utmMedium: String,
  utmCampaign: String,
  path: String,
  at: { type: Date, default: Date.now },
});

EventSchema.index({ at: -1, type: 1 });
// Raw events are kept 180 days (enough for weekly/monthly comparisons), then removed automatically
EventSchema.index({ at: 1 }, { expireAfterSeconds: 180 * 24 * 3600 });

const Event = models.Event || model<IEvent>('Event', EventSchema);
export default Event;
