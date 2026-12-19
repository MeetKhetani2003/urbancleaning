"use client";

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildWhatsappMessage,
  buildWhatsappUrl,
  formatWhatsappDisplay,
  type ServiceDraftMetadata,
} from '@/lib/whatsapp';

type ServiceInquiryModalProps = {
  isOpen: boolean;
  onClose: () => void;
  serviceName: string;
  servicePrice?: string;
  whatsappNumber?: string;
  serviceMeta?: ServiceDraftMetadata;
};

export default function ServiceInquiryModal({
  isOpen,
  onClose,
  serviceName,
  servicePrice,
  whatsappNumber,
  serviceMeta,
}: ServiceInquiryModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    property: '',
    bhk: '',
    date: '',
    address: '',
    additionalInfo: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const previewMessage = useMemo(() => {
    return buildWhatsappMessage(
      serviceMeta || { title: serviceName, price: servicePrice },
      {
        service: serviceName,
        price: servicePrice || serviceMeta?.price,
        name: formData.name || 'Customer',
        phone: formData.phone,
        email: formData.email,
        property: formData.property,
        bhk: formData.bhk,
        date: formData.date,
        address: formData.address,
        notes: formData.additionalInfo,
      }
    );
  }, [serviceMeta, serviceName, servicePrice, formData]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Save lead to Admin DB (and send optional Email)
      const res = await fetch('/api/service-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          service: serviceName,
          source: 'service-modal',
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit inquiry');
      }

      const result = await res.json();
      const waMessage = result.whatsappMessage || previewMessage;
      const waUrl = result.whatsappUrl || buildWhatsappUrl(whatsappNumber, waMessage);

      // 2. Redirect directly to WhatsApp with the personalized drafted message loaded
      setFormData({
        name: '',
        phone: '',
        email: '',
        property: '',
        bhk: '',
        date: '',
        address: '',
        additionalInfo: '',
      });
      onClose();
      window.location.assign(waUrl);
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${serviceName}`}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 bg-[var(--wash)] border-b border-gray-100 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Book Service on WhatsApp</h2>
            <p className="text-[var(--green)] font-medium text-sm mt-1">
              {serviceName} {servicePrice && `• ${servicePrice}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none px-1"
          >
            &times;
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
          
          <form id="inquiry-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Your full name"
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
                <input 
                  type="tel" 
                  required 
                  placeholder="Your mobile number"
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Property Type</label>
                <select
                  className="w-full border border-gray-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                  value={formData.property}
                  onChange={e => setFormData({...formData, property: e.target.value})}
                >
                  <option value="">Select</option>
                  <option>Apartment</option>
                  <option>House</option>
                  <option>Office</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Home Size</label>
                <select
                  className="w-full border border-gray-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                  value={formData.bhk}
                  onChange={e => setFormData({...formData, bhk: e.target.value})}
                >
                  <option value="">Select</option>
                  <option>1 BHK</option>
                  <option>2 BHK</option>
                  <option>3 BHK</option>
                  <option>4 BHK</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Date</label>
                <input
                  type="date"
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input 
                type="email" 
                placeholder="name@example.com"
                className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address of Service *</label>
              <textarea 
                required 
                rows={2}
                placeholder="Share your service address"
                className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Additional Requirements</label>
              <textarea 
                rows={2}
                placeholder="Any specific rooms, items or requests"
                className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[var(--green)] focus:border-[var(--green)] outline-none transition-colors"
                value={formData.additionalInfo}
                onChange={e => setFormData({...formData, additionalInfo: e.target.value})}
              />
            </div>

            <div className="rounded-xl border border-[#cde4da] bg-[#f2fbf7] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0c5f50] mb-1.5">
                WhatsApp Draft Preview ({formatWhatsappDisplay(whatsappNumber)})
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#25443c] bg-white rounded-lg p-2.5 border border-[#d9ece4] max-h-36 overflow-y-auto">
                {previewMessage}
              </pre>
            </div>
          </form>
        </div>
        
        <div className="p-6 border-t border-gray-100 shrink-0 flex justify-end gap-3 bg-gray-50">
          <button 
            type="button" 
            onClick={onClose}
            className="px-5 py-2.5 text-gray-600 hover:bg-gray-200 rounded-lg font-medium transition-colors"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            form="inquiry-form"
            disabled={loading}
            className="px-5 py-2.5 bg-[var(--green)] text-white hover:bg-[var(--green-deep)] rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving & Opening WhatsApp...' : 'Book & Open WhatsApp ↗'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
