/** One bar per card. It shows where you are, and a tap goes to that card. */
export default function ReelSteps({
  labels,
  active,
  onShow,
}: {
  labels: string[];
  active: number;
  onShow: (index: number) => void;
}) {
  return (
    <div role="group" aria-label="Cards" className="-mx-[3px] flex lg:hidden">
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          aria-current={index === active}
          onClick={() => onShow(index)}
          className="flex h-11 flex-1 items-center px-[3px]"
        >
          <span
            className={`h-[3px] w-full rounded-full bg-current transition-opacity duration-300 ${
              index === active ? "" : "opacity-25"
            }`}
          />
        </button>
      ))}
    </div>
  );
}
