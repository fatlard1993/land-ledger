import { parseDate, theme } from '@vanilla-bean/components';

const { colors } = theme;

export const SPECIES = [
	{ value: 'cattle', label: 'Cattle', icon: '🐄' },
	{ value: 'sheep', label: 'Sheep', icon: '🐑' },
	{ value: 'goat', label: 'Goat', icon: '🐐' },
	{ value: 'pig', label: 'Pig', icon: '🐷' },
	{ value: 'horse', label: 'Horse', icon: '🐴' },
	{ value: 'chicken', label: 'Chicken', icon: '🐔' },
	{ value: 'turkey', label: 'Turkey', icon: '🦃' },
	{ value: 'duck', label: 'Duck', icon: '🦆' },
	{ value: 'alpaca', label: 'Alpaca', icon: '🦙' },
	{ value: 'llama', label: 'Llama', icon: '🦙' },
	{ value: 'donkey', label: 'Donkey', icon: '🫏' },
	{ value: 'rabbit', label: 'Rabbit', icon: '🐰' },
	{ value: 'other', label: 'Other', icon: '🐾' },
];

export const speciesMeta = val => SPECIES.find(s => s.value === val) || SPECIES.at(-1);

export const animalIcon = animal => speciesMeta(animal?.species)?.icon ?? '🐾';

export const animalLabel = animal => {
	const icon = animalIcon(animal);
	const id = animal?.tagId ? `#${animal.tagId}` : '';
	const name = animal?.name || '';
	return `${icon} ${name || id}`.trim() || `${icon} Animal`;
};

export const ageLabel = birthDate => {
	if (!birthDate) return null;
	const days = Math.floor((Date.now() - parseDate(birthDate)) / 86_400_000);
	if (days < 0) return null;
	if (days < 30) return `${days}d`;
	if (days < 365) return `${Math.floor(days / 30)}mo`;
	const yrs = Math.floor(days / 365);
	const mos = Math.floor((days % 365) / 30);
	return mos > 0 ? `${yrs}y ${mos}mo` : `${yrs}y`;
};

// Text colors for an animal's status on the dark ground
export const STATUS_COLORS = {
	active: colors.light(colors.success),
	deceased: colors.muted,
	sold: colors.light(colors.info),
	transferred: colors.light(colors.warning),
};
