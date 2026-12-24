/** Made-up pages. In the finished app these are the user's real documents. */
import type { ReactNode } from 'react';
import { Passage } from '@minirag/files';

const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-2.5 text-[17px] leading-[1.3] font-[650] not-first:mt-6">{children}</h3>
);
const Text = ({ children }: { children: ReactNode }) => <p className="mb-2.5">{children}</p>;

const checks = [
  ['Pressure, cold', '1.0 to 1.5 bar'],
  ['Pressure, hot', 'Below 2.5 bar'],
  ['Relief valve', 'Opens at 3 bar'],
  ['Flame', 'Steady and blue'],
];

function BlankPage() {
  return (
    <div aria-label="Sample page without text" role="img">
      {[46, 0, 100, 96, 99, 91, 62, 0, 98, 100, 94, 97, 40, 0, 100, 93, 98, 71].map(
        (width, index) => (
          <div
            key={index}
            className="mb-3 h-[9px] rounded-[3px] bg-[#ccd2de] opacity-55"
            style={{ width: `${width}%` }}
          />
        ),
      )}
    </div>
  );
}

export function SamplePage(props: { fileId: string; page: number; citedId?: string }) {
  const cited = (id: string, text: string) => (
    <Passage isCited={props.citedId === id}>{text}</Passage>
  );

  switch (`${props.fileId}-${props.page}`) {
    case 'lease-6':
      return (
        <>
          <Heading>8. Repairs and maintenance</Heading>
          <Text>
            8.1 The Landlord shall keep the structure, roof and exterior of the Property in good
            repair throughout the Term.
          </Text>
          <Text>
            8.2{' '}
            {cited(
              'repairs',
              'The Landlord shall bear the cost of repairs to the heating system, provided the Tenant gives written notice within forty-eight hours of the fault.',
            )}
          </Text>
          <Text>
            8.3 The Tenant shall allow access to the Property for the purpose of repairs, on
            receiving at least one day’s notice.
          </Text>
          <Text>
            8.4 The Tenant shall replace light bulbs, batteries and other consumable items at the
            Tenant’s own cost.
          </Text>
          <Heading>9. Annual service</Heading>
          <Text>
            9.1 The heating system shall be serviced once in every period of twelve months by a
            qualified technician.
          </Text>
        </>
      );
    case 'lease-7':
      return (
        <>
          <Text>
            9.2 The Tenant shall arrange the annual service and keep the technician’s report for
            inspection.
          </Text>
          <Text>
            9.3{' '}
            {cited(
              'neglect',
              'Faults arising from failure to carry out the annual service shall be repaired at the Tenant’s expense.',
            )}
          </Text>
          <Heading>10. Alterations</Heading>
          <Text>10.1 The Tenant shall make no structural alteration to the Property.</Text>
          <Text>
            10.2 Fixtures installed by the Tenant may be removed at the end of the Term if any
            damage is made good.
          </Text>
          <Heading>11. Deposit</Heading>
          <Text>
            11.1 The Deposit shall be returned within thirty days of the end of the Term, less any
            agreed deductions.
          </Text>
        </>
      );
    case 'manual-31':
      return (
        <>
          <Heading>Yearly service</Heading>
          <Text>
            {cited(
              'service',
              'Once a year, check the system pressure, clean the burner assembly and test the pressure relief valve.',
            )}
          </Text>
          <table className="my-3.5 w-full text-left">
            <thead>
              <tr className="border-b border-[#ccd1dc]">
                <th className="py-[7px]">Check</th>
                <th className="py-[7px]">Expected</th>
              </tr>
            </thead>
            <tbody>
              {checks.map(([check, expected]) => (
                <tr key={check} className="border-b border-[#ccd1dc]">
                  <td className="py-[7px]">{check}</td>
                  <td className="py-[7px]">{expected}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Text>
            Write the date and readings in the service record on page 36. If the pressure falls
            again within a week, look for a leak before refilling.
          </Text>
        </>
      );
    case 'rules-2':
      return (
        <>
          <Heading>Inside your apartment</Heading>
          <Text>
            {cited(
              'paint',
              'Residents may paint interior walls in any colour. Walls must be returned to white before moving out.',
            )}
          </Text>
          <Text>
            Drilling and other loud work is allowed from 9 in the morning until 6 in the evening,
            Sunday to Thursday.
          </Text>
          <Heading>Shared areas</Heading>
          <Text>
            Please keep stairs and landings clear. Bicycles belong in the ground floor store.
          </Text>
          <Text>
            {cited('door', 'Do not paint or decorate the outer side of your front door.')}
          </Text>
        </>
      );
    default:
      return <BlankPage />;
  }
}
