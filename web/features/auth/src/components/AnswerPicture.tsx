import type { ReactNode } from 'react';
import { hueClass, type Hue } from '@minirag/ui';

function BlankSheet({ hue, className }: { hue: Hue; className: string }) {
  const widths = [60, 100, 92, 97, 88, 100, 70, 95, 90];
  return (
    <div
      className={`${hueClass[hue]} absolute h-[470px] w-[370px] rounded bg-tint p-[34px] shadow-sheet scheme-light dark:brightness-95 ${className}`}
    >
      {widths.map((width, index) => (
        <div
          key={index}
          className="mb-3 h-[9px] rounded-[3px] bg-mid opacity-55"
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}

const Heading = ({ children }: { children: ReactNode }) => (
  <p className="text-[17px] leading-[1.3] font-[650] not-first:mt-3.5">{children}</p>
);

/** A question answered from a page, with the passage marked. The sample file is made up. */
export function AnswerPicture() {
  return (
    <>
      <BlankSheet hue="peach" className="top-[34px] left-0 -rotate-7" />
      <BlankSheet hue="mint" className="top-[22px] left-[300px] rotate-8" />

      <div className="absolute top-0 left-[140px] h-[470px] w-[370px] -rotate-[1.5deg] overflow-hidden rounded bg-sheet shadow-sheet">
        <div className="hue-sky grid gap-2.5 p-[34px] font-page text-[13px] leading-[1.62] text-sheet-ink scheme-light">
          <Heading>8. Repairs and maintenance</Heading>
          <p>
            8.1 The Landlord shall keep the structure, roof and exterior of the Property in good
            repair throughout the Term.
          </p>
          <p>
            8.2{' '}
            <span className="rounded-[3px] bg-mid box-decoration-clone py-0.5">
              The Landlord shall bear the cost of repairs to the heating system, provided the Tenant
              gives written notice within forty-eight hours of the fault.
            </span>
          </p>
          <p>
            8.3 The Tenant shall allow access to the Property for the purpose of repairs, on
            receiving at least one day’s notice.
          </p>
          <Heading>9. Annual service</Heading>
          <p>9.1 The heating system shall be serviced once in every period of twelve months.</p>
        </div>
      </div>

      <div className="absolute top-[214px] left-[190px] w-[330px] rounded-[20px] bg-raised px-[22px] py-5 shadow-sheet xl:left-[400px]">
        <p className="mb-1.5 font-display text-[17px] leading-snug font-[640]">
          Who pays if the boiler breaks down?
        </p>
        <p>
          Your landlord, if you report it within 48 hours.{' '}
          <span className="hue-sky inline-block rounded-lg bg-tint px-2.5 text-[13px] leading-6 font-semibold whitespace-nowrap text-deep">
            Lease, page 6
          </span>
        </p>
      </div>
    </>
  );
}
