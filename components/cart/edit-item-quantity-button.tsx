import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';

export function EditItemQuantityButton({
  title,
  type,
  disabled,
  onClick
}: {
  title: string;
  type: 'plus' | 'minus';
  disabled: boolean;
  onClick: () => void;
}) {
  const increase = type === 'plus';
  const Icon = increase ? PlusIcon : MinusIcon;
  return (
    <button
      type="button"
      aria-label={`${increase ? 'Aumenta' : 'Riduci'} quantità di ${title}`}
      disabled={disabled}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist hover:text-ocean"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
