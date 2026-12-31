import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMediaItem {
  url: string;
  alt: string;
  caption?: string;
  category?: 'product' | 'application' | 'company';
  publicId?: string;
}

export interface IFeatureItem {
  title: string;
  description: string;
  icon: string;
}

export interface IBenefitItem {
  title: string;
  description: string;
}

export interface ISpecificationItem {
  label: string;
  value: string;
  group?: string;
}

export interface IApplicationItem {
  title: string;
  description: string;
  industry?: string;
  benefit?: string;
  image?: {
    url: string;
    alt: string;
    publicId?: string;
  };
}

export interface IFaqItem {
  question: string;
  answer: string;
}

export interface IWhyChooseItem {
  title: string;
  description: string;
  icon?: string;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  mainImage: {
    url: string;
    alt: string;
    publicId?: string;
  };
  galleryImages: IMediaItem[];
  features: IFeatureItem[];
  benefits: IBenefitItem[];
  specifications: ISpecificationItem[];
  applications: IApplicationItem[];
  whyChooseUs: IWhyChooseItem[];
  faqs: IFaqItem[];
  brochureUrl: string;
  brochurePublicId?: string;
  seoTitle: string;
  seoDescription: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const imageRefSchema = new Schema(
  {
    url: { type: String, default: '', trim: true },
    alt: { type: String, default: '', trim: true },
    publicId: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const galleryItemSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, default: '', trim: true },
    caption: { type: String, default: '', trim: true },
    category: {
      type: String,
      enum: ['product', 'application', 'company'],
      default: 'product',
    },
    publicId: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    tagline: { type: String, default: '', trim: true, maxlength: 200 },
    shortDescription: { type: String, default: '', trim: true, maxlength: 600 },
    fullDescription: { type: String, default: '', trim: true, maxlength: 8000 },
    mainImage: { type: imageRefSchema, default: () => ({ url: '', alt: '' }) },
    galleryImages: { type: [galleryItemSchema], default: [] },
    features: {
      type: [
        new Schema(
          {
            title: { type: String, required: true, trim: true },
            description: { type: String, default: '', trim: true },
            icon: { type: String, default: 'Layers', trim: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    benefits: {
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
    specifications: {
      type: [
        new Schema(
          {
            label: { type: String, required: true, trim: true },
            value: { type: String, default: '', trim: true },
            group: { type: String, default: 'General', trim: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    applications: {
      type: [
        new Schema(
          {
            title: { type: String, required: true, trim: true },
            description: { type: String, default: '', trim: true },
            industry: { type: String, default: '', trim: true },
            benefit: { type: String, default: '', trim: true },
            image: { type: imageRefSchema, default: () => ({ url: '', alt: '' }) },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    whyChooseUs: {
      type: [
        new Schema(
          {
            title: { type: String, required: true, trim: true },
            description: { type: String, default: '', trim: true },
            icon: { type: String, default: 'ShieldCheck', trim: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    faqs: {
      type: [
        new Schema(
          {
            question: { type: String, required: true, trim: true },
            answer: { type: String, required: true, trim: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    brochureUrl: { type: String, default: '', trim: true },
    brochurePublicId: { type: String, default: '', trim: true },
    seoTitle: { type: String, default: '', trim: true, maxlength: 160 },
    seoDescription: { type: String, default: '', trim: true, maxlength: 320 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Product: Model<IProduct> =
  (mongoose.models.Product as Model<IProduct>) ||
  mongoose.model<IProduct>('Product', productSchema);
