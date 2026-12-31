import mongoose, { Schema, Document, Types, Model } from 'mongoose';

export const INQUIRY_STATUSES = [
  'New',
  'Contacted',
  'In Progress',
  'Converted',
  'Rejected',
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface IInquiry extends Document {
  name: string;
  phone: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  productId?: Types.ObjectId;
  productName: string;
  source: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: Date;
  updatedAt: Date;
}

const inquirySchema = new Schema<IInquiry>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 180 },
    company: { type: String, default: '', trim: true, maxlength: 160 },
    subject: { type: String, default: 'Product Inquiry', trim: true, maxlength: 200 },
    message: { type: String, default: '', trim: true, maxlength: 3000 },
    productId: { type: Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String, default: '', trim: true, maxlength: 160 },
    source: {
      type: String,
      enum: ['hero', 'product', 'contact', 'modal', 'whatsapp', 'other'],
      default: 'contact',
    },
    status: {
      type: String,
      enum: INQUIRY_STATUSES,
      default: 'New',
      index: true,
    },
    adminNotes: { type: String, default: '', trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

inquirySchema.index({ createdAt: -1 });
inquirySchema.index({ status: 1, createdAt: -1 });

export const Inquiry: Model<IInquiry> =
  (mongoose.models.Inquiry as Model<IInquiry>) ||
  mongoose.model<IInquiry>('Inquiry', inquirySchema);
