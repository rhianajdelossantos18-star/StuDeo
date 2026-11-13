import type { AvatarId } from '../types/studeo.ts';

export const STUDEO_LOGO_URL =
  '/assets/aistudio/received_1433681202221415__3__7c511009.png';

export interface AvatarOption {
  id: AvatarId;
  label: string;
  src: string;
}

export const AVATAR_CHOICES: AvatarOption[] = [
  {
    id: 'pen',
    label: 'Pink Pen',
    src: '/assets/aistudio/received_2984253461933223_0d9d1dfc.jpeg',
  },
  {
    id: 'highlighter',
    label: 'Blue Highlighter',
    src: '/assets/aistudio/received_1656151119633569_cf43e1b3.jpeg',
  },
  {
    id: 'mug',
    label: 'Red Mug',
    src: '/assets/aistudio/received_962863603211119_6af97d13.jpeg',
  },
  {
    id: 'calculator',
    label: 'Yellow Calculator',
    src: '/assets/aistudio/received_1188509013844816_e2d3a38b.jpeg',
  },
  {
    id: 'book',
    label: 'Green Book',
    src: '/assets/aistudio/received_2268131163737904_3c331c7c.jpeg',
  },
];

export function getAvatarOption(avatarId: AvatarId): AvatarOption {
  return AVATAR_CHOICES.find((a) => a.id === avatarId) || AVATAR_CHOICES[0];
}
