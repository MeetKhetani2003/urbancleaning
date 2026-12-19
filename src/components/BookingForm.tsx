"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  buildWhatsappMessage,
  buildWhatsappUrl,
  formatWhatsappDisplay,
  type ServiceDraftMetadata,
} from "@/lib/whatsapp";

export type ServiceOption = {
  title: string;
  slug: string;
  category?: string;
  price?: string;
  whatWeClean?: string[];
  whatsappDraft?: string;
};

type BookingFormProps = {
  initialService?: string;
  variant?: "full" | "contact";
  services?: ServiceOption[];
  whatsappNumber?: string;
  packageName?: string;
};

const DEFAULT_FALLBACK_SERVICES: ServiceOption[] = [
  { title: "Full Home Cleaning", slug: "full-home-cleaning" },
  { title: "Bathroom Cleaning", slug: "bathroom-cleaning" },
  { title: "Kitchen Cleaning", slug: "kitchen-cleaning" },
  { title: "Sofa Cleaning", slug: "sofa-cleaning" },
  { title: "Mattress Cleaning", slug: "mattress-cleaning" },
  { title: "Office Cleaning", slug: "office-cleaning" },
  { title: "Meeting Room Cleaning", slug: "meeting-room-cleaning" },
  { title: "Balcony Cleaning", slug: "balcony-cleaning" },
  { title: "Gas Stove Cleaning", slug: "gas-stove-cleaning" },
  { title: "Exhaust Fan Cleaning", slug: "exhaust-fan-cleaning" },
  { title: "Ceiling Fan Cleaning", slug: "ceiling-fan-cleaning" },
  { title: "Window & Slider Cleaning", slug: "window-cleaning" },
  { title: "Garden Cleaning", slug: "garden-cleaning" },
  { title: "Appliance Cleaning", slug: "appliance-cleaning" },
];

