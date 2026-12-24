/** The name hides when its container is too narrow, such as a collapsed side list. */
export function Brand({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2.5 @max-[9rem]:justify-center font-display text-lg leading-none font-[650] tracking-[-0.015em]">
      <span aria-hidden="true" className="relative h-7 w-6 flex-none">
        <span className="absolute top-0 left-0 h-[22px] w-[17px] -rotate-9 rounded bg-[#f2bf96]" />
        <span className="absolute right-0 bottom-0 h-[22px] w-[17px] rounded bg-[#8fa3e0]" />
      </span>
      <span className="@max-[9rem]:sr-only">{name}</span>
    </div>
  );
}
