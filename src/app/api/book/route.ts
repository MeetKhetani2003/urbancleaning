import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Inquiry } from '@/models/Inquiry';
import { Service } from '@/models/Service';
import { Contact } from '@/models/Contact';
import { buildWhatsappMessage, buildWhatsappUrl, formatWhatsappNumber } from '@/lib/whatsapp';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    await connectDB();

    const phone = String(data.phone || data.mobile || '').trim();
    const serviceTitle = String(data.service || '').trim();

    if (!data.name || !phone || !serviceTitle) {
      return NextResponse.json(
        { error: 'Name, mobile number, and service are required.' },
        { status: 400 }
      );
    }

    const [serviceDoc, contactDoc] = await Promise.all([
      Service.findOne({
        $or: [{ title: serviceTitle }, { slug: serviceTitle }],
      }).lean(),
      Contact.findOne({}).lean(),
    ]);

    const propertyInfo =
      data.propertyInfo ||
      [data.property, data.bhk].filter(Boolean).join(' • ');

    const formattedDate =
      [data.date, data.time].filter(Boolean).join(' ').trim() ||
      new Date().toLocaleDateString();

    const whatsappMessage = buildWhatsappMessage(
      serviceDoc
        ? {
            title: serviceDoc.title,
            slug: serviceDoc.slug,
            category: serviceDoc.category,
            price: serviceDoc.price,
            whatWeClean: serviceDoc.whatWeClean,
            whatsappDraft: serviceDoc.whatsappDraft,
          }
        : { title: serviceTitle },
      {
        service: serviceTitle,
        price: serviceDoc?.price,
        packageName: data.packageName,
        name: data.name,
        phone,
        email: data.email,
        property: data.property,
        bhk: data.bhk,
        date: data.date,
        time: data.time,
        address: data.address,
        notes: data.additionalInfo,
      }
    );

    const whatsappNumber = formatWhatsappNumber(contactDoc?.whatsapp);
    const whatsappUrl = buildWhatsappUrl(whatsappNumber, whatsappMessage);

    const inquiry = await Inquiry.create({
      name: data.name,
      email: data.email || '',
      phone,
      service: serviceTitle,
      date: formattedDate,
      propertyInfo,
      additionalInfo: data.additionalInfo || '',
      address: data.address || '',
      source: data.source || 'booking-form',
      whatsappDraft: whatsappMessage,
    });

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
    console.error('Booking Error:', error);
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
  }
}