export function BookingForm({
  initialService = "",
  variant = "full",
  services = [],
  whatsappNumber,
  packageName = "",
}: BookingFormProps) {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState("");
  const [finalDraft, setFinalDraft] = useState("");
  const [selected, setSelected] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [property, setProperty] = useState("");
  const [bhk, setBhk] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [showDraftPreview, setShowDraftPreview] = useState(true);

  const [fetchedServices, setFetchedServices] = useState<ServiceOption[]>([]);
  const isContact = variant === "contact";

  const servicesList = useMemo(() => {
    if (services && services.length > 0) return services;
    if (fetchedServices.length > 0) return fetchedServices;
    return DEFAULT_FALLBACK_SERVICES;
  }, [services, fetchedServices]);

  useEffect(() => {
    if (services && services.length > 0) return;
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setFetchedServices(data);
        }
      })
      .catch((err) => console.error("Failed to load services", err));
  }, [services]);

  const resolvedInitialService = useMemo(() => {
    if (!initialService) return "";
    const match = servicesList.find(
      (s) =>
        s.title.toLowerCase() === initialService.toLowerCase() ||
        s.slug.toLowerCase() === initialService.toLowerCase()
    );
    return match ? match.title : initialService;
  }, [initialService, servicesList]);

  const activeService = selected || resolvedInitialService;

  const selectedServiceMeta: ServiceDraftMetadata | undefined = useMemo(() => {
    if (!activeService) return undefined;
    const match = servicesList.find(
      (s) =>
        s.title.toLowerCase() === activeService.toLowerCase() ||
        s.slug.toLowerCase() === activeService.toLowerCase()
    );
    return match || { title: activeService };
  }, [activeService, servicesList]);

  const liveDraftMessage = useMemo(() => {
    if (!activeService) return "";
    return buildWhatsappMessage(selectedServiceMeta, {
      service: activeService,
      price: selectedServiceMeta?.price,
      packageName,
      name: fullName || "Customer",
      phone: mobile,
      email,
      property,
      bhk,
      date,
      time,
      address,
      notes,
    });
  }, [activeService, selectedServiceMeta, packageName, fullName, mobile, email, property, bhk, date, time, address, notes]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    const payload = {
      name: fullName,
      mobile,
      phone: mobile,
      email,
      service: activeService,
      property,
      bhk,
      date: date || new Date().toISOString().split("T")[0],
      time,
      address,
      additionalInfo: notes,
      packageName,
      source: isContact ? "contact-form" : "booking-form",
    };

    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const result = await res.json();
        const waMessage = result.whatsappMessage || liveDraftMessage;
        const waUrl = result.whatsappUrl || buildWhatsappUrl(whatsappNumber, waMessage);
        setFinalDraft(waMessage);
        setRedirectUrl(waUrl);
        setSent(true);
        window.location.assign(waUrl);
      } else {
        alert("There was an error submitting your request. Please try again.");
      }
    } catch (error) {
      alert("There was an error submitting your request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="form-success" role="status">
        <span className="success-check">✓</span>
        <p className="eyebrow eyebrow--small">Lead Saved • Redirecting to WhatsApp</p>
        <h3>Your booking draft is ready.</h3>
        <p>
          Your details have been saved and WhatsApp ({formatWhatsappDisplay(whatsappNumber)}) is opening with your
          personalized message pre-filled.
        </p>
        {finalDraft && (
          <pre className="mx-auto mb-5 max-w-md whitespace-pre-wrap rounded-xl border border-[#cde4da] bg-white p-4 text-left text-xs leading-relaxed text-[#24433b]">
            {finalDraft}
          </pre>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {redirectUrl && (
            <a href={redirectUrl} className="button">
              Open WhatsApp Now <span aria-hidden>↗</span>
            </a>
          )}
          <button type="button" className="text-link" onClick={() => setSent(false)}>
            Send another request <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={`booking-form ${isContact ? "booking-form--contact" : ""}`} onSubmit={submit}>
      <div className="form-grid">
        <label>
          Full name
          <input
            name="fullName"
            required
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        <label>
          Mobile number
          <input
            name="mobile"
            type="tel"
            inputMode="tel"
            required
            placeholder="Your mobile number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            required={!isContact}
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Service required
          <select
            name="service"
            required
            value={activeService}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="" disabled>
              Select a service
            </option>
            {servicesList.map((service) => (
              <option value={service.title} key={service.slug}>
                {service.title}
                {service.price ? ` (${service.price})` : ""}
              </option>
            ))}
          </select>
        </label>
        {!isContact && (
          <>
            <label>
              Property type
              <select
                name="property"
                required
                value={property}
                onChange={(e) => setProperty(e.target.value)}
              >
                <option value="" disabled>
                  Select property type
                </option>
                <option>Apartment</option>
                <option>House</option>
                <option>Office</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              BHK
              <select
                name="bhk"
                required
                value={bhk}
                onChange={(e) => setBhk(e.target.value)}
              >
                <option value="" disabled>
                  Select home size
                </option>
                <option>1 BHK</option>
                <option>2 BHK</option>
                <option>3 BHK</option>
                <option>4 BHK</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Preferred date
              <input
                name="date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              Preferred time
              <input
                name="time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          </>
        )}
      </div>
      {!isContact && (
        <label className="form-full">
          Address
          <textarea
            name="address"
            required
            rows={3}
            placeholder="Share your service address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
      )}
      <label className="form-full">
        {isContact ? "How can we help?" : "Additional requirements"}
        <textarea
          name="notes"
          rows={3}
          placeholder={
            isContact
              ? "Tell us about your cleaning requirement"
              : "Tell us about any rooms, items or requirements to prioritise"
          }
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>

      {activeService && (
        <div className="rounded-xl border border-[#cde4da] bg-[#f2fbf7] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0c5f50]">
                Personalized WhatsApp Draft ({formatWhatsappDisplay(whatsappNumber)})
              </p>
              <p className="text-xs text-[#4a6b62]">
                Auto-drafted for <strong>{activeService}</strong> — opens in WhatsApp after saving your booking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDraftPreview((prev) => !prev)}
              className="text-xs font-bold text-[#0c5f50] underline underline-offset-2"
            >
              {showDraftPreview ? "Hide preview" : "Show preview"}
            </button>
          </div>
          {showDraftPreview && (
            <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-[#d6e9e1] bg-white p-3 font-sans text-xs leading-relaxed text-[#25443c]">
              {liveDraftMessage}
            </pre>
          )}
        </div>
      )}

      <button type="submit" disabled={loading} className="button button--wide">
        {loading
          ? "Saving lead & opening WhatsApp..."
          : isContact
          ? "Save & Continue on WhatsApp"
          : "Book & Open WhatsApp Draft"}{" "}
        <span aria-hidden>↗</span>
      </button>
      <p className="form-disclaimer">
        Your booking request is saved with our team and immediately opens WhatsApp ({formatWhatsappDisplay(whatsappNumber)})
        with your personalized service message pre-filled.
      </p>
    </form>
  );
}
