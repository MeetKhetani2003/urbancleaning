import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Service } from '@/models/Service';
import defaultServices from '../../../../data/services';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const services = await Service.find(
      {},
      'title slug category price whatWeClean whatsappDraft'
    )
      .sort({ title: 1 })
      .lean();
    if (services && services.length > 0) {
      return NextResponse.json(services);
    }
  } catch (error) {
    console.error('Failed to fetch services from DB, falling back to static list:', error);
  }

  const fallback = defaultServices.map((s) => ({
    title: s.title,
    slug: s.slug,
    category: s.category,
    price: s.price || '',
    whatWeClean: s.whatWeClean || [],
    whatsappDraft: '',
  }));
  return NextResponse.json(fallback);
}
