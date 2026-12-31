import { Router } from 'express';
import mongoose from 'mongoose';
import { Inquiry } from '../models/Inquiry';
import { Product } from '../models/Product';
import { SiteSettings } from '../models/SiteSettings';
import { createInquirySchema } from '../validation/schemas';
import { sanitizeInput } from '../utils/sanitize';
import { buildWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { inquiryLimiter } from '../middleware/rateLimit';
import { requireDatabase } from '../middleware/requireDb';
import { env } from '../config/env';

const router = Router();

router.post('/', inquiryLimiter, requireDatabase, async (req, res, next) => {
  try {
    const cleanBody = sanitizeInput(req.body);
    const parsed = createInquirySchema.parse(cleanBody);

    let productId: mongoose.Types.ObjectId | undefined;
    let productName = 'Flagship Product';

    if (parsed.productId && mongoose.Types.ObjectId.isValid(parsed.productId)) {
      const product = await Product.findById(parsed.productId).select('name').lean();
      if (product) {
        productId = product._id as mongoose.Types.ObjectId;
        productName = product.name;
      }
    } else {
      const activeProduct = await Product.findOne({ isPublished: true }).select('name').lean();
      if (activeProduct) {
        productId = activeProduct._id as mongoose.Types.ObjectId;
        productName = activeProduct.name;
      }
    }

    const inquiry = await Inquiry.create({
      name: parsed.name,
      phone: parsed.phone,
      email: parsed.email || '',
      company: parsed.company || '',
      subject: parsed.subject || 'Product Inquiry',
      message: parsed.message || '',
      productId,
      productName,
      source: parsed.source,
      status: 'New',
    });

    const settings = await SiteSettings.findOne({ key: 'default' })
      .select('whatsappNumber')
      .lean();
    const whatsappNumber = settings?.whatsappNumber || env.DEFAULT_WHATSAPP_NUMBER || '';

    const whatsappMessage = buildWhatsAppMessage({
      productName,
      customerName: inquiry.name,
      customerPhone: inquiry.phone,
      message: inquiry.message,
    });

    const whatsappUrl = buildWhatsAppUrl({
      whatsappNumber,
      productName,
      customerName: inquiry.name,
      customerPhone: inquiry.phone,
      message: inquiry.message,
    });

    res.status(201).json({
      success: true,
      message: 'Your inquiry has been saved. Our team will respond shortly.',
      data: {
        inquiry: {
          id: inquiry._id,
          name: inquiry.name,
          phone: inquiry.phone,
          productName: inquiry.productName,
          status: inquiry.status,
          createdAt: inquiry.createdAt,
        },
        whatsappMessage,
        whatsappUrl,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
