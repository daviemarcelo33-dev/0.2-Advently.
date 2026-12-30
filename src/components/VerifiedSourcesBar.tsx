import {ExternalLink, ShieldCheck} from 'lucide-react';
import React from 'react';
import {getVerifiedSources, type VerifiedSdaSource} from '../data/sdaSources';

interface VerifiedSourcesBarProps {
  section: VerifiedSdaSource['section'];
  heading?: string;
}

export const VerifiedSourcesBar: React.FC<VerifiedSourcesBarProps> = ({
  section,
  heading = 'Verified Official SDA Sources',
}) => {
  const sources = getVerifiedSources(section);
  if (sources.length === 0) return null;

  return (
    <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <ShieldCheck className="h-4 w-4 adv-primary-text shrink-0" />
        <h2>{heading}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sources.map((src) => (
          <a
            key={src.id}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-xl border adv-border hover:border-[var(--adv-primary)] p-3.5 transition-colors flex flex-col justify-between gap-2"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold leading-snug group-hover:adv-primary-text">
                  {src.name}
                </span>
                <ExternalLink className="h-3.5 w-3.5 adv-muted shrink-0 mt-0.5" />
              </div>
              <div className="text-[11px] adv-muted mt-0.5">{src.organization}</div>
              <p className="text-xs adv-muted mt-1.5 leading-relaxed">{src.description}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
};
