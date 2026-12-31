import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISiteSettings extends Document {
  key: string;
  companyName: string;
  companyTagline: string;
  logoUrl: string;
  logoPublicId?: string;
  logoText: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  city: string;
  country: string;
  businessHours: string;
  socialLinks: {
    linkedin: string;
    instagram: string;
    facebook: string;
    youtube: string;
    twitter: string;
  };
  about: {
    story: string;
    background: string;
    mission: string;
    vision: string;
    qualityCommitment: string;
    values: Array<{ title: string; description: string }>;
    companyImages: Array<{ url: string; alt: string; caption?: string; publicId?: string }>;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    ogImageUrl: string;
    siteName: string;
  };
  footerNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, default: 'KOVA', trim: true, maxlength: 140 },
    companyTagline: { type: String, default: '', trim: true, maxlength: 220 },
    logoUrl: { type: String, default: '', trim: true },
    logoPublicId: { type: String, default: '', trim: true },
    logoText: { type: String, default: 'KOVA', trim: true, maxlength: 40 },
    email: { type: String, default: '', trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true },
    whatsappNumber: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true, maxlength: 400 },
    city: { type: String, default: '', trim: true, maxlength: 120 },
    country: { type: String, default: '', trim: true, maxlength: 120 },
    businessHours: { type: String, default: '', trim: true, maxlength: 200 },
    socialLinks: {
      linkedin: { type: String, default: '', trim: true },
      instagram: { type: String, default: '', trim: true },
      facebook: { type: String, default: '', trim: true },
      youtube: { type: String, default: '', trim: true },
      twitter: { type: String, default: '', trim: true },
    },
    about: {
      story: { type: String, default: '', trim: true, maxlength: 5000 },
      background: { type: String, default: '', trim: true, maxlength: 3000 },
      mission: { type: String, default: '', trim: true, maxlength: 1500 },
      vision: { type: String, default: '', trim: true, maxlength: 1500 },
      qualityCommitment: { type: String, default: '', trim: true, maxlength: 2000 },
      values: {
        type: [
          new Schema(
            {
              title: { type: String, required: true, trim: true },
              description: { type: String, default: '', trim: true },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
      companyImages: {
        type: [
          new Schema(
            {
              url: { type: String, required: true, trim: true },
              alt: { type: String, default: '', trim: true },
              caption: { type: String, default: '', trim: true },
              publicId: { type: String, default: '', trim: true },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
    },
    seo: {
      defaultTitle: { type: String, default: '', trim: true, maxlength: 160 },
      defaultDescription: { type: String, default: '', trim: true, maxlength: 320 },
      ogImageUrl: { type: String, default: '', trim: true },
      siteName: { type: String, default: 'KOVA', trim: true, maxlength: 100 },
    },
    footerNote: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const SiteSettings: Model<ISiteSettings> =
  (mongoose.models.SiteSettings as Model<ISiteSettings>) ||
  mongoose.model<ISiteSettings>('SiteSettings', siteSettingsSchema);
