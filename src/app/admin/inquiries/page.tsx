"use client";

import { useEffect, useState } from 'react';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDraftId, setExpandedDraftId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/inquiries')
      .then(res => res.json())
      .then(data => {
        setInquiries(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this inquiry?')) {
      await fetch(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
      setInquiries(inquiries.filter(i => i._id !== id));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Customer Inquiries &amp; Leads</h1>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address &amp; Info</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">No inquiries found.</td>
                </tr>
              ) : inquiries.map((inquiry) => {
                const replyMessage = `Hi ${inquiry.name}, thank you for booking *${inquiry.service}* with Urban Shine Cleaning! We received your request and would love to confirm your slot.`;
                const customerWaUrl = buildWhatsappUrl(inquiry.phone, replyMessage);
                const isExpanded = expandedDraftId === inquiry._id;

                return (
                  <tr key={inquiry._id} className="align-top">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(inquiry.createdAt).toLocaleDateString()}
                      {inquiry.source && (
                        <div className="text-xs text-gray-400 mt-1">{inquiry.source}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{inquiry.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {inquiry.phone}<br/>
                      {inquiry.email}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs break-words">
                      {inquiry.propertyInfo && (
                        <div className="mb-1"><strong>Property:</strong> {inquiry.propertyInfo}</div>
                      )}
                      <div><strong>Address:</strong> {inquiry.address || 'N/A'}</div>
                      {inquiry.additionalInfo && <div><strong>Info:</strong> {inquiry.additionalInfo}</div>}
                      {inquiry.whatsappDraft && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => setExpandedDraftId(isExpanded ? null : inquiry._id)}
                            className="text-xs font-medium text-[#0c5f50] underline"
                          >
                            {isExpanded ? 'Hide WhatsApp Draft' : 'View WhatsApp Draft'}
                          </button>
                          {isExpanded && (
                            <pre className="mt-2 whitespace-pre-wrap rounded bg-emerald-50 border border-emerald-200 p-2 text-xs text-gray-700 font-sans">
                              {inquiry.whatsappDraft}
                            </pre>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="font-medium text-gray-800">{inquiry.service}</span><br/>
                      <span className="text-xs text-gray-400">For: {inquiry.date}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                      <a
                        href={customerWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0c5f50] hover:text-[#09473c]"
                      >
                        WhatsApp
                      </a>
                      <button onClick={() => handleDelete(inquiry._id)} className="text-red-600 hover:text-red-900">Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
