export const TAGS = [
  { id: 'noobie', name: 'Noobie coder', color: '62 214 128', text: 'I have never written code, or only a line or two.' },
  { id: 'starter', name: 'Starter coder', color: '77 155 255', text: 'I know variables and functions and want to build things.' },
  { id: 'experienced', name: 'Experienced coder', color: '184 120 255', text: 'I have made working systems with remotes and modules.' },
  { id: 'advanced', name: 'Advanced coder', color: '255 150 50', text: 'I build full games and care about security and speed.' },
] as const;
export const OWNER = { name: 'Owner', color: '255 212 64' };
export const TEAM: Record<string, { name: string; color: string }> = { owner: OWNER, admin: { name: 'Admin', color: '255 122 110' }, mod: { name: 'Mod', color: '90 220 235' } };
