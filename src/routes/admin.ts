import { Router } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { AdminUser } from '../models/AdminUser';
import { Inquiry, INQUIRY_STATUSES } from '../models/Inquiry';
import { SiteSettings } from '../models/SiteSettings';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { verifyCsrf } from '../middleware/csrf';
import { requireDatabase } from '../middleware/requireDb';
import {
  changePasswordSchema,
  updateContactSettingsSchema,
  updateInquirySchema,
} from '../validation/schemas';
import { escapeRegex, sanitizeInput } from '../utils/sanitize';
import { defaultSettingsData } from '../data/defaultContent';
import { buildAdminFollowUpWhatsAppUrl, formatWhatsAppPhone } from '../utils/whatsapp';
import { env } from '../config/env';

const router = Router();

router.use(requireAuth, requireAdmin, requireDatabase, verifyCsrf);

// List inquiries with summary counts, search, status filter, date range, pagination
router.get('/inquiries', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter: Record<string, unknown> = {};

    if (status && (INQUIRY_STATUSES as readonly string[]).includes(status)) {
      filter.status = status;
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search.slice(0, 80)), 'i');
      filter.$or = [
        { name: rx },
        { phone: rx },
        { email: rx },
        { company: rx },
        { subject: rx },
        { message: rx },
      ];
    }

    if (from || to) {
      const dateFilter: Record<string, Date> = {};
      if (from) {
        const fromDate = new Date(from);
        if (!Number.isNaN(fromDate.getTime())) {
          fromDate.setHours(0, 0, 0, 0);
          dateFilter.$gte = fromDate;
        }
      }
      if (to) {
        const toDate = new Date(to);
        if (!Number.isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          dateFilter.$lte = toDate;
        }
      }
      if (Object.keys(dateFilter).length > 0) {
        filter.createdAt = dateFilter;
      }
    }

    const [items, total, statusAgg] = await Promise.all([
      Inquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Inquiry.countDocuments(filter),
      Inquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const counts: Record<string, number> = {
      Total: 0,
      New: 0,
      Contacted: 0,
      'In Progress': 0,
      Converted: 0,
      Rejected: 0,
    };
    for (const row of statusAgg) {
      if (row._id in counts) counts[row._id] = row.count;
      counts.Total += row.count;
    }

    res.json({
      success: true,
      data: {
        items,
        counts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Single inquiry detail
router.get('/inquiries/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, message: 'Invalid inquiry ID' });
      return;
    }
    const inquiry = await Inquiry.findById(req.params.id).lean();
    if (!inquiry) {
      res.status(404).json({ success: false, message: 'Inquiry not found' });
      return;
    }

    const settings = await SiteSettings.findOne({ key: 'default' })
      .select('whatsappNumber')
      .lean();
    const customerWhatsAppUrl = buildAdminFollowUpWhatsAppUrl({
      customerPhone: inquiry.phone || settings?.whatsappNumber || env.DEFAULT_WHATSAPP_NUMBER,
      customerName: inquiry.name,
      productName: inquiry.productName || 'our product',
    });

    res.json({
      success: true,
      data: {
        ...inquiry,
        followUpWhatsAppUrl: customerWhatsAppUrl,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Update inquiry status / notes
router.patch('/inquiries/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, message: 'Invalid inquiry ID' });
      return;
    }
    const cleanBody = sanitizeInput(req.body);
    const parsed = updateInquirySchema.parse(cleanBody);

    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    ).lean();

    if (!inquiry) {
      res.status(404).json({ success: false, message: 'Inquiry not found' });
      return;
    }

    res.json({ success: true, message: 'Inquiry updated', data: inquiry });
  } catch (err) {
    next(err);
  }
});

// Delete inquiry
router.delete('/inquiries/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, message: 'Invalid inquiry ID' });
      return;
    }
    const deleted = await Inquiry.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Inquiry not found' });
      return;
    }
    res.json({ success: true, message: 'Inquiry deleted' });
  } catch (err) {
    next(err);
  }
});

// Get minimal contact settings (address & WhatsApp number)
router.get('/settings', async (_req, res, next) => {
  try {
    let settings: Record<string, unknown> | null = await SiteSettings.findOne({ key: 'default' })
      .select('address city country whatsappNumber')
      .lean<Record<string, unknown>>();
    if (!settings) {
      const created = await SiteSettings.create(defaultSettingsData);
      settings = {
        address: created.address,
        city: created.city,
        country: created.country,
        whatsappNumber: created.whatsappNumber,
      };
    }
    res.json({
      success: true,
      data: {
        address: (settings.address as string) || '',
        city: (settings.city as string) || '',
        country: (settings.country as string) || '',
        whatsappNumber: (settings.whatsappNumber as string) || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

// Update ONLY address, city, country, and WhatsApp number
router.put('/settings', async (req, res, next) => {
  try {
    const cleanBody = sanitizeInput(req.body);
    const parsed = updateContactSettingsSchema.parse(cleanBody);

    const normalizedWa = formatWhatsAppPhone(parsed.whatsappNumber);
    const formattedPhone = normalizedWa
      ? normalizedWa.length === 12 && normalizedWa.startsWith('91')
        ? `+91 ${normalizedWa.slice(2, 7)} ${normalizedWa.slice(7)}`
        : `+${normalizedWa}`
      : '';

    const saved = await SiteSettings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          key: 'default',
          address: parsed.address,
          city: parsed.city || '',
          country: parsed.country || '',
          whatsappNumber: normalizedWa || parsed.whatsappNumber,
          ...(formattedPhone ? { phone: formattedPhone } : {}),
        },
      },
      { new: true, upsert: true, runValidators: true }
    )
      .select('address city country whatsappNumber phone')
      .lean();

    res.json({
      success: true,
      message: 'Address and WhatsApp number saved successfully',
      data: {
        address: saved?.address || '',
        city: saved?.city || '',
        country: saved?.country || '',
        whatsappNumber: saved?.whatsappNumber || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

// Change admin password
router.put('/password', async (req, res, next) => {
  try {
    const cleanBody = sanitizeInput(req.body);
    const { currentPassword, newPassword } = changePasswordSchema.parse(cleanBody);

    const admin = await AdminUser.findById(req.admin!.sub).select('+passwordHash');
    if (!admin) {
      res.status(404).json({ success: false, message: 'Admin account not found' });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!matches) {
      res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
        details: { currentPassword: ['Current password is incorrect'] },
      });
      return;
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();

    res.json({ success: true, message: 'Admin password updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
