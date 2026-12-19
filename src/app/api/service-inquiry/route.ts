import { after, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Inquiry } from '@/models/Inquiry';
import { Service } from '@/models/Service';
import { Package } from '@/models/Package';
import { Contact } from '@/models/Contact';
import { buildWhatsappMessage, buildWhatsappUrl, formatWhatsappNumber } from '@/lib/whatsapp';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    await connectDB();

    const serviceName = String(data.service || '').trim();
    const cleanServiceSlug = serviceName.replace(/\s+Package$/i, '').trim();

    const [serviceDoc, packageDoc, contactDoc] = await Promise.all([
      Service.findOne({
        $or: [{ title: serviceName }, { slug: serviceName }],
      }).lean(),
      Package.findOne({
        $or: [{ title: cleanServiceSlug }, { title: serviceName }, { slug: cleanServiceSlug }],
      }).lean(),
      Contact.findOne({}).lean(),
    ]);

    const serviceMeta = serviceDoc
      ? {
          title: serviceDoc.title,
          slug: serviceDoc.slug,
          category: serviceDoc.category,
          price: serviceDoc.price,
          whatWeClean: serviceDoc.whatWeClean,
          whatsappDraft: serviceDoc.whatsappDraft,
        }
      : packageDoc
      ? {
          title: serviceName,
          slug: packageDoc.slug,
          category: 'Home Cleaning Package',
          price: packageDoc.price,
          whatWeClean: packageDoc.included,
          whatsappDraft: packageDoc.whatsappDraft,
        }
      : { title: serviceName };

    const whatsappMessage = buildWhatsappMessage(serviceMeta, {
      service: serviceName,
      price: serviceMeta.price,
      name: data.name,
      phone: data.phone,
      email: data.email,
      property: data.property,
      bhk: data.bhk,
      date: data.date,
      address: data.address,
      notes: data.additionalInfo,
    });

    const whatsappNumber = formatWhatsappNumber(contactDoc?.whatsapp);
    const whatsappUrl = buildWhatsappUrl(whatsappNumber, whatsappMessage);

    const propertyInfo =
      [data.property, data.bhk].filter(Boolean).join(' • ') ||
      (packageDoc ? packageDoc.rooms : '');

    const inquiry = await Inquiry.create({
      name: data.name,
      email: data.email || '',
      phone: data.phone,
      service: serviceName,
      date: data.date || new Date().toLocaleDateString(),
      propertyInfo,
      address: data.address || '',
      additionalInfo: data.additionalInfo || '',
      source: data.source || 'service-modal',
      whatsappDraft: whatsappMessage,
    });

    const emailUser = process.env.EMAIL_USER || process.env.SMTP_USER;
    const emailPass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

    if (emailUser && emailPass) {
      after(async () => {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT || 465),
            secure: process.env.SMTP_SECURE !== 'false',
            auth: {
              user: emailUser,
              pass: emailPass,
            },
          });

          await transporter.sendMail({
            from: emailUser,
            to: emailUser,
            subject: `New Service Inquiry: ${serviceName}`,
            text: `You have received a new inquiry for ${serviceName}.\n\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email || 'N/A'}\nAddress: ${data.address}\n\nAdditional Info: ${data.additionalInfo || 'None'}\n\nDrafted WhatsApp Message:\n${whatsappMessage}`,
          });
        } catch (emailError: unknown) {
          const err = emailError as { code?: string; message?: string };
          if (err?.code === 'EAUTH') {
            console.warn(
              'Email notification skipped: SMTP credentials in .env were rejected by Gmail (update SMTP_PASS with a valid Gmail App Password to enable email alerts).'
            );
          } else {
            console.warn('Email notification failed:', err?.message || emailError);
          }
        }
      });
    }

    return NextResponse.json(
      {
        success: true,
        inquiry,
        whatsappUrl,
        whatsappMessage,
        whatsappNumber,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in service inquiry:', error);
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
  }
}
