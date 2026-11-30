import { Schema, model, models } from 'mongoose';

// Photos an admin has sent to the WhatsApp agent that are waiting for a product caption.
export interface IAgentSession {
  phone: string;
  pendingImages: { url: string; at: Date }[];
  processedMessageIds: string[]; // WhatsApp retries webhooks; ignore duplicates
  lastProductId?: string; // photos arriving just after a product is created get attached to it
  lastProductAt?: Date;
  updatedAt: Date;
}

const AgentSessionSchema = new Schema<IAgentSession>(
  {
    phone: { type: String, required: true, unique: true },
    pendingImages: { type: [{ url: String, at: Date }], default: [] },
    processedMessageIds: { type: [String], default: [] },
    lastProductId: String,
    lastProductAt: Date,
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

const AgentSession = models.AgentSession || model<IAgentSession>('AgentSession', AgentSessionSchema);
export default AgentSession;
