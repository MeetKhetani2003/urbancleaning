"use client";

import { useEffect, useState, use, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { buildWhatsappMessage, getDefaultServiceWhatsappDraft } from '@/lib/whatsapp';

type ServiceData = {
  _id?: string;
  slug: string;
  title: string;
  category: string;
  image: string;
  description: string;
  heroCopy: string;
  whatWeClean: string[];
  whatWeCleanImages: string[];
  benefit: string;
  price?: string;
  whatsappDraft?: string;
};

const PLACEHOLDERS = [
  '{{service}}',
  '{{price}}',
  '{{name}}',
  '{{phone}}',
  '{{email}}',
  '{{property}}',
  '{{bhk}}',
  '{{date}}',
  '{{time}}',
  '{{address}}',
  '{{notes}}',
];

export default function ServiceFormPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const isNew = resolvedParams.id === 'new';
  const router = useRouter();
  
  const [formData, setFormData] = useState<ServiceData>({
    slug: '', title: '', category: '', image: '', description: '', 
    heroCopy: '', whatWeClean: [], whatWeCleanImages: [], benefit: '', price: '', whatsappDraft: ''
  });
  
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!isNew) {
      fetch(`/api/admin/services`)
        .then(res => res.json())
        .then(data => {
          const service = data.find((s: any) => s._id === resolvedParams.id);
          if (service) {
            setFormData({
              ...service,
              whatsappDraft: service.whatsappDraft || '',
            });
          }
          setLoading(false);
        });
    }
  }, [isNew, resolvedParams.id]);

  const samplePreview = useMemo(() => {
    return buildWhatsappMessage(
      {
        title: formData.title || 'Cleaning Service',
        slug: formData.slug,
        category: formData.category,
        price: formData.price,
        whatWeClean: formData.whatWeClean,
        whatsappDraft: formData.whatsappDraft,
      },
      {
        service: formData.title || 'Cleaning Service',
        price: formData.price,
        name: 'Rahul Kumar',
        phone: '9876543210',
        email: 'rahul@example.com',
        property: 'Apartment',
        bhk: '3 BHK',
        date: '2026-12-22',
        time: '10:30',
        address: 'Boring Road, Patna',
        notes: 'Need deep cleaning before guests arrive',
      }
    );
  }, [formData]);

  const insertPlaceholder = (token: string) => {
    const current = formData.whatsappDraft?.trim()
      ? formData.whatsappDraft
      : getDefaultServiceWhatsappDraft(formData);
    setFormData({ ...formData, whatsappDraft: `${current}${current.endsWith('\n') ? '' : ' '}${token}` });
  };

  const handleLoadSmartTemplate = () => {
    setFormData({
      ...formData,
      whatsappDraft: getDefaultServiceWhatsappDraft(formData),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    let imageId = formData.image;
    
    if (file) {
      const uploadData = new FormData();
      uploadData.append('file', file);
      const uploadRes = await fetch('/api/admin/upload', {
        method: 'POST',
        body: uploadData
      });
      const uploadResult = await uploadRes.json();
      if (uploadResult.success) {
        imageId = uploadResult.fileId;
      } else {
        alert("Image upload failed");
        setSaving(false);
        return;
      }
    }

    const payload = { ...formData, image: imageId };
    
    const url = isNew ? '/api/admin/services' : `/api/admin/services/${resolvedParams.id}`;
    const method = isNew ? 'POST' : 'PUT';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      router.push('/admin/services');
      router.refresh();
    } else {
      alert("Failed to save");
      setSaving(false);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-sm border border-gray-100">
      <h1 className="text-2xl font-bold mb-6">{isNew ? 'Add New Service' : 'Edit Service'}</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Title</label>
            <input type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Slug</label>
            <input type="text" required value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Category</label>
            <input type="text" required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Price</label>
            <input type="text" value={formData.price || ''} onChange={e => setFormData({...formData, price: e.target.value})} placeholder="e.g. ₹1,999 or Starting at ₹1,999" className="mt-1 w-full border border-gray-300 p-2 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Main Image</label>
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="mt-1 w-full" />
            {formData.image && !file && (
              <div className="mt-2">
                <p className="text-xs text-gray-500 mb-1">Current Image:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/images/${formData.image}`} alt="Preview" className="h-32 object-cover rounded shadow-sm border border-gray-200" />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" rows={3}></textarea>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Hero Copy</label>
          <textarea required value={formData.heroCopy} onChange={e => setFormData({...formData, heroCopy: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" rows={2}></textarea>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Benefit Statement</label>
          <input type="text" required value={formData.benefit} onChange={e => setFormData({...formData, benefit: e.target.value})} className="mt-1 w-full border border-gray-300 p-2 rounded" />
        </div>

        <div className="border border-emerald-200 bg-emerald-50/50 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-sm font-semibold text-gray-900">
                Personalized WhatsApp Booking Draft
              </label>
              <p className="text-xs text-gray-600">
                Pre-drafted message loaded on WhatsApp when a customer books this service. Leave blank to use the smart personalized default.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSmartTemplate}
              className="text-xs font-medium bg-white border border-emerald-300 text-[#0c5f50] px-3 py-1.5 rounded hover:bg-emerald-50"
            >
              Load Smart Template
            </button>
          </div>

          <textarea
            value={formData.whatsappDraft || ''}
            onChange={e => setFormData({ ...formData, whatsappDraft: e.target.value })}
            placeholder={getDefaultServiceWhatsappDraft(formData)}
            className="w-full border border-gray-300 bg-white p-3 rounded text-sm font-mono"
            rows={8}
          />

          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-gray-500 mr-1">Insert placeholder:</span>
            {PLACEHOLDERS.map(token => (
              <button
                key={token}
                type="button"
                onClick={() => insertPlaceholder(token)}
                className="text-xs bg-white border border-gray-200 hover:border-[#0c5f50] text-gray-700 px-2 py-0.5 rounded"
              >
                {token}
              </button>
            ))}
          </div>

          <div className="pt-2">
            <p className="text-xs font-medium text-gray-600 mb-1">Live Sample Preview:</p>
            <pre className="whitespace-pre-wrap bg-white border border-gray-200 rounded p-3 text-xs text-gray-700 font-sans">
              {samplePreview}
            </pre>
          </div>
        </div>

        <button type="submit" disabled={saving} className="bg-[#0c5f50] text-white px-6 py-2 rounded hover:bg-[#09473c]">
          {saving ? 'Saving...' : 'Save Service'}
        </button>
      </form>
    </div>
  );
}
