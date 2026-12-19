import Image from "next/image";
import Link from "next/link";
import type { Service } from "../../data/services";
import { ServiceInquireButton } from "./ServiceInquireButton";

export function ServiceCard({
  service,
  priority = false,
  whatsappNumber,
}: {
  service: Service;
  priority?: boolean;
  whatsappNumber?: string;
}) {
  return (
    <article className="service-card reveal">
      <Link href={`/services/${service.slug}`} className="card-image service-card-image" aria-label={`View ${service.title}`}>
        <Image src={service.image} alt={service.title} fill sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 31vw" priority={priority} />
        <span className="image-sheen" />
      </Link>
      <div className="service-card-body">
        <span className="eyebrow eyebrow--small">{service.category}</span>
        <div className="flex justify-between items-start mb-2">
          <h3 className="mb-0"><Link href={`/services/${service.slug}`}>{service.title}</Link></h3>
          {service.price && <span className="text-[var(--green)] font-bold text-sm whitespace-nowrap ml-3 mt-1">{service.price}</span>}
        </div>
        <p>{service.description}</p>
        <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
          <Link href={`/services/${service.slug}`} className="text-link">View service <span aria-hidden>→</span></Link>
          <ServiceInquireButton
            serviceName={service.title}
            servicePrice={service.price}
            whatsappNumber={whatsappNumber}
            serviceMeta={{
              title: service.title,
              slug: service.slug,
              category: service.category,
              price: service.price,
              whatWeClean: service.whatWeClean,
              whatsappDraft: service.whatsappDraft,
            }}
            className="button button--small"
          >
            Book Now <span aria-hidden>↗</span>
          </ServiceInquireButton>
        </div>
      </div>
    </article>
  );
}
