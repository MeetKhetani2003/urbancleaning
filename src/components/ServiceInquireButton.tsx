"use client";

import { useState } from 'react';
import ServiceInquiryModal from './ServiceInquiryModal';
import type { ServiceDraftMetadata } from '@/lib/whatsapp';

type Props = {
  serviceName: string;
  servicePrice?: string;
  whatsappNumber?: string;
  serviceMeta?: ServiceDraftMetadata;
  className?: string;
  children?: React.ReactNode;
};

export function ServiceInquireButton({
  serviceName,
  servicePrice,
  whatsappNumber,
  serviceMeta,
  className,
  children,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button 
        type="button"
        onClick={() => setIsModalOpen(true)} 
        className={className || "button button--light"}
      >
        {children || `Inquire Now ↗`}
      </button>
      
      <ServiceInquiryModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        serviceName={serviceName}
        servicePrice={servicePrice}
        whatsappNumber={whatsappNumber}
        serviceMeta={serviceMeta}
      />
    </>
  );
}
